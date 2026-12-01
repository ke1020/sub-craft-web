/*
 * SubCraft Web · 全局配置
 *
 * 这是源码阶段的配置文件，构建时会被打进 JS 产物。
 * 修改后需要重新运行 npm run build 才会生效；部署后的产物里没有可直接修改的 config.js。
 */
export const APP_CONFIG = {
  /* 设置面板「关于」里的链接 */
  about: {
    website: 'https://www.xkapps.cn',
    github: 'https://github.com/ke1020/sub-craft-web',
    gitee: 'https://gitee.com/xkpro/sub-craft-web',
    // 下载离线版：填写完整地址后，设置「关于」中才会显示该入口
    offline: 'https://www.xkapps.cn/'
  }
};
