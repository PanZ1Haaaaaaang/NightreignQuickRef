import { useEffect, useState } from 'react';
import { loadNightfarerLevels } from './levels';

export const useNightfarerLevels = (enabled = true) => {
  const [levels, setLevels] = useState<Awaited<ReturnType<typeof loadNightfarerLevels>>>();

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    void loadNightfarerLevels().then((loaded) => {
      if (!disposed) setLevels(loaded);
    });
    return () => {
      disposed = true;
    };
  }, [enabled]);

  return levels;
};

export const useNightfarerLevel15 = (enabled = true) => useNightfarerLevels(enabled)?.level15;
