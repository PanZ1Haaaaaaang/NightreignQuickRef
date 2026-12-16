import { Button, Checkbox, Drawer, Select } from 'antd';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import CharacterStatLabel from '@/components/common/CharacterStatLabel';
import { getTeardropAffixes, shortAffixName } from '@/features/nightfarers/conversion';
import { LIPULA_OPTIONS } from '@/features/nightfarers/lipula';
import type { NightfarerName } from '@/types';
import type { CharacterSettings, ComparisonRow } from './weaponCharacters';
import styles from './weaponPanelView.module.css';

const trades = LIPULA_OPTIONS.map(({ key, name }) => ({ label: name, value: key }));

interface Props {
  open: boolean;
  onClose: () => void;
  level: number;
  current: NightfarerName;
  characters: ComparisonRow[];
  settings: CharacterSettings;
  onChange: (settings: CharacterSettings) => void;
}

export default function WeaponCharacterDrawer({
  open,
  onClose,
  level,
  current,
  characters,
  settings,
  onChange,
}: Props) {
  const ordered = [...characters].sort((a, b) => Number(b.name === current) - Number(a.name === current));
  return (
    <Drawer
      title={`泪滴转职 · ${level} 级`}
      size={640}
      zIndex={1100}
      destroyOnHidden
      open={open}
      onClose={onClose}
      extra={<Button onClick={() => onChange({})}>全部重置</Button>}
    >
      <div className={styles.notes}>
        <p>每位渡夜者可选两条词条。先应用利普拉的交易，再按当前等级结算词条，12 级达到满值。</p>
        <p>修改会立即更新武器面板、战技试算和角色对比。</p>
      </div>
      {ordered.map(({ name, stats, panel }) => {
        const choice = settings[name];
        return (
          <section className={styles.characterSettings} key={name} aria-label={name}>
            <div className={styles.sectionHeading}>
              <CharacterAvatar name={name} />
              <strong>参考面板 {panel.referenceTotal}</strong>
            </div>
            <div className={styles.characterChoices}>
              <Checkbox.Group<string>
                className={styles.affixes}
                options={getTeardropAffixes(name).map(({ entryId, name: label }) => ({
                  value: entryId,
                  label: shortAffixName(label),
                }))}
                value={choice?.affixes ?? []}
                onChange={(affixes) => onChange({ ...settings, [name]: { ...choice, affixes } })}
              />
              <Select
                aria-label={`${name}的利普拉交易`}
                allowClear
                placeholder="利普拉的交易"
                options={trades}
                value={choice?.trade}
                onChange={(trade) => onChange({ ...settings, [name]: { ...choice, trade } })}
              />
            </div>
            <div className={styles.characterPoints}>
              {(['力气', '灵巧', '智力', '信仰', '感应'] as const).map((stat) => (
                <CharacterStatLabel key={stat} stat={stat} suffix={` ${stats[stat]}`} />
              ))}
            </div>
          </section>
        );
      })}
    </Drawer>
  );
}
