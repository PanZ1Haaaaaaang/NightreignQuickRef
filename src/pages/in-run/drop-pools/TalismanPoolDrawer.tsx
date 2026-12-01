import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Empty, Spin } from 'antd';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import { MAGE_TOWER_TALISMAN_SOURCE } from '@/config/talismanCategoryConfig';
import { groupTalismanEntries, loadTalismanEntries } from '@/features/entries/talismanEntries';
import type { EntryData } from '@/types';
import styles from './dropPoolView.module.css';

interface TalismanPoolDrawerProps {
  open: boolean;
  onClose: () => void;
  percent: number;
}

const TalismanPoolDrawer = ({ open, onClose, percent }: TalismanPoolDrawerProps) => {
  const [entries, setEntries] = useState<EntryData[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || entries || failed) return;
    let active = true;
    loadTalismanEntries()
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [open, entries, failed]);

  const talismans = useMemo(
    () =>
      groupTalismanEntries(entries ?? []).filter((effects) =>
        effects.some(({ dropSources }) => dropSources?.includes(MAGE_TOWER_TALISMAN_SOURCE)),
      ),
    [entries],
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="min(560px, 100vw)"
      zIndex={1100}
      title={
        <div className={styles.basePoolTitle}>
          <span className={styles.basePoolTitleMain}>护符池 · {MAGE_TOWER_TALISMAN_SOURCE}</span>
          <span className={styles.basePoolTitleSub}>
            掉落选项有 {percent}% 概率出护符
            {talismans.length > 0 && ` · 共 ${talismans.length} 件`}
          </span>
        </div>
      }
      styles={{ body: { padding: '8px 16px 16px' } }}
    >
      {failed ? (
        <Empty description={<span role="alert">护符词条加载失败。</span>}>
          <Button type="primary" onClick={() => window.location.reload()}>
            刷新页面
          </Button>
        </Empty>
      ) : !entries ? (
        <div className={styles.buffLoading} role="status">
          <Spin />
          <span>正在加载护符…</span>
        </div>
      ) : talismans.length === 0 ? (
        <Empty description="这个池没有对应护符" />
      ) : (
        <>
          <div className={styles.buffEffect}>
            池内各护符等权，每件约 {(100 / talismans.length).toFixed(2)}%，折合本选项约{' '}
            {(percent / talismans.length).toFixed(2)}%。
          </div>
          <div className={styles.buffList}>
            {talismans.map((effects) => (
              <div key={effects[0].entry_id} className={styles.buffItem}>
                <div className={styles.buffName}>{effects[0].talisman}</div>
                {effects.map((effect) => (
                  <div key={effect.entry_id} className={styles.buffEffect}>
                    {renderImpulseText(effect.explanation || effect.entry_name)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </Drawer>
  );
};

export default TalismanPoolDrawer;
