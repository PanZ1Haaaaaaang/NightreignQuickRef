import React, { useMemo, useState } from 'react';
import { Collapse, Input, Segmented, Select, Table, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import weaknessJson from '@/data/zh-CN/boss-weaknesses.json';
import nightlords from '@/data/zh-CN/nightlords.json';
import { DAMAGE_LABELS, damageTypeOf } from '@/assets/icons/damage';
import { nightlordImageOf } from '@/assets/icons/nightlords';
import { STATUS_LABELS, statusTypeOf } from '@/assets/icons/status';
import PagedTable from '@/components/common/PagedTable';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import GameIcon from '@/components/common/GameIcon';
import { MixedMagicName, SpellName, WeaponArtName } from '@/components/common/SkillName';
import StatusIcon from '@/components/common/StatusIcon';
import WeaponName from '@/components/common/WeaponName';
import { mergeAdjacentCells, renderNightlordName } from './nightlordTableColumns';
import styles from './weaknessSection.module.css';

type PlayerCount = '1' | '2' | '3';
type BuildupTab = 'actions' | 'arts' | 'spells' | 'items';

interface BossWeaknessRow {
  boss: string;
  bossId: number;
  stage: string;
  attribute: string;
  single: string;
  duo: string;
  trio: string;
  effect: string;
}

interface BuildupRow {
  name: string;
  weapon?: string;
  attr: string;
  value: string;
}

type InterruptRow = (typeof weaknessJson.interrupts)[number];

interface WeaknessData {
  meta: { title: string; author: string; source: string; sourceUrl: string; videoUrl: string; note: string };
  intro: string;
  bosses: BossWeaknessRow[];
  mechanics: typeof weaknessJson.mechanics;
  interrupts: InterruptRow[];
  playerNotes: Record<BuildupTab, string>;
  actions: { columns: string[]; rows: string[][] };
  arts: BuildupRow[];
  spells: BuildupRow[];
  items: BuildupRow[];
}

const DATA: WeaknessData = weaknessJson;
const normalPortraits = new Map(
  nightlords.map(({ id, icons }) => [id, icons.normal ? nightlordImageOf(icons.normal) : undefined]),
);

const renderBoss = (name: string, { bossId }: Pick<BossWeaknessRow, 'bossId'>) => (
  <span className={styles.bossCell}>
    <GameIcon src={normalPortraits.get(bossId)} size={40} loading="lazy" />
    {renderNightlordName(name)}
  </span>
);

const videoUrl = (part: number, time?: number) => {
  const url = new URL(DATA.meta.videoUrl);
  url.searchParams.set('p', String(part));
  if (time !== undefined) url.searchParams.set('t', String(time));
  return url.toString();
};

/** 带「可变」等后缀的属性按主名上色。 */
const ATTR_COLOR: Record<string, string> = {
  火焰: 'volcano',
  神圣: 'gold',
  雷电: 'geekblue',
  魔力: 'purple',
  出血: 'magenta',
  骤死: 'red',
  无属性: 'default',
};

const attributeParts = (attr: string) => {
  const base = attr.replace(/[（(].*$/, '').trim();
  const status = statusTypeOf(base);
  const damage = base === '无属性' ? 'standard' : damageTypeOf(base);
  const name = status ? STATUS_LABELS[status] : damage && base !== '无属性' ? DAMAGE_LABELS[damage] : base;
  return { base, damage, name, status };
};

const attrTag = (attr: string) => {
  const { base, damage, name, status } = attributeParts(attr);
  return (
    <Tag color={ATTR_COLOR[name] ?? ATTR_COLOR.无属性}>
      <span className="damage-type-option">
        {damage && <DamageTypeIcon type={damage} size={14} />}
        {status && <StatusIcon status={status} size={14} />}
        <span>{attr.replace(base, name)}</span>
      </span>
    </Tag>
  );
};

const damageOption = (value: string, icon: React.ReactNode) => ({
  value,
  label: (
    <span className="damage-type-option">
      {icon}
      <span>{value}</span>
    </span>
  ),
});

/** 异常类别在前、属性类别在后（与「夜王基础数据」的图标保持一致） */
const DAMAGE_FILTER_OPTIONS = [
  {
    label: '异常类别',
    options: (['poison', 'frostbite', 'scarletRot', 'deathBlight', 'bleed', 'sleep', 'madness'] as const).map(
      (status) =>
        damageOption(STATUS_LABELS[status], <StatusIcon status={status} size={16} className="damage-type-icon" />),
    ),
  },
  {
    label: '属性类别',
    options: (['magic', 'fire', 'lightning', 'holy'] as const).map((type) =>
      damageOption(DAMAGE_LABELS[type], <DamageTypeIcon type={type} size={16} className="damage-type-icon" />),
    ),
  },
  {
    label: '其他',
    options: [damageOption('无属性', <DamageTypeIcon type="standard" size={16} className="damage-type-icon" />)],
  },
];

const numStyle: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

/** 同一夜王的连续行合并（触发效果同样按夜王合并） */
const mergeBossRows = mergeAdjacentCells(DATA.bosses.map(({ bossId }) => bossId));

const PLAYER_LABEL: Record<PlayerCount, string> = { '1': '单人', '2': '双人', '3': '三人' };

const INTERRUPT_COLUMNS: TableColumnsType<InterruptRow> = [
  { title: '夜王', dataIndex: 'boss', width: 150, render: renderBoss },
  { title: '动作窗口', dataIndex: 'window', width: 230 },
  { title: '单人基础值', dataIndex: 'poise', width: 100, align: 'center' },
  { title: '属性加成与示例', dataIndex: 'bonus' },
  { title: '多人修正', dataIndex: 'multiplayer', width: 165 },
];

const artWeapons: Readonly<Record<string, string>> = {
  '欧赫剑舞（直剑）': '欧赫宝剑',
  '欧赫剑舞（大剑）': '玛雷家行刑剑',
  '不可挡之刃（直剑）': '秘文剑',
  '不可挡之刃（拳剑）': '秘文帕塔剑',
  '流体化（流体剑）': '诺克斯流体剑',
  '流体化（流体锤）': '诺克斯流体锤',
};

const BuildupTable: React.FC<{
  rows: BuildupRow[];
  category: BuildupTab;
  keyword: string;
  damageTypes: string[];
}> = ({ rows, category, keyword, damageTypes }) => {
  const search = keyword.trim();

  const filtered = useMemo(() => {
    const selected = damageTypes.length > 0 ? new Set(damageTypes) : null;
    return rows.filter((row) => {
      const { name } = attributeParts(row.attr);
      if (selected && !selected.has(name)) return false;
      if (!search) return true;
      return [row.name, row.weapon, row.attr, name, row.value].some((value) => value?.includes(search));
    });
  }, [rows, search, damageTypes]);

  const columns: TableColumnsType<BuildupRow> = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: '32%',
      render: (name: string, { weapon }) => {
        if (weapon) return <WeaponName name={weapon} label={name} blessing />;
        const [action] = name.split('-');
        if (category === 'arts') {
          const variant = artWeapons[action];
          return <WeaponArtName name={variant ? action.split('（')[0] : action} weapon={variant} label={name} />;
        }
        if (category === 'spells') {
          return action === '隐士' ? <MixedMagicName name={name} /> : <SpellName name={action} label={name} />;
        }
        return name;
      },
    },
    {
      title: '属性',
      dataIndex: 'attr',
      key: 'attr',
      width: 150,
      render: (attr: string) => attrTag(attr),
    },
    { title: '累积值', dataIndex: 'value', key: 'value', render: (v: string) => <span style={numStyle}>{v}</span> },
  ];

  return (
    <PagedTable
      columns={columns}
      dataSource={filtered}
      contextKey={JSON.stringify([category, search, damageTypes])}
      rowKey={(row) => `${row.name}-${row.attr}`}
      size="small"
      bordered
      scroll={{ x: 520 }}
      locale={{ emptyText: '没有匹配的条目' }}
    />
  );
};

const WeaknessSection: React.FC = () => {
  const [playerCount, setPlayerCount] = useState<PlayerCount>('1');
  const [tab, setTab] = useState<BuildupTab>('actions');
  const [keyword, setKeyword] = useState('');
  const [damageTypes, setDamageTypes] = useState<string[]>([]);

  const thresholdKey = playerCount === '1' ? 'single' : playerCount === '2' ? 'duo' : 'trio';

  const bossColumns: TableColumnsType<BossWeaknessRow> = [
    {
      title: '夜王',
      dataIndex: 'boss',
      key: 'boss',
      width: 240,
      onCell: mergeBossRows,
      render: renderBoss,
    },
    { title: '阶段', dataIndex: 'stage', key: 'stage', width: 220 },
    {
      title: '累积属性',
      dataIndex: 'attribute',
      key: 'attribute',
      width: 105,
      onCell: mergeBossRows,
      render: attrTag,
    },
    {
      title: `阈值（${PLAYER_LABEL[playerCount]}）`,
      dataIndex: thresholdKey,
      key: thresholdKey,
      width: 150,
      render: (v: string) => <span style={numStyle}>{v}</span>,
    },
    {
      title: '触发效果',
      dataIndex: 'effect',
      key: 'effect',
      onCell: mergeBossRows,
    },
  ];

  const actionRows = useMemo(() => {
    const rows = DATA.actions.rows.map((row) =>
      Object.fromEntries(DATA.actions.columns.map((col, i) => [col, row[i]])),
    );
    const kw = keyword.trim();
    if (!kw) return rows;
    return rows.filter((row) => Object.values(row).some((cell) => String(cell).includes(kw)));
  }, [keyword]);

  return (
    <div className={styles.wrap} id="weakness-data">
      <p className={styles.intro}>{DATA.intro}</p>

      <h4 className={styles.sectionTitle}>
        夜王弱点阈值
        <span className={styles.sectionHint}>多个数值依次对应首次、第二次、第三次触发</span>
      </h4>
      <div className={styles.toolbar}>
        <Segmented
          value={playerCount}
          onChange={(value) => setPlayerCount(value as PlayerCount)}
          options={[
            { label: '单人模式', value: '1' },
            { label: '双人模式', value: '2' },
            { label: '三人模式', value: '3' },
          ]}
        />
      </div>
      <Table
        columns={bossColumns}
        dataSource={DATA.bosses}
        rowKey={(row) => `${row.boss}-${row.stage}`}
        size="small"
        bordered
        pagination={false}
        scroll={{ x: 930 }}
      />

      <h4 className={styles.sectionTitle}>机制细节</h4>
      <Collapse
        size="small"
        defaultActiveKey={['calculation']}
        items={[
          ...DATA.mechanics.map(({ key, title, videoPart, time, notes }) => ({
            key,
            label: title,
            children: (
              <>
                <ul className={styles.mechanicNotes}>
                  {notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
                <p className={styles.source}>
                  <a href={videoUrl(videoPart, time)} target="_blank" rel="noreferrer">
                    {`视频 P${videoPart} · ${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`}
                  </a>
                </p>
              </>
            ),
          })),
          {
            key: 'interrupts',
            label: '临时失衡条与招式打断',
            children: (
              <>
                <p className={styles.intro}>
                  临时失衡条只在特定招式中生效，独立计算削韧、属性加成和多人修正。以远征为基准，深夜 1 的弗格尔约需 1.13
                  倍削韧，深夜 5 的普通玛利斯和弗格尔约需 1.19 倍。
                </p>
                <Table
                  columns={INTERRUPT_COLUMNS}
                  dataSource={DATA.interrupts}
                  rowKey="id"
                  size="small"
                  bordered
                  pagination={false}
                  scroll={{ x: 820 }}
                />
                <p className={styles.source}>
                  <a href={videoUrl(1, 728)} target="_blank" rel="noreferrer">
                    视频 P1 · 12:08
                  </a>
                </p>
              </>
            ),
          },
        ]}
      />

      <h4 className={styles.sectionTitle}>玩家侧累积值</h4>
      <div className={styles.toolbar}>
        <Segmented
          value={tab}
          onChange={(value) => setTab(value as typeof tab)}
          options={[
            { label: '常见动作', value: 'actions' },
            { label: '专属战技', value: 'arts' },
            { label: '法术 · 祷告', value: 'spells' },
            { label: '道具 · 词条', value: 'items' },
          ]}
        />
        <div className={styles.toolbarRight}>
          {tab === 'actions' ? null : (
            <Select
              mode="multiple"
              allowClear
              showSearch={false}
              placeholder="按伤害类型筛选"
              options={DAMAGE_FILTER_OPTIONS}
              value={damageTypes}
              onChange={setDamageTypes}
              maxTagCount="responsive"
              listHeight={360}
              className="damage-type-select"
              style={{ minWidth: 220, maxWidth: 300 }}
            />
          )}
          <Input
            allowClear
            placeholder="搜索名称 / 属性 / 数值"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{ width: 220 }}
          />
        </div>
      </div>

      <p className={styles.intro}>{DATA.playerNotes[tab]}</p>
      {tab === 'actions' ? (
        <Table
          dataSource={actionRows}
          rowKey="武器类型"
          size="small"
          bordered
          pagination={false}
          scroll={{ x: 720 }}
          columns={DATA.actions.columns.map((col) => ({
            title: col,
            dataIndex: col,
            key: col,
            render: (v: string) => <span style={numStyle}>{v}</span>,
          }))}
        />
      ) : (
        <BuildupTable
          rows={tab === 'arts' ? DATA.arts : tab === 'spells' ? DATA.spells : DATA.items}
          category={tab}
          keyword={keyword}
          damageTypes={damageTypes}
        />
      )}

      <div className={styles.source}>
        数据来自 {DATA.meta.author} 的《{DATA.meta.source}》，原文{' '}
        <a href={DATA.meta.sourceUrl} target="_blank" rel="noreferrer">
          bilibili 专栏
        </a>{' '}
        · 机制演示{' '}
        <a href={videoUrl(1)} target="_blank" rel="noreferrer">
          主视频
        </a>
        {' · '}
        <a href={videoUrl(2)} target="_blank" rel="noreferrer">
          永夜利普拉补充
        </a>
        。{DATA.meta.note}
      </div>
    </div>
  );
};

export default WeaknessSection;
