import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import format from '@vsokolov/oxc-config/oxfmt';
import base from '@vsokolov/oxc-config/oxlint';
import drizzle from '@vsokolov/oxc-config/oxlint/drizzle';
import nextjs from '@vsokolov/oxc-config/oxlint/nextjs';
import reactNative from '@vsokolov/oxc-config/oxlint/react-native';
import security from '@vsokolov/oxc-config/oxlint/security';

test('base includes reusable TypeScript rules without framework JS plugins', () => {
    assert.deepEqual(base.rules['eslint/no-unused-vars'], [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
    ]);
    assert.equal(base.rules['typescript/consistent-type-imports'], 'warn');
    assert.deepEqual(base.rules['id-length'][1].exceptions, [
        'T',
        'K',
        'j',
        '$',
        'i',
        '_'
    ]);
    assert.deepEqual(base.jsPlugins, [
        {
            name: 'sonarjs',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-sonarjs'))
        }
    ]);
    assert.equal(base.categories.correctness, 'error');
    assert.deepEqual(base.rules['max-lines-per-function'], [
        'error',
        { skipBlankLines: true, skipComments: true, max: 100 }
    ]);
});

test('base ignores common directories at every depth', () => {
    assert.deepEqual(base.ignorePatterns, [
        '**/tests/**',
        '**/dist/**',
        '**/build/**',
        '**/coverage/**',
        '**/__tests__/**',
        '**/.claude/**',
        '**/.agents/**',
        '**/migrations/**',
        '**/out/**',
        '**/.next/**',
        '**/node_modules/**'
    ]);
});

test('Oxfmt ignores shared directories at every depth', () => {
    assert.deepEqual(format.ignorePatterns, [
        '**/.claude/**',
        '**/.agents/**',
        '**/migrations/**',
        '**/out/**',
        '**/.next/**',
        '**/next-env.d.ts',
        '**/meta/**',
        '**/*lock'
    ]);
});

test('React Native rules are opt-in', () => {
    assert.deepEqual(reactNative.jsPlugins, [
        {
            name: 'react-native',
            specifier: fileURLToPath(import.meta.resolve('oxlint-plugin-react-native'))
        }
    ]);
    assert.equal(reactNative.rules['react-native/no-color-literals'], 'warn');
    assert.equal(reactNative.rules['react-native/no-inline-styles'], 'warn');
    assert.equal(
        reactNative.rules['react-native/no-single-element-style-arrays'],
        'warn'
    );
    assert.equal(reactNative.rules['react-native/no-unused-styles'], 'warn');
    assert.equal(reactNative.rules['react/react-in-jsx-scope'], 'off');
});

test('Drizzle checks require WHERE for db updates and deletes and enable security rules', () => {
    assert.deepEqual(drizzle.jsPlugins, [
        {
            name: 'drizzle',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-drizzle'))
        },
        {
            name: 'drizzle-security',
            specifier: fileURLToPath(
                import.meta.resolve('oxlint-plugin-drizzle-security')
            )
        }
    ]);
    for (const rule of ['enforce-delete-with-where', 'enforce-update-with-where']) {
        assert.deepEqual(drizzle.rules[`drizzle/${rule}`], [
            'error',
            { drizzleObjectName: ['db'] }
        ]);
    }
    for (const rule of [
        'no-mass-assignment',
        'no-raw-identifier-interpolation',
        'no-unsafe-query',
        'no-unscoped-mutation'
    ]) {
        assert.equal(drizzle.rules[`drizzle-security/${rule}`], 'error');
    }
});

test('Next.js includes all base plugins and enables modern JSX', () => {
    assert.deepEqual(nextjs.plugins, [...base.plugins, 'nextjs']);
    assert.equal(nextjs.rules['react/react-in-jsx-scope'], 'off');
});

test('SonarJS quality rules are explicitly enabled', () => {
    assert.deepEqual(base.rules['sonarjs/cognitive-complexity'], ['warn', 15]);
    assert.equal(base.rules['sonarjs/no-duplicate-string'], 'warn');
    assert.equal(base.rules['sonarjs/no-identical-functions'], 'warn');
    assert.equal(base.rules['sonarjs/no-identical-conditions'], 'error');
    assert.equal(base.rules['sonarjs/no-nested-conditional'], 'warn');
});

test('security is opt-in and separates definite and review-needed findings', () => {
    assert.ok(!base.jsPlugins.some((plugin) => plugin.name === 'security'));
    assert.deepEqual(security.jsPlugins, [
        {
            name: 'security',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-security'))
        }
    ]);
    assert.equal(security.rules['security/detect-unsafe-regex'], 'error');
    assert.equal(security.rules['security/detect-eval-with-expression'], 'error');
    assert.equal(security.rules['security/detect-non-literal-regexp'], 'warn');
    assert.equal(security.rules['security/detect-non-literal-fs-filename'], 'warn');
    assert.equal(security.rules['security/detect-child-process'], 'warn');
});

test('Oxfmt keeps semicolons and published default style', () => {
    assert.equal(format.semi, true);
    assert.equal(format.trailingComma, 'all');
    assert.equal(format.arrowParens, 'avoid');
    assert.equal(format.singleQuote, true);
    assert.equal(format.tabWidth, 4);
});
