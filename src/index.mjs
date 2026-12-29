import drizzle from './oxlint/drizzle.mjs';
import baseConfig from './oxlint/index.mjs';
import nextjs from './oxlint/nextjs.mjs';
import reactNative from './oxlint/react-native.mjs';
import reactQuery from './oxlint/react-query.mjs';
import reactWebApi from './oxlint/react-web-api.mjs';
import security from './oxlint/security.mjs';
import victory from './oxlint/victory.mjs';

const presets = {
    drizzle,
    nextjs,
    'react-native': reactNative,
    'react-query': reactQuery,
    'react-web-api': reactWebApi,
    security,
    victory
};

const { options: baseOptions, ...workspaceBase } = baseConfig;

export function createConfig({ presets: names = [], scope = 'root', ...local } = {}) {
    if (scope !== 'root' && scope !== 'workspace') {
        throw new Error(`Unknown Oxlint config scope: ${scope}`);
    }

    if (scope === 'workspace' && local.options !== undefined) {
        throw new Error('Oxlint workspace options must be configured at the root');
    }

    const selected = [...new Set(names)].map((name) => {
        if (!Object.hasOwn(presets, name)) {
            throw new Error(`Unknown Oxlint preset: ${name}`);
        }

        return presets[name];
    });

    return {
        ...local,
        extends: [scope === 'workspace' ? workspaceBase : baseConfig, ...selected],
        plugins: [
            ...new Set([
                ...baseConfig.plugins,
                ...selected.flatMap((preset) => preset.plugins ?? []),
                ...(local.plugins ?? [])
            ])
        ],
        ignorePatterns: [
            ...new Set([...baseConfig.ignorePatterns, ...(local.ignorePatterns ?? [])])
        ],
        ...(scope === 'root' && { options: { ...baseOptions, ...local.options } })
    };
}
