export default {
    printWidth: 90,
    semi: true,
    tabWidth: 4,
    singleQuote: true,
    trailingComma: 'all',
    arrowParens: 'avoid',
    bracketSpacing: true,
    ignorePatterns: [
        '**/.claude/**',
        '**/.agents/**',
        '**/next-env.d.ts',
        '**/meta/**',
        '**/*lock'
    ],
    sortImports: {}
}
