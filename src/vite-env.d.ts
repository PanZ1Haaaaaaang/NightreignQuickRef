/// <reference types="vite/client" />

// 构建时注入
declare const __BUILD_TIME__: string;
declare const __GOODS_IMAGES_BY_NAME__: Readonly<Partial<Record<string, string>>>;
declare const __BLESSING_REFERENCES__: readonly { weapon: string; weaponId: number; name: string; iconId?: number }[];
declare const __WEAPON_REFERENCES__: Readonly<Partial<Record<string, { iconId: number; familyId?: number }>>>;
declare const __WEAPON_ENCHANTMENTS__: {
  skills: Readonly<Partial<Record<number, { name: string; effects: readonly import('./types').WeaponEnchantment[] }>>>;
  fixed: Readonly<Partial<Record<number, number>>>;
};

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.jpeg' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}
