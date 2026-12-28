import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createConfig } from '@vsokolov/oxc-config';
import base from '@vsokolov/oxc-config/oxlint';
import drizzle from '@vsokolov/oxc-config/oxlint/drizzle';
import nextjs from '@vsokolov/oxc-config/oxlint/nextjs';
import security from '@vsokolov/oxc-config/oxlint/security';

test('createConfig preserves base ignores and root options by default', () => {
    const config = createConfig();
    assert.deepEqual(config.extends, [base]);
    assert.deepEqual(config.ignorePatterns, base.ignorePatterns);
    assert.deepEqual(config.plugins, base.plugins);
    assert.deepEqual(config.options, base.options);
});

test('createConfig selects presets once and preserves local overrides', () => {
    const config = createConfig({
        presets: ['drizzle', 'nextjs', 'drizzle', 'security'],
        plugins: ['nextjs', 'jsx-a11y'],
        ignorePatterns: ['**/dist/**', '**/generated/**'],
        options: { typeCheck: false },
        rules: { 'sonarjs/no-duplicate-string': 'off' }
    });

    assert.deepEqual(config.extends, [base, drizzle, nextjs, security]);
    assert.deepEqual(config.plugins, [...base.plugins, 'nextjs', 'jsx-a11y']);
    assert.deepEqual(config.ignorePatterns, [...base.ignorePatterns, '**/generated/**']);
    assert.deepEqual(config.options, { ...base.options, typeCheck: false });
    assert.equal(config.rules['sonarjs/no-duplicate-string'], 'off');
    assert.equal(base.options.typeCheck, true);
    assert.ok(!base.ignorePatterns.includes('**/generated/**'));
});

test('base oxlint config declares Bun and scopes Vitest globals to test files', () => {
    assert.equal(base.env.vitest, undefined);
    assert.deepEqual(base.overrides, [
        { files: ['**/*'], globals: { Bun: 'readonly' } },
        { files: ['**/*.test.*', '**/*.spec.*'], env: { vitest: true } }
    ]);
});

test('createConfig rejects unknown preset names', () => {
    assert.throws(() => createConfig({ presets: ['unknown'] }), /Unknown Oxlint preset/);
    assert.throws(
        () => createConfig({ presets: ['constructor'] }),
        /Unknown Oxlint preset/
    );
});

test('workspace config leaves root-only options at the root', () => {
    const config = createConfig({ scope: 'workspace', presets: ['security'] });
    assert.equal(config.options, undefined);
    assert.equal(config.extends[0].options, undefined);
    assert.deepEqual(config.ignorePatterns, base.ignorePatterns);
    assert.throws(
        () => createConfig({ scope: 'workspace', options: { typeAware: false } }),
        /workspace options must be configured at the root/
    );
});
