# Haku extension catalog

This repository contains the curated index for Haku extensions. Haku reads `haku-catalog.json` from the default branch. Each entry points to a public GitHub repository and recommends a tagged version. GitHub repositories publish their own manifests and artifacts.

Each entry also pins the version it recommends: `commit` is the commit its tag pointed at when it was reviewed, and `manifestDigest` is the SHA-256 of that commit's `haku-extension.json`. Haku refuses to install or update to a curated release that no longer matches both, so a moved tag or a rewritten release waits for review. After changing a version, fill in the pins, review the diff and commit:

```sh
node scripts/pin.mjs
```

`node scripts/pin.mjs --check` fails when a pin is missing or out of date; the Check pins workflow runs it on every pull request. Set `GITHUB_TOKEN` to avoid GitHub's anonymous rate limit.

Set the catalog URL on a Haku instance with extension support.

```sh
HAKU_V1_EXTENSION_CATALOG=https://github.com/satorusaka/haku-extension-catalog
```

The [sample storage metrics extension](https://github.com/satorusaka/haku-sample-metrics) provides extension code that reads a JSON endpoint, a widget, and a local provider fixture.
