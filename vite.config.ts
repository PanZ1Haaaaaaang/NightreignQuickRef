import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import weaponPanel from './src/data/zh-CN/weapon-panel.json' with { type: 'json' };

// GitHub Pages 部署在子路径，Vercel 部署在根路径
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';

// 质变和战技资料表只需要基础武器的图标编号，避免在浏览器里加载整份面板参数。
const weaponIconIds = Object.fromEntries(
  Object.entries(weaponPanel.weapons)
    .filter(([id, weapon]) => Number(id) === weapon.familyId)
    .map(([, weapon]) => [weapon.name, weapon.iconId]),
);

// 第三方依赖分包规则（Vite 8 基于 Rolldown，manualChunks 只接受函数形式）
const vendorGroups: Array<{ name: string; test: RegExp }> = [
  // 图表库单独成 chunk：只有「角色数据 / 夜王Boss数据」两个懒加载页面会 import，
  // 单独成块后首屏不再无条件下载整套 G2。
  { name: 'charts-vendor', test: /node_modules[\\/]@antv[\\/]|node_modules[\\/]@ant-design[\\/](plots|charts)[\\/]/ },
  { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
  { name: 'antd-vendor', test: /node_modules[\\/](antd|@ant-design|rc-[^\\/]+)[\\/]/ },
  { name: 'utils-vendor', test: /node_modules[\\/]lodash[\\/]/ },
];

export default defineConfig({
  base: isVercel ? '/' : '/NightreignQuickRef/',
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __WEAPON_ICON_IDS__: JSON.stringify(weaponIconIds),
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id: string) {
          for (const group of vendorGroups) {
            if (group.test.test(id)) return group.name;
          }
        },
        // 产物文件名带 hash，便于缓存
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
      },
    },
    chunkSizeWarningLimit: 2300,
    minify: 'terser',
    sourcemap: false,
    // 目标环境：现代浏览器（antd 6 起不再支持 IE）
    target: 'es2020',
  },
  // 依赖预构建
  optimizeDeps: {
    include: ['react', 'react-dom', 'antd', 'lodash'],
  },
  server: {
    hmr: true,
  },
});
