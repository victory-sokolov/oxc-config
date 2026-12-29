import type { OxlintConfig } from 'oxlint';

export type PresetName = 'drizzle' | 'nextjs' | 'react-native' | 'react-query' | 'react-web-api' | 'security' | 'victory';

export type CreateConfigOptions = Omit<OxlintConfig, 'extends' | 'options'> & {
    presets?: readonly PresetName[];
} & (
        | { scope?: 'root'; options?: OxlintConfig['options'] }
        | { scope: 'workspace'; options?: never }
    );

export declare function createConfig(options?: CreateConfigOptions): OxlintConfig & {
    extends: NonNullable<OxlintConfig['extends']>;
    plugins: NonNullable<OxlintConfig['plugins']>;
    ignorePatterns: NonNullable<OxlintConfig['ignorePatterns']>;
};
