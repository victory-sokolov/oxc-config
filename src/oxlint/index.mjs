import { fileURLToPath } from 'node:url';

import { sharedIgnorePatterns } from '../ignore-patterns.mjs';

export default {
    ignorePatterns: [
        '**/tests/**',
        '**/dist/**',
        '**/build/**',
        '**/coverage/**',
        '**/__tests__/**',
        ...sharedIgnorePatterns,
        '**/node_modules/**'
    ],
    rules: {
        'vitest/expect-expect': 'error',
        // Oxfmt removes the parentheses inserted by this fixer.
        'unicorn/no-nested-ternary': 'off',
        // Test runners and global import conventions are consumer choices.
        'jest/prefer-importing-jest-globals': 'off',
        'vitest/no-importing-vitest-globals': 'off',
        'vitest/prefer-importing-vitest-globals': 'off',
        'eslint/no-unused-vars': [
            'error',
            { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }
        ],
        'typescript/consistent-type-imports': 'warn',
        complexity: 'error',
        'import/no-cycle': ['error', { maxDepth: 3 }],
        'typescript/no-floating-promises': 'error',
        // Runtime data boundaries: keep the type-aware diagnostics explicit.
        'typescript/no-unsafe-assignment': 'warn',
        'typescript/no-unsafe-type-assertion': 'warn',
        'typescript/no-unsafe-return': 'warn',
        'typescript/no-unsafe-argument': 'warn',
        'typescript/no-unsafe-member-access': 'warn',
        'typescript/no-unsafe-call': 'warn',
        'unicorn/no-invalid-fetch-options': 'error',
        '@typescript-eslint/no-deprecated': 'warn',
        'typescript/no-explicit-any': 'error',
        'typescript/consistent-type-definitions': ['warn', 'type'],
        'id-length': ['warn', { exceptions: ['T', 'K', 'j', '$', 'i', '_'] }],
        'max-lines-per-function': [
            'error',
            { skipBlankLines: true, skipComments: true, max: 100 }
        ],
        'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
        'import/prefer-default-export': 'off',
        'import/no-named-export': 'off',
        'import/group-exports': 'off',
        'import/exports-last': 'off',
        'sonarjs/cognitive-complexity': ['warn', 15],
        'sonarjs/no-duplicate-string': 'warn',
        'sonarjs/no-identical-functions': 'warn',
        'sonarjs/no-identical-conditions': 'error',
        'sonarjs/no-nested-conditional': 'warn'
    },
    plugins: [
        'jest',
        'import',
        'typescript',
        'react',
        'oxc',
        'unicorn',
        'node',
        'vitest'
    ],
    jsPlugins: [
        {
            name: 'sonarjs',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-sonarjs'))
        }
    ],
    options: {
        typeAware: true,
        typeCheck: true
    },
    env: {
        browser: true,
        node: true,
        builtin: true
    },
    overrides: [
        {
            // Oxlint 1.98 does not inherit top-level globals through extends.
            files: ['**/*'],
            globals: { Bun: 'readonly' }
        },
        {
            files: ['**/*.test.*', '**/*.spec.*'],
            env: { vitest: true }
        }
    ],
    categories: {
        correctness: 'error',
        suspicious: 'warn',
        pedantic: 'warn',
        perf: 'warn',
        restriction: 'warn',
        style: 'warn',
        nursery: 'warn'
    }
};
