import { createConfig } from '@vsokolov/oxc-config';
import formatConfig from '@vsokolov/oxc-config/oxfmt';
import baseConfig from '@vsokolov/oxc-config/oxlint';
import drizzle from '@vsokolov/oxc-config/oxlint/drizzle';
import nextjs from '@vsokolov/oxc-config/oxlint/nextjs';
import reactNative from '@vsokolov/oxc-config/oxlint/react-native';
import security from '@vsokolov/oxc-config/oxlint/security';
import { defineConfig as defineFormatConfig } from 'oxfmt';
import { defineConfig } from 'oxlint';

export const format = defineFormatConfig({ ...formatConfig, printWidth: 100 });

export const lint = defineConfig(
    createConfig({
        presets: ['drizzle', 'nextjs', 'react-native', 'security'],
        ignorePatterns: ['**/generated/**'],
        rules: { 'sonarjs/no-duplicate-string': 'off' }
    })
);

export const legacy = defineConfig({
    extends: [baseConfig, drizzle, nextjs, reactNative, security],
    ignorePatterns: baseConfig.ignorePatterns
});

// @ts-expect-error Unknown preset names must not be accepted.
createConfig({ presets: ['unknown'] });

// @ts-expect-error Invalid formatter configuration must not be accepted.
defineFormatConfig({ ...formatConfig, semi: 'yes' });

export const workspace = createConfig({ scope: 'workspace', presets: ['security'] });

// @ts-expect-error Root options are not valid in workspace mode.
createConfig({ scope: 'workspace', options: { typeAware: true } });
