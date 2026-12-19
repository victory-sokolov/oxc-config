# `@vsokolov/oxc-config`

Shared Oxlint and Oxfmt configuration presets.

## Install

Install the tools and the config package in each project:

```sh
npm install --save-dev oxlint oxfmt oxlint-tsgolint eslint-plugin-sonarjs @vsokolov/oxc-config
```

## Oxlint

Create `oxlint.config.mts` in the project root (or `oxlint.config.ts` in an ESM project):

```ts
import sharedConfig from '@vsokolov/oxc-config/oxlint'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [sharedConfig]
})
```

Add project-specific rules, ignores, globals, or settings in this local config.

The base preset enforces unused-variable checks (with `_`-prefixed names allowed), warns on inconsistent type imports, and allows conventional short identifiers such as `i`, `# `@vsokolov/oxc-config`

Shared Oxlint and Oxfmt configuration presets.

## Install

Install the tools and the config package in each project:

```sh
npm install --save-dev oxlint oxfmt oxlint-tsgolint eslint-plugin-sonarjs @vsokolov/oxc-config
```

## Oxlint

Create `oxlint.config.mts` in the project root (or `oxlint.config.ts` in an ESM project):

```ts
import sharedConfig from '@vsokolov/oxc-config/oxlint'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [sharedConfig]
})
```

, and `_`. Existing complexity, file-length, and type-aware checks remain enabled.

### Optional framework presets

Use only the presets appropriate for each workspace; they are intended to extend the base preset, not replace it.

| Preset | Purpose | Additional dev dependencies |
| --- | --- | --- |
| `@vsokolov/oxc-config/oxlint/react-native` | React Native inline styles, color literals, redundant style arrays, and unused styles | `oxlint-plugin-react-native` |
| `@vsokolov/oxc-config/oxlint/drizzle` | Prevent unqualified `db.update()` and `db.delete()` calls | `eslint-plugin-drizzle`, `@typescript-eslint/utils` |
| `@vsokolov/oxc-config/oxlint/nextjs` | Enable the built-in Next.js plugin and modern JSX transform | None |

For an Expo / React Native workspace, install `oxlint-plugin-react-native`:

```sh
bun add -d oxlint-plugin-react-native
```

```ts
import baseConfig from '@vsokolov/oxc-config/oxlint'
import reactNative from '@vsokolov/oxc-config/oxlint/react-native'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [baseConfig, reactNative]
})
```

For a server workspace using Drizzle:

```sh
bun add -d eslint-plugin-drizzle @typescript-eslint/utils
```

```ts
import baseConfig from '@vsokolov/oxc-config/oxlint'
import drizzle from '@vsokolov/oxc-config/oxlint/drizzle'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [baseConfig, drizzle]
})
```

The Drizzle preset targets the conventional database variable `db`. Override `drizzleObjectName` on both rules if your database handle has a different name.

For a Next.js workspace:

```ts
import baseConfig from '@vsokolov/oxc-config/oxlint'
import nextjs from '@vsokolov/oxc-config/oxlint/nextjs'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [baseConfig, nextjs],
    settings: {
        next: { rootDir: '.' }
    }
})
```

In monorepos, keep workspace paths, ignore patterns, and local suppressions in each workspace config. Import the root config as the first entry in `extends` if you need to inherit root-specific settings. Set the complete built-in `plugins` list if overriding it, as Oxlint replaces that list instead of merging it.

When migrating an existing `.oxlintrc.json` to a TypeScript config, remove the old JSON config from that directory and run Oxlint to check for any stricter rules in the shared base. Do not ignore tests or disable correctness rules globally just to make a migration pass.

## Oxfmt

Create `oxfmt.config.ts` in the project root:

```ts
import sharedConfig from '@vsokolov/oxc-config/oxfmt'

export default sharedConfig
```

The `$schema` entry from the JSON config is omitted because it is an editor hint, not a formatter option.

To override shared options, spread the preset and set the project-specific value:

```ts
import sharedConfig from '@vsokolov/oxc-config/oxfmt'

export default {
    ...sharedConfig,
    printWidth: 100
}
```

## Tests

```sh
npm test
```

## Publishing

The `publish.yml` workflow uses the existing [NPM Release action](https://github.com/victory-sokolov/github-actions/tree/main/.github/actions/npm-release) when changes reach `main`. Semantic-release uses the `main` branch in `.releaserc.json`; use Conventional Commits and configure an `NPM_TOKEN` repository secret. It publishes the scoped package with public access.
