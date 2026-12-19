import type { OxlintConfig } from 'oxlint'

declare const config: OxlintConfig & {
    plugins: NonNullable<OxlintConfig['plugins']>
    ignorePatterns: NonNullable<OxlintConfig['ignorePatterns']>
}

export default config
