# SubCraft Web

**English** · [简体中文](README.zh-CN.md)

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](./LICENSE)

A browser-based subtitle editor built with Vite. Source code is organized under `src/`; the build output is a pure static site that can be deployed directly to EdgeOne Makers or any static host.

![SubCraftWeb subtitle editor UI](docs/images/ui-en.jpg)

Besides the online version, there is also a 💻 offline version — [[Check it out]](https://github.com/ke1020/SubCraft/releases/latest)

## Project Structure

```
src/
  index.html          Page structure (includes SVG icon sprite; Vite root)
  config.js           Global config (source-stage config, bundled into JS at build)
  styles/main.css     All styles (Inter font inlined as base64, no external requests)
  scripts/app.js      App core: DOM refs, rendering, interactions and shortcut orchestration
  scripts/i18n.js     Chinese/English strings and the data-i18n apply function
  scripts/settings.js Settings: storage keys, defaults, ASS style definitions, read/write
  scripts/util/       format.js (time/number formatting), dom.js (DOM helpers)
  scripts/subtitle/   parse.js (SRT/VTT/ASS parsing), serialize.js (export)
vite.config.js        Dev/build config (root points to src/, output to dist/ at the project root)
edgeone.json          EdgeOne Makers build config
dist/                 Build output (git-ignored)
```

## Global Configuration

`src/config.js` exports `APP_CONFIG`, imported by `scripts/app.js`, and provides the links in the Settings "About" section. The website and offline-version download are per site edition, while GitHub / Gitee are shared by both editions:

```js
export const APP_CONFIG = {
  github: 'https://github.com/ke1020/sub-craft-web',
  gitee: 'https://gitee.com/xkpro/sub-craft-web',
  variants: {
    domestic: {
      website: 'https://www.xkapps.cn',
      offline: 'https://www.xkapps.cn/apps/subcraft/download'
    },
    international: {
      website: 'https://xkapp.dev',
      offline: 'https://xkapp.dev/apps/subcraft/download'
    }
  }
};
```

The edition is chosen at runtime from the visiting hostname: hosts under `xkapp.dev` (or its subdomains) use the international edition and everything else uses the domestic edition, so the same build can be deployed to both domains. If `variants.*.offline` is left empty, the offline-download entry is hidden and appears only once a full URL is set. This file **can only be edited during development**: it is bundled into the JS output at build time, there is no standalone `config.js` in `dist/`, and the config cannot be changed after deployment — changing links requires editing the source, rebuilding and redeploying.

## Development

```bash
npm install
npm run dev      # http://127.0.0.1:8765/
```

The browser auto-reloads after you edit HTML / CSS / JS under `src/` (HTML changes trigger a full page reload).

## Build & Preview

```bash
npm run build    # dist/index.html + dist/assets/index-*.{css,js}
npm run preview  # http://127.0.0.1:8766/
```

The output uses relative paths (`base: './'`), so it works under any directory or edge-storage prefix; CSS / JS are content-hashed for long-term caching.

## Deploy to EdgeOne Makers

1. Push to GitHub / Gitee, create a project in Makers and connect the repository (you can also upload a ZIP directly in the console; `node_modules/` and `dist/` are not needed);
2. The platform detects Vite automatically; the build command is `npm run build` and the output directory is `dist`;
3. The `edgeone.json` in the repository root already pins the build parameters, so you don't need to fill them in the console:

```json
{
  "installCommand": "npm install",
  "buildCommand": "npm run build",
  "outputDirectory": "./dist",
  "nodeVersion": "22.21.1"
}
```

The Node version must be ≥ 22.12 (required by Vite 8); the platform's preinstalled 22.21.1 / 24.5.0 / 24.11.0 all work.

Once deployed, visiting the site root `/` opens the editor.

## Notes

- Ports: dev uses 8765 and preview uses 8766, both with `strictPort` enabled; see `vite.config.js`.
- The entry was moved from the old `subtitle-editor.html` to `src/index.html`; both dev and production serve it at the root path `/`.
- Settings (theme, language, keep line breaks, ASS style) are stored in `localStorage`, all keys prefixed with `subeditor-`; timeline height, panel width and snapping state are remembered as well.
- The default language follows the site edition: the international edition (`xkapp.dev` domain) defaults to English and the domestic edition defaults to Chinese; users can switch in Settings and the choice is remembered.

## License

This project is licensed under the [Apache License 2.0](./LICENSE).

Licenses for the embedded Inter font and the Vite runtime code in the build output are listed in [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).
