# SubCraft Web

[English](README.md) · **简体中文**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](./LICENSE) 

浏览器版字幕编辑器，Vite 工程。源码按目录组织在 `src/` 下，构建产物是纯静态站点，可直接部署到 EdgeOne Makers 或任意静态托管。

![SubCraftWeb 字幕编辑器应用界面](docs/images/ui.jpg)

除了在线的版本，还有 💻 离线版哦 [[去看看]](https://github.com/ke1020/SubCraft/releases/latest)

## 目录

```
src/
  index.html          页面结构（含 SVG 图标 sprite，Vite 的 root）
  config.js           全局配置（源码阶段配置，构建时打进 JS）
  styles/main.css     全部样式（Inter 字体以 base64 内联，无外部请求）
  scripts/app.js      应用主体：DOM 引用、渲染、交互与快捷键编排
  scripts/i18n.js     中英文字案与 data-i18n 应用函数
  scripts/settings.js 设置项：存储键、默认值、ASS 样式定义与读写
  scripts/util/       format.js（时间/数字格式化）、dom.js（DOM 小工具）
  scripts/subtitle/   parse.js（SRT/VTT/ASS 解析）、serialize.js（导出）
vite.config.js        开发 / 构建配置（root 指向 src/，产物输出到根目录 dist/）
edgeone.json          EdgeOne Makers 构建配置
dist/                 构建产物（已 git 忽略）
```

## 全局配置

`src/config.js` 导出 `APP_CONFIG`，由 `scripts/app.js` 导入，用于设置面板「关于」区的链接。官网与离线版下载按站点版本区分，GitHub / Gitee 两版共用：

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

运行时按访问域名自动选择版本：hostname 为 `xkapp.dev` 或其子域时使用国际版，其余使用国内版，因此同一份构建产物部署到两个域名即可。`variants.*.offline` 留空时不会显示下载离线版入口，填写完整地址后才会出现。这个文件**只在开发阶段可改**：构建时会被打包进 JS 产物，`dist/` 里不再有单独的 `config.js`，部署后无法直接修改配置，改链接需要改源码并重新构建、部署。

## 开发

```bash
npm install
npm run dev      # http://127.0.0.1:8765/
```

修改 `src/` 下的 HTML / CSS / JS 后浏览器自动刷新（HTML 改动走整页 reload）。

## 构建与预览

```bash
npm run build    # dist/index.html + dist/assets/index-*.{css,js}
npm run preview  # http://127.0.0.1:8766/
```

产物使用相对路径（`base: './'`），放在任意目录或边缘存储的任意前缀下都能访问；CSS / JS 带内容哈希，便于长缓存。

## 部署到 EdgeOne Makers

1. 推到 GitHub / Gitee，在 Makers 新建项目并绑定仓库（也可以在控制台直接上传 ZIP，`node_modules/`、`dist/` 不用带）；
2. 平台按 Vite 识别，构建命令 `npm run build`、输出目录 `dist`；
3. 仓库根目录的 `edgeone.json` 已把构建参数固定下来，无需在控制台手填：

```json
{
  "installCommand": "npm install",
  "buildCommand": "npm run build",
  "outputDirectory": "./dist",
  "nodeVersion": "22.21.1"
}
```

Node 版本必须 ≥ 22.12（Vite 8 的要求），平台预装的 22.21.1 / 24.5.0 / 24.11.0 都可用。

部署完成后访问站点根路径 `/` 即是编辑器页面。

## 说明

- 端口：dev 用 8765、preview 用 8766，均开启 `strictPort`，改动见 `vite.config.js`。
- 入口已从旧的 `subtitle-editor.html` 改为 `src/index.html`，dev / 线上都直接访问根路径 `/` 即可。
- 设置项（主题、语言、保留换行、ASS 样式）保存在 `localStorage`，键名统一以 `subeditor-` 开头；时间轴高度、面板宽度、吸附状态同样会记住。
- 默认语言按站点版本：国际版（`xkapp.dev` 域名）默认英文，国内版默认中文；用户可在设置中切换，选择会被记住。

## 许可证

本项目采用 [Apache License 2.0](./LICENSE)。

内嵌 Inter 字体和构建产物中的 Vite 运行时代码许可见 [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)。