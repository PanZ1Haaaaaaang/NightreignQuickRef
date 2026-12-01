import type { EntryData } from '@/types';

export const loadTalismanEntries = async (): Promise<EntryData[]> =>
  (await import('@/data/zh-CN/talisman-entries.json')).default;

export function groupTalismanEntries(entries: EntryData[]): EntryData[][] {
  const byTalisman = new Map<string, EntryData[]>();
  for (const entry of entries) {
    const key = entry.talisman || entry.entry_id;
    const effects = byTalisman.get(key);
    if (effects) effects.push(entry);
    else byTalisman.set(key, [entry]);
  }
  return [...byTalisman.values()];
}
