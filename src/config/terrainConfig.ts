export const TERRAIN_CONFIG = [
  { key: 'mountaintop', en: 'Mountaintop', zh: '山顶', commonName: '山顶', color: 'cyan' },
  { key: 'crater', en: 'The Crater', zh: '火山口', commonName: '火山', color: 'volcano' },
  { key: 'rottedWoods', en: 'Rotted Woods', zh: '腐败森林', commonName: '腐败森林', color: 'red' },
  { key: 'shroudedCity', en: 'Noklateo, the Shrouded City', zh: '隐城诺克拉提奥', commonName: '隐城', color: 'purple' },
  { key: 'greatHollow', en: 'The Great Hollow', zh: '大空洞', commonName: '大空洞', color: 'magenta' },
] as const;

export type TerrainKey = (typeof TERRAIN_CONFIG)[number]['key'];

export const findSpecialTerrain = (name: string) =>
  TERRAIN_CONFIG.find(({ zh, commonName }) => name === zh || name === commonName);
