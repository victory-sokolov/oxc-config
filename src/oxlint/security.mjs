import { fileURLToPath } from 'node:url';

export default {
    jsPlugins: [
        {
            name: 'security',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-security'))
        }
    ],
    rules: {
        'security/detect-unsafe-regex': 'error',
        'security/detect-eval-with-expression': 'error',
        'security/detect-non-literal-regexp': 'warn',
        'security/detect-non-literal-fs-filename': 'warn',
        'security/detect-child-process': 'warn'
    }
};
