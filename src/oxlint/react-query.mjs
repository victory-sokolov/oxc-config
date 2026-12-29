import { fileURLToPath } from 'node:url';

export default {
    jsPlugins: [
        {
            name: '@tanstack/query',
            specifier: fileURLToPath(import.meta.resolve('@tanstack/eslint-plugin-query'))
        }
    ],
    rules: {
        '@tanstack/query/exhaustive-deps': 'error',
        '@tanstack/query/stable-query-client': 'error',
        '@tanstack/query/no-unstable-deps': 'warn',
        '@tanstack/query/no-rest-destructuring': 'warn'
    }
};
