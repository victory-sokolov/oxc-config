import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import base from '@vsokolov/oxc-config/oxlint'
import drizzle from '@vsokolov/oxc-config/oxlint/drizzle'
import nextjs from '@vsokolov/oxc-config/oxlint/nextjs'
import reactNative from '@vsokolov/oxc-config/oxlint/react-native'

test('base includes reusable TypeScript rules without framework JS plugins', () => {
    assert.deepEqual(base.rules['eslint/no-unused-vars'], [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
    ])
    assert.equal(base.rules['typescript/consistent-type-imports'], 'warn')
    assert.deepEqual(base.rules['id-length'][1].exceptions, ['T', 'K', 'j', '$', 'i', '_'])
    assert.deepEqual(base.jsPlugins, [
        {
            name: 'sonarjs',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-sonarjs'))
        }
    ])
    assert.equal(base.categories.correctness, 'error')
    assert.deepEqual(base.rules['max-lines-per-function'], [
        'error',
        { skipBlankLines: true, skipComments: true, max: 100 }
    ])
})

test('base ignores common directories at every depth', () => {
    assert.deepEqual(base.ignorePatterns, [
        '**/tests/**',
        '**/dist/**',
        '**/build/**',
        '**/coverage/**',
        '**/__tests__/**',
        '**/.claude/**',
        '**/.agents/**',
        '**/node_modules/**'
    ])
})

test('React Native rules are opt-in', () => {
    assert.deepEqual(reactNative.jsPlugins, [
        {
            name: 'react-native',
            specifier: fileURLToPath(import.meta.resolve('oxlint-plugin-react-native'))
        }
    ])
    assert.equal(reactNative.rules['react-native/no-color-literals'], 'warn')
    assert.equal(reactNative.rules['react-native/no-inline-styles'], 'warn')
    assert.equal(reactNative.rules['react-native/no-single-element-style-arrays'], 'warn')
    assert.equal(reactNative.rules['react-native/no-unused-styles'], 'warn')
    assert.equal(reactNative.rules['react/react-in-jsx-scope'], 'off')
})

test('Drizzle checks require WHERE for db updates and deletes and enable security rules', () => {
    assert.deepEqual(drizzle.jsPlugins, [
        {
            name: 'drizzle',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-drizzle'))
        },
        {
            name: 'drizzle-security',
            specifier: fileURLToPath(import.meta.resolve('oxlint-plugin-drizzle-security'))
        }
    ])
    for (const rule of ['enforce-delete-with-where', 'enforce-update-with-where']) {
        assert.deepEqual(drizzle.rules[`drizzle/${rule}`], [
            'error',
            { drizzleObjectName: ['db'] }
        ])
    }
    for (const rule of [
        'no-mass-assignment',
        'no-raw-identifier-interpolation',
        'no-unsafe-query',
        'no-unscoped-mutation'
    ]) {
        assert.equal(drizzle.rules[`drizzle-security/${rule}`], 'error')
    }
})

test('Next.js includes all base plugins and enables modern JSX', () => {
    assert.deepEqual(nextjs.plugins, [...base.plugins, 'nextjs'])
    assert.equal(nextjs.rules['react/react-in-jsx-scope'], 'off')
})
