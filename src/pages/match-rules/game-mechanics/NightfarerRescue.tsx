import { useState } from 'react';
import { Button, Select } from 'antd';
import type { TableColumnsType } from 'antd';
import { abilityKindOf } from '@/assets/icons/abilities';
import { revenantFamilyIconOf } from '@/assets/icons/revenantFamily';
import AbilityIcon from '@/components/common/AbilityIcon';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import GameIcon from '@/components/common/GameIcon';
import GoodsLabel from '@/components/common/GoodsLabel';
import PagedTable from '@/components/common/PagedTable';
import { MixedMagicName } from '@/components/common/SkillName';
import { nightfarerRescueRows, type NightfarerRescueRow } from './nightfarerRescueRows';
import { rescueResultColumns } from './rescueResultColumns';
import styles from './rescueView.module.css';

const characters = [...new Set(nightfarerRescueRows.map((row) => row.character))].map((name) => ({
  label: name,
  value: name,
}));

function ActionName({ row, compact = false }: { row: NightfarerRescueRow; compact?: boolean }) {
  const { character, skill, image } = row;
  const label = compact ? skill.slice(skill.indexOf('：') + 1) : skill;
  if (image) return <GoodsLabel image={image}>{label}</GoodsLabel>;
  if (skill.startsWith('技艺：混合魔法（')) return <MixedMagicName name={label} />;

  const kind = abilityKindOf(skill.split('：')[0]);
  if (!kind) return label;
  const icon = <AbilityIcon character={character} kind={kind} size={20} loading="lazy" />;
  const summon = label.match(/^((?:技艺：)?召唤灵魂)（([^·）]+)(?:·(.+))?）$/);
  if (summon) {
    const [, title, member, move] = summon;
    const skillName = (
      <span className={styles.ability}>
        {icon}
        {title}
      </span>
    );
    const memberName = (
      <span className={styles.ability}>
        <GameIcon src={revenantFamilyIconOf(member)} size={20} loading="lazy" />
        {member}
      </span>
    );
    if (compact)
      return (
        <>
          {skillName}
          {memberName}
          {move && <span>{move}</span>}
        </>
      );
    return (
      <span>
        {skillName}（{memberName}
        {move && `·${move}`}）
      </span>
    );
  }
  return (
    <span className={styles.ability}>
      {icon}
      <span>{label}</span>
    </span>
  );
}

function columns(compact: boolean): TableColumnsType<NightfarerRescueRow> {
  const results = rescueResultColumns<NightfarerRescueRow>(compact, '救起所需次数 / 时间');
  if (compact)
    return [
      {
        title: '渡夜者 / 救援方式',
        key: 'action',
        render: (_, row) => (
          <div className={styles.compactAbility}>
            <CharacterAvatar
              name={row.character}
              label={`${row.character} · ${row.skill.split('：')[0].replace('遗物效果', '遗物')}`}
              size={16}
            />
            <ActionName row={row} compact />
            <span className={styles.condition}>{row.detail}</span>
          </div>
        ),
      },
      ...results,
    ];
  return [
    {
      title: '渡夜者',
      dataIndex: 'character',
      width: 118,
      render: (name: string) => <CharacterAvatar name={name} />,
    },
    {
      title: '救援方式',
      key: 'action',
      render: (_, row) => <ActionName row={row} />,
    },
    { title: '命中条件 / 分段', dataIndex: 'detail', width: '24%' },
    ...results,
  ];
}

interface NightfarerRescueProps {
  compact: boolean;
  keyword: string;
  onSearch: (value: string) => void;
}

export default function NightfarerRescue({ keyword, onSearch, compact }: NightfarerRescueProps) {
  const [character, setCharacter] = useState<string>();
  const query = keyword.replace(/\s/g, '');
  const rows = nightfarerRescueRows.filter(
    (row) =>
      (!character || row.character === character) &&
      (!query ||
        [row.character, row.skill, row.detail, row.searchAlias].some((text) =>
          text?.toLowerCase().replace(/\s/g, '').includes(query),
        )),
  );
  return (
    <>
      <div className={styles.selection}>
        <Select
          className={styles.characterSelect}
          aria-label="筛选渡夜者"
          placeholder="全部渡夜者"
          showSearch={{ optionFilterProp: 'label' }}
          allowClear
          options={characters}
          optionRender={({ label }) => <CharacterAvatar name={String(label)} size={18} />}
          value={character}
          onChange={setCharacter}
        />
        <Button
          onClick={() => {
            setCharacter(undefined);
            onSearch('温热石');
          }}
        >
          3 级温热石
        </Button>
        <span aria-live="polite">{rows.length} 条</span>
      </div>
      <div className={styles.hint}>
        多段按全中合计，持续效果按命中次数计算。温热石按单颗持续救援估算。横线表示单颗不足、救人值随攻击变化或数值待实测。均未计入量表回填。
      </div>
      <PagedTable
        rowKey="key"
        size="small"
        bordered
        className={styles.table}
        columns={columns(compact)}
        dataSource={rows}
        contextKey={JSON.stringify([character, query])}
        tableLayout="fixed"
        scroll={{ x: compact ? 280 : 820 }}
        locale={{ emptyText: '没有匹配的救人值记录' }}
      />
    </>
  );
}
