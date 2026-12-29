import { fileURLToPath } from 'node:url';

export default {
    jsPlugins: [
        {
            name: 'react-web-api',
            specifier: fileURLToPath(import.meta.resolve('eslint-plugin-react-web-api'))
        }
    ],
    rules: {
        'react-web-api/no-leaked-interval': 'warn',
        'react-web-api/no-leaked-timeout': 'warn'
    }
};
