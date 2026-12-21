import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import inGameEntries from './src/data/zh-CN/in-game-entries.json' with { type: 'json' };
import itemEffects from './src/data/zh-CN/item-effects.json' with { type: 'json' };
import legendaryEffects from './src/data/zh-CN/legendary-weapon-effects.json' with { type: 'json' };
import weaponPanel from './src/data/zh-CN/weapon-panel.json' with { type: 'json' };
import skillPreview from './src/data/zh-CN/weapon-skill-preview.json' with { type: 'json' };

// GitHub Pages 部署在子路径，Vercel 部署在根路径
const isVercel = process.env.VERCEL === '1' || process.env.VERCEL === 'true';

// 让资料表按名称查物品图标，兼容锻造石编号的全角和半角写法。
const goodsImagesByName = Object.fromEntries(itemEffects.map(({ name, image }) => [name.normalize('NFKC'), image]));

// 同名庇佑可来自不同武器。按词条 ID 关联，其他页面只加载名称与图标索引。
const blessingStatusIcons = new Map(
  inGameEntries
    .filter((entry) => entry.entry_type === '庇佑')
    .map(({ entry_id, statusIconId }) => [Number(entry_id), statusIconId]),
);
const blessingReferences = Object.entries(legendaryEffects[0]).map(
  ([weapon, { weaponId, attachEffectId, 特效: name }]) => ({
    weapon,
    weaponId,
    name,
    iconId: blessingStatusIcons.get(attachEffectId),
  }),
);

// 资料页只需要图标和图鉴链接，避免在浏览器里加载整份面板参数。
const weaponReferences: Record<string, { iconId: number; familyId?: number }> = {};
for (const [id, { name, familyId, iconId }] of Object.entries(weaponPanel.weapons)) {
  if (Number(id) !== familyId) continue;
  // 隐士的手杖、指头圣印记各有两个同名家族，只有名字时只显示共用图标。
  weaponReferences[name] = weaponReferences[name] ? { iconId } : { iconId, familyId };
}

// 图鉴只需附魔参数和固定战技的映射，具体命中段仍在展开战技试算时加载。
const enchantments = Object.fromEntries(
  Object.entries(skillPreview.skills).flatMap(([id, skill]) =>
    'enchantments' in skill ? [[id, { name: skill.name, effects: skill.enchantments }]] : [],
  ),
);
const skillPools: Record<number, number[]> = skillPreview.pools;
const fixedEnchantments: Record<number, number> = {};
for (const [id, weapon] of Object.entries(skillPreview.weapons)) {
  const art = weapon.directArt ?? weapon.baseArt;
  if (!enchantments[art]) continue;
  if (
    // 出击武器用初始战技，掉落武器还可能有随机战技，不能只看 directArt。
    (weapon.directArt !== null && weapon.pools.some(({ tableId }) => tableId === 1200)) ||
    weapon.pools.every(({ tableId }) => tableId === -1 || skillPools[tableId].every((skill) => skill === art))
  ) {
    fixedEnchantments[Number(id)] = art;
  }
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
    __BLESSING_REFERENCES__: JSON.stringify(blessingReferences),
    __WEAPON_REFERENCES__: JSON.stringify(weaponReferences),
    __WEAPON_ENCHANTMENTS__: JSON.stringify({ skills: enchantments, fixed: fixedEnchantments }),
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
