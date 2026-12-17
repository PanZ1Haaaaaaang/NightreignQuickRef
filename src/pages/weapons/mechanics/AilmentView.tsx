import React, { useState } from 'react';
import { Button, Drawer, Spin, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { TableOutlined } from '@ant-design/icons';
import ailmentJson from '@/data/zh-CN/ailments.json';
import type { AilmentData, AilmentEffect, AilmentWeaponRow } from '@/types';
import styles from './ailmentView.module.css';
import { statusTypeIn } from '@/assets/icons/status';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import CharacterStatLabel from '@/components/common/CharacterStatLabel';
import StatusIcon from '@/components/common/StatusIcon';
import WeaponName from '@/components/common/WeaponName';
import { WeaponArtName } from '@/components/common/SkillName';
import { useNightfarerLevel15 } from '@/features/nightfarers/useNightfarerLevel15';
import ScalingCurveButton from '@/components/common/ScalingCurveButton';
import { curvePercent, weaponCurves } from '@/features/weapons/weaponCurves';

const DATA = ailmentJson as unknown as AilmentData;

const renderStatusLabel = (text: string) => {
  const status = statusTypeIn(text);
  return status ? (
    <span className={styles.iconLabel}>
      <StatusIcon status={status} size={20} className={styles.cellIcon} />
      <span>{text}</span>
    </span>
  ) : (
    text
  );
};

interface CharacterBonus {
  key: string;
  name: string;
  sense: number;
  bonus: number;
  multiplier: number;
}

const getCharacterBonus = (name: string, sense: number): CharacterBonus => {
  const bonus = curvePercent(weaponCurves[6], sense);
  return { key: name, name, sense, bonus, multiplier: 1 + bonus / 100 };
};

const bonusColumns: TableColumnsType<CharacterBonus> = [
  {
    title: '角色',
    dataIndex: 'name',
    key: 'name',
    render: (name: string) => <CharacterAvatar name={name} />,
  },
  {
    title: <CharacterStatLabel stat="感应" />,
    dataIndex: 'sense',
    key: 'sense',
    align: 'center',
  },
  {
    title: '6 号加成',
    dataIndex: 'bonus',
    key: 'bonus',
    align: 'center',
    render: (v: number) => `${v.toFixed(2)}%`,
  },
  {
    title: '倍率',
    dataIndex: 'multiplier',
    key: 'multiplier',
    align: 'center',
    render: (v: number) => `×${v.toFixed(4)}`,
  },
];

const SensingBonusTable = () => {
  const snapshots = useNightfarerLevel15();
  if (!snapshots) {
    return (
      <div className={styles.drawerLoading} role="status">
        <Spin size="small" aria-hidden />
        <span>正在加载角色等级数据…</span>
      </div>
    );
  }

  const characterBonuses = [...snapshots]
    .map(([name, { stats }]) => getCharacterBonus(name, stats.感应))
    .sort((a, b) => b.sense - a.sense);

  return (
    <Table
      className={styles.bonusTable}
      columns={bonusColumns}
      dataSource={characterBonuses}
      locale={{ emptyText: '暂无角色等级数据' }}
      scroll={{ x: 332 }}
      rowKey="key"
      size="small"
      bordered
      pagination={false}
    />
  );
};

const effectColumns: TableColumnsType<AilmentEffect> = [
  {
    title: '异常',
    dataIndex: 'name',
    key: 'name',
    width: 160,
    align: 'center',
    render: renderStatusLabel,
  },
  { title: '效果', dataIndex: 'desc', key: 'desc' },
];

const weaponColumns: TableColumnsType<AilmentWeaponRow> = [
  { title: '武器类型', dataIndex: 'type', key: 'type', width: '26%' },
  { title: '档位 1 · 自带属性', dataIndex: 'tier1', key: 'tier1' },
  { title: '档位 2 · 血 / 毒 / 寒冷质变', dataIndex: 'tier2', key: 'tier2' },
  { title: '档位 3 · 自带属性 + 对应质变', dataIndex: 'tier3', key: 'tier3' },
];

const listColumns: TableColumnsType<{ name: string; value: string }> = [
  { title: '武器', dataIndex: 'name', key: 'name', width: '40%', render: (name: string) => <WeaponName name={name} /> },
  {
    title: '异常值（基础）',
    dataIndex: 'value',
    key: 'value',
    render: renderStatusLabel,
  },
];

const skillColumns: TableColumnsType<{ name: string; value: string }> = [
  {
    title: '战技',
    dataIndex: 'name',
    key: 'name',
    width: '28%',
    render: (name: string) => <WeaponArtName name={name} />,
  },
  {
    title: '异常值',
    dataIndex: 'value',
    key: 'value',
    render: renderStatusLabel,
  },
];

const AilmentView: React.FC = () => {
  const [sensingOpen, setSensingOpen] = useState(false);

  return (
    <div className={styles.wrap} id="ailment-values">
      <h4 className={styles.heading}>异常状态效果</h4>
      <Table
        columns={effectColumns}
        dataSource={DATA.effects.map((row) => ({ ...row, key: row.name }))}
        rowKey="key"
        size="small"
        bordered
        pagination={false}
      />

      <div className={styles.sectionHeader}>
        <h4 className={styles.heading}>{DATA.sensing.title}</h4>
        <div className={styles.sectionActions}>
          <ScalingCurveButton defaultGroup="status" />
          <Button size="small" icon={<TableOutlined />} onClick={() => setSensingOpen(true)}>
            感应加成对照
          </Button>
        </div>
      </div>
      <div className={styles.sensingBox}>
        <p className={styles.paragraph}>{DATA.sensing.desc}</p>
        <p className={styles.paragraph}>
          <strong>公式：</strong>
          {DATA.sensing.formula}
        </p>
      </div>
      <Drawer
        title="感应加成对照（15 级）"
        size="min(560px, 100vw)"
        styles={{ body: { padding: 16 } }}
        zIndex={1100}
        open={sensingOpen}
        onClose={() => setSensingOpen(false)}
        destroyOnHidden
      >
        <p className={styles.paragraph}>
          <strong>公式：</strong>
          {DATA.sensing.formula}
        </p>
        <p className={styles.paragraph}>
          <strong>蛇弓专用异常补正公式：</strong>
          {DATA.sensing.serpentFormula}
        </p>
        <SensingBonusTable />
        <p className={styles.drawerNote}>{DATA.sensing.note}</p>
      </Drawer>

      <h4 className={styles.heading}>毒 / 血 / 冰数值（以出血为例）</h4>
      <p className={styles.hint}>每个单元格的四个数值依次对应 白 / 蓝 / 紫 / 橙 武器。</p>
      <Table
        columns={weaponColumns}
        dataSource={DATA.weaponRows.map((row) => ({ ...row, key: row.type }))}
        rowKey="key"
        size="small"
        bordered
        pagination={false}
      />

      <h4 className={styles.heading}>例外</h4>
      <ul className={styles.list}>
        {DATA.exceptions.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>

      <div className={styles.twoCol}>
        <section>
          <h4 className={styles.heading}>其他异常</h4>
          <Table
            columns={listColumns}
            dataSource={DATA.otherRows.map((row) => ({ ...row, key: row.name }))}
            rowKey="key"
            size="small"
            bordered
            pagination={false}
          />
        </section>
        <section>
          <h4 className={styles.heading}>常用异常战技</h4>
          <Table
            columns={skillColumns}
            dataSource={DATA.skillRows.map((row) => ({ ...row, key: row.name }))}
            rowKey="key"
            size="small"
            bordered
            pagination={false}
          />
        </section>
      </div>

      <div className={styles.source}>
        资料整理：{DATA.meta.author}《{DATA.meta.title}》；{DATA.meta.note}
      </div>
    </div>
  );
};

export default AilmentView;
