import type { OxlintConfig } from 'oxlint'

declare const config: OxlintConfig & { plugins: NonNullable<OxlintConfig['plugins']> }

export default config
