import { useMemo, useState } from 'react';
import { Input, Space, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import AttackBonusButton from '@/components/common/AttackBonusButton';
import EntryStatusIcon from '@/components/common/EntryStatusIcon';
import { BlessingHitBonuses } from '@/components/common/WeaponHitBonuses';
import WieldingPreview from '@/components/common/WieldingPreview';
import { weaponImageColumn } from '@/components/common/weaponImageColumn';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import { WEAPON_BLESSING_REFERENCE } from '@/config/dataSourceConfig';
import { attackBonuses, attackBonusHint, matchAttackBonuses } from '@/features/weapons/attackBonuses';
import { weaponBlessings as rows } from '@/features/weapons/weaponBlessings';
import styles from './weaponSkillMagicView.module.css';

type Blessing = (typeof rows)[number];

const matchesBonus = (row: Blessing, name: string) =>
  row.hits.some(
    (hit) => !('npc' in hit && hit.npc) && matchAttackBonuses(hit.subCategories).some((bonus) => bonus.name === name),
  );

const getColumns = (wielded: boolean): TableColumnsType<Blessing> => [
  { ...weaponImageColumn, dataIndex: 'name' },
  { title: '武器名称', dataIndex: 'name', width: 122 },
  {
    title: '类型',
    dataIndex: '类型',
    width: 90,
    filters: [...new Set(rows.map((row) => row.类型))].map((value) => ({ text: value, value })),
    onFilter: (value, row) => row.类型 === value,
  },
  {
    title: '庇佑',
    dataIndex: '特效',
    width: 152,
    render: (name, row) => (
      <Space size={6}>
        <EntryStatusIcon iconId={row.statusIconId} framed wielded={wielded} />
        {name}
      </Space>
    ),
  },
  {
    title: '作用',
    dataIndex: '作用',
    width: 100,
    filters: [...new Set(rows.map((row) => row.作用))].map((value) => ({ text: value, value })),
    onFilter: (value, row) => row.作用 === value,
  },
  { title: '描述', dataIndex: '描述', render: renderImpulseText },
  {
    title: '各段适用词条',
    key: 'bonuses',
    width: 314,
    filters: attackBonuses
      .filter(({ name }) => rows.some((row) => matchesBonus(row, name)))
      .map(({ name }) => ({ text: name, value: name })),
    onFilter: (value, row) => matchesBonus(row, String(value)),
    render: (_, row) => (row.hits.length ? <BlessingHitBonuses hits={row.hits} note={row.bonusNote} /> : '—'),
  },
  { title: '削韧', dataIndex: '削韧', width: 170 },
];

export default function WeaponBlessingView({ initialKeyword }: { initialKeyword: string }) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [wielded, setWielded] = useState(true);
  const columns = useMemo(() => getColumns(wielded), [wielded]);
  const search = keyword.trim();
  const results = rows.filter(
    (row) => row.name.includes(search) || row.特效.includes(search) || row.作用.includes(search),
  );

  return (
    <>
      <div className={styles.blessingToolbar}>
        <Input
          aria-label="搜索武器、庇佑或作用"
          placeholder="搜索武器、庇佑或作用"
          prefix={<SearchOutlined />}
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          allowClear
          className={styles.blessingSearch}
        />
        <AttackBonusButton />
        <WieldingPreview wielded={wielded} onChange={setWielded} />
      </div>
      <Table
        className={styles.table}
        columns={columns}
        dataSource={results}
        rowKey="weaponId"
        pagination={false}
        size="small"
        bordered
        scroll={{ x: 1238 + weaponImageColumn.width }}
        locale={{ emptyText: '没有匹配的武器或庇佑' }}
      />
      <p className={styles.blessingSource}>
        {attackBonusHint}
        展开各段查看参数。筛选会保留至少一段匹配的武器，排除待实测的命中段。破折号表示庇佑没有独立的直接伤害段。
        <br />
        数据参考 Smithbox 解包与社区资料。基值和倍率采用参数口径，实际命中与触发条件见各项说明。{' '}
        <a href={WEAPON_BLESSING_REFERENCE.url} target="_blank" rel="noreferrer">
          {WEAPON_BLESSING_REFERENCE.title}
        </a>
      </p>
    </>
  );
}
