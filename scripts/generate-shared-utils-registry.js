import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const registryPath = fileURLToPath(
    new URL('../src/oxlint/plugins/victory/shared-utils/registry.json', import.meta.url),
);
const collectorPath = fileURLToPath(
    new URL('./collect-shared-utils.js', import.meta.url),
);
const oxlint = fileURLToPath(
    new URL('../node_modules/oxlint/bin/oxlint', import.meta.url),
);
const packageName = '@vsokolov/utils';
const request = process.argv[2] ?? 'latest';
const check = process.argv.includes('--check');
const version =
    request === '--check'
        ? JSON.parse(readFileSync(registryPath, 'utf8')).version
        : request;

if (!/^(latest|\d+\.\d+\.\d+(?:-[\w.-]+)?)$/.test(version)) {
    throw new Error('Provide an exact utils version or latest (optionally --check).');
}

function callableExports(declarationPath) {
    const program = ts.createProgram([declarationPath], {
        target: ts.ScriptTarget.ESNext,
        module: ts.ModuleKind.NodeNext,
        skipLibCheck: true,
        noEmit: true,
    });
    const checker = program.getTypeChecker();
    const source = program.getSourceFile(declarationPath);
    const module = source && checker.getSymbolAtLocation(source);
    if (!module) throw new Error('Missing published declarations: ' + declarationPath);

    return checker.getExportsOfModule(module).flatMap(symbol => {
        const target =
            symbol.flags & ts.SymbolFlags.Alias
                ? checker.getAliasedSymbol(symbol)
                : symbol;
        const declaration = target.valueDeclaration;
        if (!declaration) return [];
        const type = checker.getTypeOfSymbolAtLocation(target, declaration);
        const signatures = checker.getSignaturesOfType(type, ts.SignatureKind.Call);
        if (!signatures.length) return [];

        const arities = signatures.map(signature => {
            const params = signature.getParameters();
            const rest = params.some(
                parameter => parameter.valueDeclaration?.dotDotDotToken,
            );
            return [signature.minArgumentCount, rest ? null : params.length];
        });
        return [{ name: symbol.name, arities }];
    });
}

function collect(packageDir, exportPath, directory) {
    const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
    const entry = manifest.exports[exportPath]?.import;
    if (!entry?.types || !entry.default)
        throw new Error('Missing package export: ' + exportPath);
    const exports = callableExports(join(packageDir, entry.types));
    if (!exports.length) throw new Error('No callable exports: ' + exportPath);

    const map = JSON.parse(
        readFileSync(join(packageDir, entry.default + '.map'), 'utf8'),
    );
    if (!map.sourcesContent?.length || map.sources.length !== map.sourcesContent.length) {
        throw new Error(
            'Published source map does not include original sources: ' + exportPath,
        );
    }
    mkdirSync(directory);
    const files = map.sources.map((source, index) => {
        const content = map.sourcesContent[index];
        if (typeof content !== 'string') throw new Error('Missing source: ' + source);
        const path = join(directory, index + '-' + basename(source));
        writeFileSync(path, content);
        return path;
    });

    const config = join(directory, '.oxlintrc.json');
    writeFileSync(
        config,
        JSON.stringify({
            jsPlugins: [collectorPath],
            rules: { 'registry-collector/collect': 'warn' },
            categories: { correctness: 'off' },
        }),
    );
    const output = execFileSync(
        'node',
        [oxlint, '-c', config, '--format', 'json', ...files],
        {
            cwd: directory,
            encoding: 'utf8',
            maxBuffer: 16 * 1024 * 1024,
        },
    );
    const found = new Map();
    for (const { code, message } of JSON.parse(output).diagnostics) {
        if (code !== 'registry-collector(collect)') continue;
        const { name, hash, complexity } = JSON.parse(message);
        const matches = found.get(name) ?? [];
        matches.push({ hash, complexity });
        found.set(name, matches);
    }

    const module = exportPath === '.' ? packageName : packageName + exportPath.slice(1);
    return exports.map(entry => {
        const fingerprints = found.get(entry.name) ?? [];
        if (fingerprints.length !== 1) {
            throw new Error(
                `Expected one exported implementation for ${module}:${entry.name}; found ${fingerprints.length}`,
            );
        }
        return { ...entry, module, fingerprints };
    });
}

const directory = mkdtempSync(join(tmpdir(), 'shared-utils-registry-'));
try {
    const packed = JSON.parse(
        execFileSync(
            'npm',
            [
                'pack',
                '--ignore-scripts',
                '--json',
                '--pack-destination',
                directory,
                packageName + '@' + version,
            ],
            { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
        ),
    )[0];
    execFileSync('tar', ['-xzf', join(directory, packed.filename), '-C', directory]);
    const packageDir = join(directory, 'package');
    const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
    const entries = [
        ...collect(packageDir, '.', join(directory, 'root')),
        ...collect(packageDir, './node', join(directory, 'node')),
    ].sort((a, b) => {
        const left = a.module + ':' + a.name;
        const right = b.module + ':' + b.name;
        return left < right ? -1 : left > right ? 1 : 0;
    });
    const content =
        JSON.stringify({ version: manifest.version, entries }, null, 2) + '\n';
    if (check) {
        if (readFileSync(registryPath, 'utf8') !== content)
            throw new Error('Registry is stale; regenerate it.');
    } else {
        writeFileSync(registryPath, content);
    }
    console.log(
        `Utils v${manifest.version}: ${entries.length} callable exports; ${entries.filter(entry => entry.fingerprints.length).length} with implementation fingerprints.`,
    );
} finally {
    rmSync(directory, { recursive: true, force: true });
}
