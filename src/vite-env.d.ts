/// <reference types="vite/client" />

// 构建时注入
declare const __BUILD_TIME__: string;
declare const __WEAPON_ICON_IDS__: Readonly<Partial<Record<string, number>>>;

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
