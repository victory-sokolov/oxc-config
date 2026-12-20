import { sharedIgnorePatterns } from './ignore-patterns.mjs';

export default {
    printWidth: 90,
    semi: true,
    tabWidth: 4,
    singleQuote: true,
    trailingComma: 'all',
    arrowParens: 'avoid',
    bracketSpacing: true,
    ignorePatterns: [
        ...sharedIgnorePatterns,
        '**/next-env.d.ts',
        '**/meta/**',
        '**/*lock'
    ],
    sortImports: {}
}
