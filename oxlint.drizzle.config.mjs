export default {
    jsPlugins: [
        { name: 'drizzle', specifier: 'eslint-plugin-drizzle' },
        { name: 'drizzle-security', specifier: 'oxlint-plugin-drizzle-security' }
    ],
    rules: {
        'drizzle/enforce-delete-with-where': ['error', { drizzleObjectName: ['db'] }],
        'drizzle/enforce-update-with-where': ['error', { drizzleObjectName: ['db'] }],
        'drizzle-security/no-mass-assignment': 'error',
        'drizzle-security/no-raw-identifier-interpolation': 'error',
        'drizzle-security/no-unsafe-query': 'error',
        'drizzle-security/no-unscoped-mutation': 'error'
    }
}
