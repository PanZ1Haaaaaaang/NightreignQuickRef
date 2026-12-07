import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Empty, Spin } from 'antd';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import TalismanName from '@/components/common/TalismanName';
import { MAGE_TOWER_TALISMAN_SOURCE, type TalismanDropPoolName } from '@/config/talismanCategoryConfig';
import { groupTalismanEntries, loadTalismanEntries } from '@/features/entries/talismanEntries';
import type { EntryData } from '@/types';
import styles from './dropPoolView.module.css';

export interface TalismanPoolSelection {
  name: TalismanDropPoolName;
  percent: number;
  detail?: string | null;
}

interface TalismanPoolDrawerProps {
  open: boolean;
  onClose: () => void;
  selection?: TalismanPoolSelection;
}

const TalismanPoolDrawer = ({ open, onClose, selection }: TalismanPoolDrawerProps) => {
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

  const name = selection?.name;
  const percent = selection?.percent ?? 0;
  const talismans = useMemo(() => {
    if (!entries || !name) return [];
    return groupTalismanEntries(entries).filter((effects) =>
      effects.some((effect) =>
        name === MAGE_TOWER_TALISMAN_SOURCE ? effect.dropSources?.includes(name) : effect.category === name,
      ),
    );
  }, [entries, name]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="min(560px, 100vw)"
      zIndex={1100}
      title={
        <div className={styles.basePoolTitle}>
          <span className={styles.basePoolTitleMain}>护符池 · {name}</span>
          <span className={styles.basePoolTitleSub}>
            该护符池有 {percent}% 概率出护符
            {talismans.length > 0 && ` · 共 ${talismans.length} 件`}
          </span>
        </div>
      }
      styles={{ body: { padding: '8px 16px 16px' } }}
    >
      {selection?.detail && <div className={styles.talismanPoolCondition}>{selection.detail}</div>}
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
            池内各护符等权，每件约 {(100 / talismans.length).toFixed(2)}%
            {percent < 100 && `，折合本选项约 ${(percent / talismans.length).toFixed(2)}%`}。
          </div>
          <div className={styles.buffList}>
            {talismans.map((effects) => (
              <div key={effects[0].entry_id} className={styles.buffItem}>
                <div className={styles.buffName}>
                  {effects[0].talisman && <TalismanName name={effects[0].talisman} />}
                </div>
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
