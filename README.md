# `@vsokolov/oxc-config`

Shared Oxlint and Oxfmt configuration presets.

## Install

Install the tools and the config package in each project (Node.js 22.13+):

```sh
bun add -d oxlint oxfmt oxlint-tsgolint @vsokolov/oxc-config
```

Third-party lint plugins and their support utilities are installed by this package and resolved from its own location. No separate plugin installation is required. If migrating from an older version, remove direct plugin dependencies from the consuming project if they are not used elsewhere.

## Oxlint

Create `oxlint.config.mts` in the project root (or `oxlint.config.ts` in an ESM project). The helper automatically includes the base preset, applies the shared ignores at the root, and combines built-in plugins from the selected presets:

```ts
import { createConfig } from '@vsokolov/oxc-config';

export default createConfig({
    presets: ['drizzle', 'security'],
    ignorePatterns: ['**/generated/**'],
    rules: {
        'sonarjs/no-duplicate-string': 'off'
    }
});
```

All presets are optional. The available names are `drizzle`, `nextjs`, `react-native`, `react-query`, `react-web-api`, `security`, and `victory`. The helper deduplicates selected presets, built-in plugins and ignore patterns, applies base type-aware options at the root, and accepts local Oxlint options, settings, rules, globals and overrides. Local `plugins` and `ignorePatterns` are additive; local `rules` override the inherited rules. For custom `extends` chains or replacing the built-in plugin list, use Oxlint's `defineConfig` and the existing preset exports directly.

For nested workspace configurations in monorepos, set `scope: 'workspace'` to leave root-only linting options in the root config:

```ts
import { createConfig } from '@vsokolov/oxc-config';

export default createConfig({
    scope: 'workspace',
    presets: ['drizzle', 'security']
});
```

The existing configuration style remains supported:

```ts
import sharedConfig from '@vsokolov/oxc-config/oxlint'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [sharedConfig],
    ignorePatterns: sharedConfig.ignorePatterns
})
```

Add project-specific rules, ignores, globals, or settings in this local config. The base preset enables the Vitest environment so linted test files can use Vitest globals without `no-undef` warnings, and leaves Jest and Vitest global imports as written. Projects can enable a rule for their chosen test runner and import convention.

The base preset enforces unused-variable checks (with `_`-prefixed names allowed), warns on inconsistent type imports, and allows conventional short identifiers such as `i`, `$`, and `_`. Functions are limited to 100 lines and files to 400 lines, excluding blank lines and comments. Complexity and type-aware checks remain enabled. SonarJS explicitly warns about cognitive complexity above 15, duplicated strings and functions, and nested conditionals. Identical conditions are errors. These rules can be overridden locally when necessary.

### Shared ignore patterns

Both Oxlint and Oxfmt exclude `.claude`, `.agents`, `migrations`, `out`, and `.next` directories anywhere in the project using recursive globs. All files inside these directories are ignored, including hand-written migration files. CLI templates and tool configuration files are not excluded by these shared patterns.

The Oxlint base preset additionally excludes `tests`, `__tests__`, `dist`, `build`, `coverage`, and `node_modules` directories. Oxlint does not inherit `ignorePatterns` through `extends`, so reference the shared array directly in each root or nested configuration. This avoids repeating the glob list and works for both root and workspace invocations.

For additional project-specific exclusions, use `ignorePatterns: [...sharedConfig.ignorePatterns, '**/generated/**']`. In nested workspace configs that import the root config, use `ignorePatterns: rootConfig.ignorePatterns` (or spread it to append local exclusions).

Co-located `*.test.ts` and `*.test.tsx` files outside ignored directories remain linted.

### Optional framework presets

Use only the presets appropriate for each workspace; they are intended to extend the base preset, not replace it.

| Preset | Purpose |
| --- | --- |
| `@vsokolov/oxc-config/oxlint/react-query` | TanStack Query dependencies, stable clients, and subscription correctness |
| `@vsokolov/oxc-config/oxlint/react-web-api` | Leaked interval and timeout cleanup in React effects |
| `@vsokolov/oxc-config/oxlint/react-native` | React Native inline styles, color literals, redundant style arrays, and unused styles |
| `@vsokolov/oxc-config/oxlint/drizzle` | Require scoped mutations and detect unsafe SQL and mass assignment |
| `@vsokolov/oxc-config/oxlint/nextjs` | Enable the built-in Next.js plugin and modern JSX transform |
| `@vsokolov/oxc-config/oxlint/security` | Detect unsafe expressions, regular expressions and potentially unsafe Node.js calls |
| `@vsokolov/oxc-config/oxlint/victory` | Prefer verified shared utility implementations |

For an Expo / React Native workspace:

```ts
import baseConfig from '@vsokolov/oxc-config/oxlint'
import reactNative from '@vsokolov/oxc-config/oxlint/react-native'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [baseConfig, reactNative],
    ignorePatterns: baseConfig.ignorePatterns
})
```

For a server workspace using Drizzle:

```ts
import baseConfig from '@vsokolov/oxc-config/oxlint'
import drizzle from '@vsokolov/oxc-config/oxlint/drizzle'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [baseConfig, drizzle],
    ignorePatterns: baseConfig.ignorePatterns
})
```

The official Drizzle rules target the conventional database variable `db`. Override `drizzleObjectName` on both official rules if your database handle has a different name. The security plugin also checks for unscoped mutations, unsafe raw SQL, unsafe identifier interpolation, and mass assignment. All six rules are enabled as errors; the mutation checks can report the same unsafe call from both plugins. These checks complement, rather than replace, parameterized queries, authorization, and input validation.

For a security-focused workspace, use the helper with `presets: ['security']` or extend `@vsokolov/oxc-config/oxlint/security` directly. The preset uses `eslint-plugin-security` and keeps unsafe regular expressions and dynamic evaluation as errors. Non-literal regex construction, filesystem paths, and child-process use are warnings because these patterns can be legitimate. Warnings require review; the preset is not a comprehensive vulnerability scanner.

For a Next.js workspace:

```ts
import baseConfig from '@vsokolov/oxc-config/oxlint'
import nextjs from '@vsokolov/oxc-config/oxlint/nextjs'
import { defineConfig } from 'oxlint'

export default defineConfig({
    extends: [baseConfig, nextjs],
    ignorePatterns: baseConfig.ignorePatterns,
    settings: {
        next: { rootDir: '.' }
    }
})
```

In monorepos, keep workspace paths, ignore patterns, and local suppressions in each workspace config. Import the root config as the first entry in `extends` if you need to inherit root-specific settings. Set the complete built-in `plugins` list if overriding it, as Oxlint replaces that list instead of merging it.

When migrating an existing `.oxlintrc.json` to a TypeScript config, remove the old JSON config from that directory and run Oxlint to check for any stricter rules in the shared base. Do not ignore tests or disable correctness rules globally just to make a migration pass.

## Application correctness

The base preset explicitly enables type-aware warnings for unsafe type
assertions, assignments, returns, arguments, member access and calls, plus
an error for invalid native fetch options (for example a GET request with a
body). These use native Oxlint rules rather than duplicating type checks with
a structural matcher. Use `unknown` and runtime validation at external data
boundaries where appropriate.

For React applications using TanStack Query, opt into the existing ecosystem
plugins:

```ts
import { createConfig } from '@vsokolov/oxc-config';

export default createConfig({
    presets: ['react-query', 'react-web-api']
});
```

The two presets are independent. `react-query` enables exhaustive query-key
dependencies and stable QueryClient instances as errors; rest destructuring
and unstable dependencies are warnings. `react-web-api` warns about leaked
intervals and timeouts in React effects. The presets use upstream plugins
bundled with the config. They do not duplicate bespoke ast-grep checks.
The TanStack rule requiring typed plugin analysis (`no-void-query-fn`) is
not enabled because the current Oxlint JavaScript plugin interface does not
provide that type information.

## Victory custom rules

Opt in to the `victory` preset in projects that use `@vsokolov/utils`:

```ts
import { createConfig } from '@vsokolov/oxc-config';

export default createConfig({
    presets: ['victory'],
    rules: { 'victory/prefer-shared-utils': 'warn' }
});
```

### `victory/prefer-shared-utils`

The rule uses a generated, versioned registry of every callable public export from `@vsokolov/utils` and `@vsokolov/utils/node`. The initial registry contains all 186 callable exports of v1.9.0, including array, string, HTTP, filesystem, and other utilities.

It compares normalized implementation AST fingerprints (ignoring formatting, TypeScript-only annotations, and renamed local bindings) and recognizes verified alternative implementations of `unique`, `wait`, and the simple type guards. It recommends the correct package entry point. Global names, imported binding origins, property names, literals, async/generator semantics and control flow are preserved. Tiny expressions only match an identically named helper unless an explicit alternative pattern applies.

```ts
// Before
const dedupe = (items: string[]) => [...new Set(items)];
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

// After
import { unique as dedupe, wait as sleep } from '@vsokolov/utils';
```

By default, the rule does not report name coincidences alone. To also get a lower-confidence advisory for exported utility names with matching required and total argument counts (including overloads and rest parameters):

```ts
export default createConfig({
    presets: ['victory'],
    rules: {
        'victory/prefer-shared-utils': ['warn', { checkNames: true }]
    }
});
```

This optional mode does not compare parameter or return types. Even exact structural matches are advisory: custom Oxlint plugins lack type-aware analysis and cannot prove that external local helper implementations have identical semantics. Arbitrarily different implementations and renamed external dependencies may not match. No automatic fix is provided. Install `@vsokolov/utils` separately in consuming projects, and do not select this preset in the shared utils package itself. Set the rule to `off` or use an inline suppression for exceptions.

#### Updating the registry

```sh
bun run registry:generate          # latest published version
bun run registry:generate 1.9.0    # specific published version
bun run registry:check            # regenerate pinned version in memory and verify consistency
```

The generator reads the published declaration files and original TypeScript embedded in the npm package's source maps, without executing the package or adding a runtime dependency. It uses the same AST normalizer as the lint rule. Commit the generated registry when updating it; the checked-in JSON is shipped with the config so regular linting and tests require no network access to the utils package.

The **Refresh shared-utils registry** workflow checks weekly (or on manual dispatch) for a new published version, regenerates and validates the registry only when needed, and opens an update PR. To allow automatic PR creation, enable GitHub Actions' pull-request creation setting, or configure the optional `UTILS_REGISTRY_UPDATE_TOKEN` secret with a suitably scoped bot token that can push branches and open PRs. A bot token also lets the normal PR validation workflow trigger; the refresh workflow runs validation before opening its PR regardless.

## Oxfmt

Create `oxfmt.config.ts` in the project root:

```ts
import sharedConfig from '@vsokolov/oxc-config/oxfmt'

export default sharedConfig
```

The shared formatter uses semicolons and trailing commas in multiline objects, arrays, function parameters and arguments. Arrow functions omit optional parentheses around a single parameter. The exported formatter config includes TypeScript declarations. The `$schema` entry from the JSON config is omitted because it is an editor hint, not a formatter option.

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
bun run test
bun run typecheck
bun run test:package
```

The Validate workflow runs unit tests and TypeScript declaration checks on pull requests, then packs the package and installs it into an isolated consumer with Bun. The consumer verifies real Oxlint diagnostics, recursive ignores, Oxfmt output and published TypeScript exports without installing plugins directly.

## Publishing

The `publish.yml` workflow uses Bun to install dependencies and the existing [NPM Release action](https://github.com/victory-sokolov/github-actions/tree/main/.github/actions/npm-release) when changes reach `main`. Semantic Release uses the `main` branch in `release.config.cjs`; use Conventional Commits and configure an `NPM_TOKEN` repository secret. The shared action runs the build (preset tests; no compilation is needed). Semantic Release generates release notes, updates `CHANGELOG.md` and `package.json`, commits release assets back to `main`, tags the release, and publishes the scoped package to npm with public access. The workflow token must be allowed to push release commits to `main`. See [CHANGELOG.md](CHANGELOG.md) for previous releases.
