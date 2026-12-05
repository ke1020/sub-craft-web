/*
 * SubCraft Web · 全局配置
 *
 * 这是源码阶段的配置文件，构建时会被打进 JS 产物。
 * 修改后需要重新运行 npm run build 才会生效；部署后的产物里没有可直接修改的 config.js。
 */
export const APP_CONFIG = {
  /* 代码仓库链接（国内版 / 国际版共用） */
  github: 'https://github.com/ke1020/sub-craft-web',
  gitee: 'https://gitee.com/xkpro/sub-craft-web',
  /*
   * 按站点版本区分的链接：运行时依据访问域名自动选择——
   * hostname 为 xkapp.dev 或其子域时用国际版，其余用国内版。
   */
  variants: {
    /* 国内版：官网 xkapps.cn */
    domestic: {
      website: 'https://www.xkapps.cn',
      offline: 'https://www.xkapps.cn/apps/subcraft/download'
    },
    /* 国际版：官网 xkapp.dev */
    international: {
      website: 'https://xkapp.dev',
      offline: 'https://xkapp.dev/apps/subcraft/download'
    }
  }
};
