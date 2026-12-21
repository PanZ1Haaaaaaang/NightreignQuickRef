import frederick from '@/assets/char/s41400.webp';
import helen from '@/assets/char/s41401.webp';
import sebastian from '@/assets/char/s41402.webp';

// BuddyParam 27000000 / 27100000 / 27200000 的 iconId。
const portraits = new Map([
  ['海伦', helen],
  ['弗雷德利克', frederick],
  ['塞巴斯蒂安', sebastian],
]);

export const revenantFamilyIconOf = (name: string) => portraits.get(name);
