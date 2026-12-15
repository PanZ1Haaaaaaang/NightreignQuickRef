// SpEffectParam.magicSubCategoryChange1–3 对照命中行的 subCategory1–5。
// 同一个词条有多个匹配条件时只列一次。编号取自对应词条的一档或代表效果。
export const attackBonuses = [
  { label: '近战', name: '提升近战攻击力', effectId: 8320500, categories: [130] },
  { label: '战技', name: '提升战技攻击力', effectId: 8350000, categories: [112, 111] },
  { label: '轻攻击首段', name: '强化轻攻击的第一记攻击', effectId: 7040000, categories: [119] },
  { label: '跳跃', name: '强化跳跃攻击', effectId: 8320300, categories: [102] },
  { label: '蓄力攻击', name: '强化蓄力攻击', effectId: 8320100, categories: [100] },
  { label: '战技蓄力', name: '强化魔法、祷告、战技的蓄力使用', effectId: 330900, categories: [110, 111] },
  { label: '咆哮与吐息', name: '强化咆哮与吐息', effectId: 8380000, categories: [106, 116, 107] },
  { label: '射击', name: '强化射击', effectId: 8340000, categories: [105, 113, 118] },
  { label: '双手各持', name: '提升双手各持时的攻击力', effectId: 8310000, categories: [125] },
  { label: '双手共持', name: '提升双手共持时的攻击力', effectId: 8300000, categories: [124] },
  { label: '翻滚攻击', name: '强化翻滚攻击', effectId: 8320700, categories: [128, 129] },
];

export function matchAttackBonuses(subCategories: readonly number[]) {
  return attackBonuses.filter(({ categories }) => categories.some((id) => subCategories.includes(id)));
}

export const attackBonusHint = '每段独立判定。130 匹配近战，112 或 111 匹配战技。同一词条命中多个分类只列一次。';
