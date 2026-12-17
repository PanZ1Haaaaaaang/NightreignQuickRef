import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import itemEffects from './src/data/zh-CN/item-effects.json' with { type: 'json' };
import weaponPanel from './src/data/zh-CN/weapon-panel.json' with { type: 'json' };

// GitHub Pages 部署在子路径，Vercel 部署在根路径
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';

// 商人表只需要物品图标，兼容两张表中锻造石编号的全角和半角写法。
const goodsImagesByName = Object.fromEntries(itemEffects.map(({ name, image }) => [name.normalize('NFKC'), image]));

// 资料页只需要图标和图鉴链接，避免在浏览器里加载整份面板参数。
const weaponReferences: Record<string, { iconId: number; familyId?: number }> = {};
for (const [id, { name, familyId, iconId }] of Object.entries(weaponPanel.weapons)) {
  if (Number(id) !== familyId) continue;
  // 隐士的手杖、指头圣印记各有两个同名家族，只有名字时只显示共用图标。
  weaponReferences[name] = weaponReferences[name] ? { iconId } : { iconId, familyId };
}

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
    __GOODS_IMAGES_BY_NAME__: JSON.stringify(goodsImagesByName),
    __WEAPON_REFERENCES__: JSON.stringify(weaponReferences),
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
