# `@victory-sokolov/oxc-config`

Shared Oxlint and Oxfmt configuration presets.

## Install

Install the tools and the config package in each project:

```sh
npm install --save-dev oxlint oxfmt oxlint-tsgolint eslint-plugin-sonarjs @victory-sokolov/oxc-config
```

## Oxlint

Create `oxlint.config.ts` in the project root:

```ts
import sharedConfig from '@victory-sokolov/oxc-config/oxlint'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [sharedConfig]
})
```

Add project-specific rules, ignores, globals, or settings in this local config.

## Oxfmt

Create `oxfmt.config.ts` in the project root:

```ts
import sharedConfig from '@victory-sokolov/oxc-config/oxfmt'

export default sharedConfig
```

The `$schema` entry from the JSON config is omitted because it is an editor hint, not a formatter option.

To override shared options, spread the preset and set the project-specific value:

```ts
import sharedConfig from '@victory-sokolov/oxc-config/oxfmt'

export default {
    ...sharedConfig,
    printWidth: 100
}
```

## Publishing

Publishing is triggered when a GitHub Release is published. Configure npm trusted publishing for the `victory-sokolov/oxc-config` repository and the `publish.yml` workflow, then create a release for the package version (for example, tag `v0.1.0`). The workflow calls the reusable [npm publish workflow](https://github.com/victory-sokolov/github-actions/blob/main/.github/workflows/npm-publish.yml) and publishes with provenance without an npm token.
