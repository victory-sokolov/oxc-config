import { fileURLToPath } from 'node:url'

export default {
    jsPlugins: [
        {
            name: 'react-native',
            specifier: fileURLToPath(import.meta.resolve('oxlint-plugin-react-native'))
        }
    ],
    rules: {
        'react/react-in-jsx-scope': 'off',
        'react-native/no-color-literals': 'warn',
        'react-native/no-inline-styles': 'warn',
        'react-native/no-single-element-style-arrays': 'warn',
        'react-native/no-unused-styles': 'warn'
    }
}
