import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const consumer = mkdtempSync(join(tmpdir(), 'oxc-config-consumer-'));

function write(name, content) {
    writeFileSync(join(consumer, name), content);
}

function run(command, args, cwd = consumer) {
    return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe' });
}

function lint(path) {
    const result = spawnSync(
        'node',
        [join(consumer, 'node_modules/oxlint/bin/oxlint'), '--format', 'json', path],
        { cwd: consumer, encoding: 'utf8' }
    );

    assert.ok([0, 1].includes(result.status), result.stderr);
    assert.match(result.stdout, /^\s*\{/, result.stdout + result.stderr);
    return JSON.parse(result.stdout).diagnostics;
}

try {
    run(
        'bun',
        ['pm', 'pack', '--ignore-scripts', '--filename', join(consumer, 'config.tgz')],
        root
    );
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    write(
        'package.json',
        JSON.stringify({
            name: 'oxc-config-consumer',
            private: true,
            type: 'module',
            devDependencies: {
                '@vsokolov/oxc-config': 'file:./config.tgz',
                oxlint: manifest.devDependencies.oxlint,
                'oxlint-tsgolint': manifest.peerDependencies['oxlint-tsgolint'],
                oxfmt: manifest.devDependencies.oxfmt,
                typescript: manifest.devDependencies.typescript
            }
        })
    );
    run('bun', ['install', '--linker', 'isolated', '--ignore-scripts']);

    for (const plugin of Object.keys(manifest.dependencies)) {
        assert.ok(
            !existsSync(join(consumer, 'node_modules', plugin)),
            `Consumer unexpectedly hoisted ${plugin}`
        );
    }

    write(
        'oxlint.config.ts',
        `
        import { createConfig } from '@vsokolov/oxc-config';
        export default createConfig({
            presets: ['drizzle', 'react-native', 'nextjs', 'security', 'victory', 'react-query', 'react-web-api'],
            options: { typeAware: false, typeCheck: false },
            ignorePatterns: ['**/generated/**']
        });
    `
    );
    write(
        'oxfmt.config.ts',
        `
        import config from '@vsokolov/oxc-config/oxfmt';
        export default config;
    `
    );
    write('unsafe.js', readFileSync(join(root, 'test/fixtures/unsafe.js.txt'), 'utf8'));

    const diagnostics = lint('unsafe.js');
    const codes = new Set(diagnostics.map(({ code }) => code));
    for (const code of [
        'drizzle(enforce-delete-with-where)',
        'drizzle(enforce-update-with-where)',
        'drizzle-security(no-unscoped-mutation)',
        'drizzle-security(no-unsafe-query)',
        'drizzle-security(no-mass-assignment)',
        'drizzle-security(no-raw-identifier-interpolation)',
        'security(detect-unsafe-regex)',
        'security(detect-non-literal-regexp)',
        'security(detect-non-literal-fs-filename)',
        'security(detect-child-process)',
        'sonarjs(cognitive-complexity)',
        'sonarjs(no-duplicate-string)',
        'sonarjs(no-identical-functions)',
        'sonarjs(no-identical-conditions)',
        'sonarjs(no-nested-conditional)'
    ]) {
        assert.ok(codes.has(code), `Missing ${code}: ${[...codes].join(', ')}`);
    }

    write(
        'duplicate-utils.ts',
        `import { readFile } from 'node:fs/promises';
        export const dedupe = (items: number[]) => [...new Set(items)];
        export const readJsonFile = async (filename: string) => JSON.parse(await readFile(filename, 'utf8'));
        export const batches = (values: number[], width: number) => {
            if (width <= 0) { return []; }
            const result: number[][] = [];
            for (let cursor = 0; cursor < values.length; cursor += width) {
                result.push(values.slice(cursor, cursor + width));
            }
            return result;
        };`
    );
    const sharedUtils = lint('duplicate-utils.ts').filter(
        ({ code }) => code === 'victory(prefer-shared-utils)'
    );
    assert.equal(sharedUtils.length, 3);
    assert.ok(sharedUtils.every(finding => finding.severity === 'warning'));
    assert.ok(sharedUtils.some(finding => finding.message.includes('importing chunk from @vsokolov/utils')));
    assert.ok(sharedUtils.some(finding => finding.message.includes('importing readJsonFile from @vsokolov/utils/node')));

    write(
        'application-unsafe.tsx',
        `import { useEffect } from 'react';
        import { useQuery, QueryClient } from '@tanstack/react-query';
        export function Example({ id }: { id: string }) {
            const client = new QueryClient();
            const result = useQuery({ queryKey: ['items'], queryFn: () => fetch('/items/' + id) });
            const { data, ...rest } = result;
            useEffect(() => {
                setInterval(() => console.log(id), 1000);
                setTimeout(() => console.log(id), 1000);
            }, [id]);
            useEffect(() => { console.log(result); }, [result]);
            return <div>{String(data)} {String(rest)} {String(client)}</div>;
        }`
    );
    const applicationCodes = new Set(lint('application-unsafe.tsx').map(({ code }) => code));
    for (const code of [
        '@tanstack/query(stable-query-client)',
        '@tanstack/query(exhaustive-deps)',
        '@tanstack/query(no-rest-destructuring)',
        '@tanstack/query(no-unstable-deps)',
        'react-web-api(no-leaked-interval)',
        'react-web-api(no-leaked-timeout)'
    ]) {
        assert.ok(applicationCodes.has(code), `Missing ${code}: ${[...applicationCodes].join(', ')}`);
    }

    write(
        'application-safe.tsx',
        `import { useEffect, useState } from 'react';
        import { useQuery, QueryClient } from '@tanstack/react-query';
        export function Example({ id }: { id: string }) {
            const [client] = useState(() => new QueryClient());
            const { data } = useQuery({ queryKey: ['items', id], queryFn: () => fetch('/items/' + id) });
            useEffect(() => {
                const interval = setInterval(() => console.log(id), 1000);
                const timeout = setTimeout(() => console.log(id), 1000);
                return () => { clearInterval(interval); clearTimeout(timeout); };
            }, [id]);
            return <div>{String(data)} {String(client)}</div>;
        }`
    );
    assert.deepEqual(
        lint('application-safe.tsx').filter(({ code }) => /^(?:@tanstack\/query|react-web-api)\(/.test(code)),
        []
    );

    write('safe.js', readFileSync(join(root, 'test/fixtures/safe.js.txt'), 'utf8'));
    assert.deepEqual(
        lint('safe.js').filter(({ code }) => /^(drizzle|security|sonarjs)/.test(code)),
        []
    );

    mkdirSync(join(consumer, 'apps/server/generated'), { recursive: true });
    mkdirSync(join(consumer, 'apps/server/.claude'), { recursive: true });
    const unformatted = 'export const pattern=new RegExp(String(123))\n';
    write('apps/server/generated/ignored.js', unformatted);
    write('apps/server/.claude/ignored.js', unformatted);
    const sharedDirectories = ['migrations', 'out', '.next'];
    for (const directory of sharedDirectories) {
        mkdirSync(join(consumer, 'apps/server', directory), { recursive: true });
        write(`apps/server/${directory}/ignored.js`, unformatted);
    }
    write('apps/server/checked.js', unformatted);
    const nested = lint('apps/server');
    assert.ok(
        nested.some(
            ({ filename, code }) =>
                filename.endsWith('checked.js') &&
                code === 'security(detect-non-literal-regexp)'
        )
    );
    assert.ok(!nested.some(({ filename }) => filename.endsWith('ignored.js')));

    write(
        'oxlint.config.ts',
        `
        import { createConfig } from '@vsokolov/oxc-config';
        export default createConfig({
            presets: ['security'],
            options: { typeAware: false, typeCheck: false },
            rules: { 'security/detect-non-literal-regexp': 'off' }
        });
    `
    );
    assert.ok(
        !lint('apps/server/checked.js').some(
            ({ code }) => code === 'security(detect-non-literal-regexp)'
        )
    );

    write(
        'oxlint.config.ts',
        `
        import { createConfig } from '@vsokolov/oxc-config';
        export default createConfig({ options: { typeAware: false, typeCheck: false } });
    `
    );
    assert.ok(
        !lint('apps/server/checked.js').some(({ code }) => code.startsWith('security('))
    );

    assert.ok(
        !lint('duplicate-utils.ts').some(({ code }) => code === 'victory(prefer-shared-utils)')
    );

    write(
        'apps/server/oxlint.config.ts',
        `
        import { createConfig } from '@vsokolov/oxc-config';
        export default createConfig({ scope: 'workspace', presets: ['security'], ignorePatterns: ['**/generated/**'] });
    `
    );
    const nestedConfig = lint('apps/server');
    assert.ok(
        nestedConfig.some(
            ({ filename, code }) =>
                filename.endsWith('checked.js') &&
                code === 'security(detect-non-literal-regexp)'
        )
    );
    assert.ok(!nestedConfig.some(({ filename }) => filename.endsWith('ignored.js')));

    write('apps/server/format.js', unformatted);
    run('node', [join(consumer, 'node_modules/oxfmt/bin/oxfmt'), '--write', 'apps/server']);
    assert.equal(
        readFileSync(join(consumer, 'apps/server/format.js'), 'utf8'),
        'export const pattern = new RegExp(String(123));\n'
    );
    for (const directory of sharedDirectories) {
        assert.equal(
            readFileSync(join(consumer, 'apps/server', directory, 'ignored.js'), 'utf8'),
            unformatted,
            `Oxfmt should ignore ${directory}`
        );
    }

    write(
        'status.ts',
        "export const status = (done: boolean, blocked: boolean) => done ? 'done' : blocked ? 'blocked' : 'pending';\n"
    );
    write(
        'explicit.test.ts',
        "import { expect, test } from 'vitest';\n\ntest('adds numbers', () => { expect(2 + 2).toBe(4); });\n"
    );
    write(
        'globals.test.ts',
        "test('adds numbers', () => { expect(2 + 2).toBe(4); });\n"
    );
    mkdirSync(join(consumer, 'test'));
    const globalsFixture = 'export const mock = vi.fn(() => Bun.version);\n';
    for (const file of ['globals.test.js', 'test/globals.spec.js']) {
        write(file, globalsFixture);
        assert.deepEqual(lint(file).filter(({ code }) => code === 'eslint(no-undef)'), []);
    }
    write('runtime.js', globalsFixture);
    const undefinedGlobals = lint('runtime.js').filter(
        ({ code }) => code === 'eslint(no-undef)'
    );
    assert.equal(undefinedGlobals.length, 1);
    assert.match(undefinedGlobals[0].message, /\bvi\b/);
    const autofixFiles = ['status.ts', 'explicit.test.ts', 'globals.test.ts'];
    const oxlint = join(consumer, 'node_modules/oxlint/bin/oxlint');
    const oxfmt = join(consumer, 'node_modules/oxfmt/bin/oxfmt');
    run('node', [oxfmt, '--write', ...autofixFiles]);
    const formatted = autofixFiles.map(file => readFileSync(join(consumer, file), 'utf8'));

    run('node', [oxlint, '--fix', ...autofixFiles]);
    for (const [index, file] of autofixFiles.entries()) {
        assert.equal(
            readFileSync(join(consumer, file), 'utf8'),
            formatted[index],
            `Oxlint autofix changed formatted ${file}`
        );
    }
    run('node', [oxfmt, '--check', ...autofixFiles]);

    write('format.ts', 'const result={\nfoo:"bar",\nbaz:"qux"\n}\n');
    run('node', [join(consumer, 'node_modules/oxfmt/bin/oxfmt'), '--write', 'format.ts']);
    assert.equal(
        readFileSync(join(consumer, 'format.ts'), 'utf8'),
        "const result = {\n    foo: 'bar',\n    baz: 'qux',\n};\n"
    );

    write('arrows.ts', 'const filtered = [1, 2].filter((item) => item > 1);\nconst increment = (item: number) => item + 1;\n');
    run('node', [join(consumer, 'node_modules/oxfmt/bin/oxfmt'), '--write', 'arrows.ts']);
    assert.equal(
        readFileSync(join(consumer, 'arrows.ts'), 'utf8'),
        'const filtered = [1, 2].filter(item => item > 1);\nconst increment = (item: number) => item + 1;\n'
    );

    write(
        'types.mts',
        `
        import { createConfig } from '@vsokolov/oxc-config';
        import format from '@vsokolov/oxc-config/oxfmt';
        import { defineConfig } from 'oxfmt';
        export const lint = createConfig({ presets: ['security', 'victory', 'react-query', 'react-web-api'] });
        export const formatter = defineConfig({ ...format, semi: true });
    `
    );
    run('node', [
        join(consumer, 'node_modules/typescript/bin/tsc'),
        '--noEmit',
        '--strict',
        '--module',
        'NodeNext',
        'types.mts'
    ]);

    write(
        'oxlint.config.ts',
        `import { createConfig } from '@vsokolov/oxc-config';
        export default createConfig();`
    );
    write(
        'tsconfig.json',
        JSON.stringify({
            compilerOptions: {
                strict: true,
                target: 'ES2024',
                module: 'NodeNext',
                moduleResolution: 'NodeNext',
                lib: ['ES2024', 'DOM']
            },
            include: ['typed-unsafe.ts', 'typed-safe.ts']
        })
    );
    write(
        'typed-unsafe.ts',
        `type User = { name: string };
        export async function unsafeCast(response: Response) {
            return (await response.json()) as User;
        }
        export async function unsafeReturn(response: Response): Promise<User> {
            return response.json();
        }
        export async function unsafeAccess(response: Response) {
            const value = await response.json();
            return value.name;
        }
        export async function invalidFetch() {
            return fetch('/items', { method: 'GET', body: 'invalid' });
        }`
    );
    const typedCodes = new Set(lint('typed-unsafe.ts').map(({ code }) => code));
    for (const code of [
        'typescript(no-unsafe-type-assertion)',
        'typescript(no-unsafe-return)',
        'typescript(no-unsafe-assignment)',
        'typescript(no-unsafe-member-access)',
        'unicorn(no-invalid-fetch-options)'
    ]) {
        assert.ok(typedCodes.has(code), `Missing ${code}: ${[...typedCodes].join(', ')}`);
    }
    write(
        'typed-safe.ts',
        `export async function read(response: Response): Promise<string> {
            const value: unknown = await response.json();
            if (typeof value !== 'string') throw new TypeError('Expected string');
            return value;
        }`
    );
    assert.deepEqual(
        lint('typed-safe.ts').filter(({ code }) => code.startsWith('typescript(no-unsafe')),
        []
    );

    console.log(
        'Packed consumer: plugin resolution, rule diagnostics, nested ignores, formatter and types passed.'
    );
} finally {
    rmSync(consumer, { recursive: true, force: true });
}
