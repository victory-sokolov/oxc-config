import baseConfig from './oxlint.config.mjs'

export default {
    plugins: [...baseConfig.plugins, 'nextjs'],
    rules: {
        'react/react-in-jsx-scope': 'off'
    }
}
