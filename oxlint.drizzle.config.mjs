export default {
    jsPlugins: [{ name: 'drizzle', specifier: 'eslint-plugin-drizzle' }],
    rules: {
        'drizzle/enforce-delete-with-where': ['error', { drizzleObjectName: ['db'] }],
        'drizzle/enforce-update-with-where': ['error', { drizzleObjectName: ['db'] }]
    }
}
