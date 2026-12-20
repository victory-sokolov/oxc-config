import { fileURLToPath } from 'node:url'

export default {
    jsPlugins: [
        {
            name: 'drizzle',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-drizzle'))
        },
        {
            name: 'drizzle-security',
            specifier: fileURLToPath(import.meta.resolve('oxlint-plugin-drizzle-security'))
        }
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
