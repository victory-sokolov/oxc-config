import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import preset from '../src/oxlint/victory.mjs';

const oxlint = fileURLToPath(
    new URL('../node_modules/oxlint/bin/oxlint', import.meta.url),
);
const ruleCode = 'victory(prefer-shared-utils)';

function diagnostics(source, severity = 'warn') {
    const directory = mkdtempSync(join(tmpdir(), 'prefer-shared-utils-'));
    try {
        const fixture = join(directory, 'fixture.ts');
        writeFileSync(fixture, source);
        writeFileSync(
            join(directory, '.oxlintrc.json'),
            JSON.stringify({
                ...preset,
                rules: { 'victory/prefer-shared-utils': severity },
            }),
        );
        const result = spawnSync('node', [oxlint, '--format', 'json', fixture], {
            cwd: directory,
            encoding: 'utf8',
        });
        assert.ok([0, 1].includes(result.status), result.stderr);
        assert.match(result.stdout, /^\s*\{/);
        return JSON.parse(result.stdout).diagnostics.filter(
            ({ code }) => code === ruleCode,
        );
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
}

const invalid = [
    ['unique', 'function deduplicate<T>(items: T[]) { return [...new Set(items)]; }'],
    ['unique', 'const dedupe = (items: number[]) => Array.from(new Set(items));'],
    [
        'unique',
        'const dedupe = function(items: string[]) { return [...new Set(items)]; };',
    ],
    [
        'wait',
        'const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));',
    ],
    [
        'wait',
        'function delay(ms: number) { return new Promise<void>(done => { setTimeout(done, ms); }); }',
    ],
    [
        'wait',
        'const sleep = (ms: number) => new Promise(function(done) { setTimeout(done, ms); });',
    ],
    [
        'isString',
        "const isString = (value: unknown): value is string => typeof value === 'string';",
    ],
    [
        'isNumber',
        "function isNumber(input: unknown) { return 'number' === typeof input; }",
    ],
    ['isBoolean', "const isBoolean = (input: unknown) => typeof input === 'boolean';"],
    ['isFunction', "const isFunction = (input: unknown) => typeof input === 'function';"],
];

for (const [utility, source] of invalid) {
    test(`recommends ${utility}: ${source}`, () => {
        const findings = diagnostics(source);
        assert.equal(findings.length, 1);
        assert.match(
            findings[0].message,
            new RegExp(`importing ${utility} from @vsokolov/utils`),
        );
        assert.equal(findings[0].severity, 'warning');
    });
}

const valid = [
    "import { unique, wait, isString } from '@vsokolov/utils'; unique([1, 2]); void wait(5); isString('a');",
    'const items = [...new Set([1, 2, 1])];',
    'const unique = (items: number[]) => [...new Set(items)].sort();',
    'const unique = (items: number[], extra: number) => [...new Set(items), extra];',
    'const unique = (items: number[]) => { console.log(items); return [...new Set(items)]; };',
    'const dedupe = (items: number[]) => Array.from(new Set(items), x => x * 2);',
    'const dedupe = (items: number[]) => Array?.from(new Set(items));',
    'function outer(Set: any) { return (items: number[]) => [...new Set(items)]; }',
    'function outer(Set: any) { const dedupe = (items: number[]) => [...new Set(items)]; return dedupe; }',
    'const Set = CustomSet; const dedupe = (items: number[]) => [...new Set(items)];',
    'const Array = customArray; const dedupe = (items: number[]) => Array.from(new Set(items));',
    'const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms + 100));',
    'const sleep = (ms: number) => new Promise(resolve => { track(); setTimeout(resolve, ms); });',
    'const sleep = (ms: number) => new Promise(ms => setTimeout(ms, ms));',
    'const sleep = (ms: number) => new Promise(function ms(resolve) { setTimeout(resolve, ms); });',
    'const setTimeout = customTimer; const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));',
    'const Promise = CustomPromise; const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));',
    "const isString = (value: unknown) => typeof value === 'string' && value.length > 0;",
    "const isNumber = (value: unknown) => typeof value === 'string';",
    "const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value);",
    "const filter = (value: unknown) => typeof value === 'string';",
    "if (typeof value === 'string') console.log(value);",
    'const dedupe = async (items: number[]) => [...new Set(items)];',
    'function* unique(items: number[]) { return [...new Set(items)]; }',
];

for (const source of valid) {
    test(`does not report: ${source}`, () => {
        assert.deepEqual(diagnostics(source), []);
    });
}

test('supports local severity overrides', () => {
    const source = invalid[0][1];
    assert.equal(diagnostics(source, 'error')[0].severity, 'error');
    assert.deepEqual(diagnostics(source, 'off'), []);
});
