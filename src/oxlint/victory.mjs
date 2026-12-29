import { fileURLToPath } from 'node:url';

export default {
    jsPlugins: [
        {
            name: 'victory',
            specifier: fileURLToPath(
                new URL('./plugins/victory/index.js', import.meta.url),
            ),
        },
    ],
    rules: {
        'victory/prefer-shared-utils': 'warn',
    },
};
