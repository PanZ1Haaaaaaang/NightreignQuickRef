import { Table, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { RightOutlined } from '@ant-design/icons';
import ScalingCurveButton from '@/components/common/ScalingCurveButton';
import { weaponImageColumn } from '@/components/common/weaponImageColumn';
import scalingJson from '@/data/zh-CN/weapon-scaling.json';
import { AFFINITY_LABELS } from '@/features/weapons/weaponAffinities';
import type { WeaponScalingData, WeaponScalingRow } from '@/types';
import styles from './weaponScalingView.module.css';

const DATA = scalingJson as unknown as WeaponScalingData;
const NORMAL_WEAPONS = DATA.weapons.filter((weapon) => !weapon.name.startsWith('特殊：'));
const SPECIAL_WEAPONS = DATA.weapons
  .filter((weapon) => weapon.name.startsWith('特殊：'))
  .map((weapon) => ({
    ...weapon,
    name: weapon.name.replace(/^特殊：/, ''),
  }));

const renderScalingGroups = (affinities: Record<string, number[]>) => {
  const groups = new Map<string, string[]>();
  for (const [key, values] of Object.entries(affinities)) {
    const label = AFFINITY_LABELS[key] ?? key;
    const value = values.join('/');
    groups.set(value, [...(groups.get(value) ?? []), label]);
  }
  return [...groups.entries()].map(([value, labels]) => (
    <div key={value}>
      {labels.join('、')}：{value}
    </div>
  ));
};

const specialColumns: TableColumnsType<WeaponScalingRow> = [
  { ...weaponImageColumn, dataIndex: 'name' },
  {
    title: '武器',
    dataIndex: 'name',
    key: 'name',
    width: '16%',
    render: (name: string, record) => (
      <span className={styles.nameCell}>
        {record.familyId ? (
          <a href={`?page=weapon-panel&section=weapon-catalog&weapon=${record.familyId}`}>
            {name}
            <RightOutlined aria-hidden />
          </a>
        ) : (
          name
        )}
        {record.pending && <Tag color="warning">待确认</Tag>}
      </span>
    ),
  },
  { title: '类别', dataIndex: 'category', key: 'category', width: 80, align: 'center' },
  { title: '基础削韧', dataIndex: 'poise', key: 'poise', width: 90, align: 'center' },
  {
    title: '补正分布（力/敏/智/信/感）',
    key: 'scaling',
    render: (_, record) => {
      if (record.specialAffinities) {
        return (
          <div className={styles.affinityLines}>
            {renderScalingGroups(record.specialAffinities)}
            {record.parameterOnlyAffinities && (
              <details className={styles.parameterOnly}>
                <summary>未确认获取途径（{Object.keys(record.parameterOnlyAffinities).length}）</summary>
                {renderScalingGroups(record.parameterOnlyAffinities)}
              </details>
            )}
          </div>
        );
      }
      const parts = [
        record.physical ? `物理 ${record.physical}` : '',
        record.elemental ? `元素 ${record.elemental}` : '',
        record.status ? `异常 ${record.status}` : '',
      ].filter(Boolean);
      return parts.join(' · ') || '—';
    },
  },
  { title: '备注', dataIndex: 'note', key: 'note', width: '30%', render: (v?: string) => v ?? '' },
];

const weaponColumns: TableColumnsType<WeaponScalingRow> = [
  { title: '武器', dataIndex: 'name', key: 'name', width: '17%' },
  { title: '基础削韧', dataIndex: 'poise', key: 'poise', width: 90, align: 'center' },
  {
    title: (
      <div>
        <div>力/敏</div>
        <div className={styles.colSub}>无质变 / 火焰 / 雷电质变</div>
      </div>
    ),
    dataIndex: 'physical',
    key: 'physical',
    align: 'center',
    render: (v?: string) => v ?? '—',
  },
  {
    title: (
      <div>
        <div>力/敏/智或信</div>
        <div className={styles.colSub}>力/敏/智：魔力 / 寒冷质变</div>
        <div className={styles.colSub}>力/敏/信：神圣质变</div>
      </div>
    ),
    dataIndex: 'elemental',
    key: 'elemental',
    align: 'center',
    render: (v?: string) => v ?? '—',
  },
  {
    title: (
      <div>
        <div>力/敏/感</div>
        <div className={styles.colSub}>血 / 毒质变</div>
      </div>
    ),
    dataIndex: 'status',
    key: 'status',
    align: 'center',
    render: (v?: string) => v ?? '—',
  },
];

export default function WeaponScalingView() {
  return (
    <div className={styles.wrap} id="weapon-scaling">
      <div className={styles.formulaCard}>
        <ScalingCurveButton className={styles.curveButton} />
        <p className={styles.formulaTitle}>武器补正与成长曲线</p>
        <p className={styles.formulaText}>
          每项攻击力先按品质强化，再按该分项启用的能力补正计算加成。每项能力的加成等于强化后基值 × 补正权重 ×
          成长曲线系数。
        </p>
        <p className={styles.formulaText}>
          物理通常使用 0 号曲线，元素通常使用 4 号曲线，触媒使用 16 号曲线。部分武器的元素攻击也用 0
          号曲线，具体分项可在武器面板查看。
        </p>
        <a href="?page=weapon-panel">打开武器面板，对比渡夜者的攻击力与战技分段</a>
      </div>

      <div className={styles.affinityBox}>
        <p className={styles.affinityTitle}>出击携带属性、异常</p>
        <ul className={styles.affinityList}>
          {DATA.startingWeaponNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>

      <div className={styles.affinityBox}>
        <p className={styles.affinityTitle}>质变</p>
        <ul className={styles.affinityList}>
          {DATA.affinityNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
      <h4 className={styles.heading}>武器补正与基础削韧</h4>
      <p className={styles.hint}>下表列出各类别的常见补正。具体武器可选的质变和实际补正以武器图鉴为准。</p>
      <Table
        columns={weaponColumns}
        dataSource={NORMAL_WEAPONS.map((row) => ({ ...row, key: row.name }))}
        rowKey="key"
        size="small"
        bordered
        pagination={false}
        scroll={{ x: 900 }}
      />

      <h4 className={styles.heading}>特殊武器（{SPECIAL_WEAPONS.length}）</h4>
      <p className={styles.hint}>
        点击武器名称可查看图鉴。无质变保留武器自带的属性和异常。补正数据来自
        Smithbox，折叠项仅有参数记录，暂不列入图鉴。
      </p>
      <Table
        columns={specialColumns}
        dataSource={SPECIAL_WEAPONS}
        rowKey="name"
        size="small"
        bordered
        pagination={false}
        scroll={{ x: 900 + weaponImageColumn.width }}
      />

      <div className={styles.source}>
        资料来自{DATA.meta.author}整理的《{DATA.meta.title}》。{DATA.meta.note}
      </div>
    </div>
  );
}
