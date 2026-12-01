import { copyFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// 源码在 src/ 下，构建产物仍输出到项目根目录的 dist/
const srcDir = fileURLToPath(new URL('./src', import.meta.url));
const outDir = fileURLToPath(new URL('./dist', import.meta.url));
// 版本号唯一来源是 package.json，构建时注入成字面量
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  root: srcDir,
  // 用相对路径，dist 可以放在任意目录 / 边缘存储的任意前缀下直接访问
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(version || '')
  },
  plugins: [{
    name: 'copy-license-files',
    apply: 'build',
    async closeBundle() {
      await Promise.all([
        copyFile(new URL('./LICENSE', import.meta.url), new URL('./dist/LICENSE', import.meta.url)),
        copyFile(new URL('./THIRD-PARTY-NOTICES.md', import.meta.url), new URL('./dist/THIRD-PARTY-NOTICES.md', import.meta.url))
      ]);
    }
  }],
  server: {
    host: '127.0.0.1',
    port: 8765,
    strictPort: true
  },
  preview: {
    host: '127.0.0.1',
    port: 8766,
    strictPort: true
  },
  build: {
    outDir,
    emptyOutDir: true,
    target: 'es2020'
  }
});
