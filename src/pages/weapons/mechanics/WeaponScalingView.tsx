import { useEffect, useState } from 'react';
import { Button, Drawer, Table, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { LineChartOutlined, RightOutlined } from '@ant-design/icons';
import scalingJson from '@/data/zh-CN/weapon-scaling.json';
import { AFFINITY_LABELS } from '@/features/weapons/weaponAffinities';
import { getCurrentTheme } from '@/utils/themeUtils';
import type { WeaponScalingData, WeaponScalingRow } from '@/types';
import ScalingCurveChart from './ScalingCurveChart';
import styles from './weaponScalingView.module.css';

const DATA = scalingJson as unknown as WeaponScalingData;
const SCALING_CURVES = [DATA.curves.physical, DATA.curves.elemental];
const NORMAL_WEAPONS = DATA.weapons.filter((weapon) => !weapon.name.startsWith('特殊：'));
const SPECIAL_WEAPONS = DATA.weapons.filter((weapon) => weapon.name.startsWith('特殊：'));

const specialScalingGroups = (affinities: Record<string, number[]>) => {
  const groups = new Map<string, string[]>();
  for (const [key, values] of Object.entries(affinities)) {
    const label = AFFINITY_LABELS[key] ?? key;
    const value = values.join('/');
    groups.set(value, [...(groups.get(value) ?? []), label]);
  }
  return [...groups.entries()].map(([value, labels]) => ({ value, labels }));
};

const specialColumns: TableColumnsType<WeaponScalingRow> = [
  {
    title: '武器',
    dataIndex: 'name',
    key: 'name',
    width: '16%',
    render: (name: string, record) => {
      const label = name.replace(/^特殊：/, '');
      return (
        <span className={styles.nameCell}>
          {record.familyId ? (
            <a href={`?page=weapon-panel&section=weapon-catalog&weapon=${record.familyId}`}>
              {label}
              <RightOutlined aria-hidden />
            </a>
          ) : (
            label
          )}
          {record.pending && <Tag color="warning">待确认</Tag>}
        </span>
      );
    },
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
            {specialScalingGroups(record.specialAffinities).map((group) => (
              <div key={group.value}>
                {group.labels.join('、')}：{group.value}
              </div>
            ))}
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
  const [curveOpen, setCurveOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(getCurrentTheme());

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(getCurrentTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['tomato-theme'] });
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.wrap} id="weapon-scaling">
      <div className={styles.formulaCard}>
        <Button
          className={styles.curveButton}
          size="small"
          icon={<LineChartOutlined />}
          onClick={() => setCurveOpen(true)}
        >
          补正曲线
        </Button>
        <p className={styles.formulaTitle}>武器补正与成长曲线</p>
        <p className={styles.formulaText}>
          每项攻击力先按品质强化，再按该分项启用的能力补正计算加成。每项能力的加成等于强化后基值 × 补正权重 ×
          成长曲线系数。
        </p>
        <p className={styles.formulaText}>
          物理通常使用 0 号曲线，元素通常使用 4 号曲线。质变会改变分项基值、补正和曲线，具体数值可在武器面板展开查看。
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
      <p className={styles.hint}>
        补正分布按「力/敏（无质变、火焰、雷电）」「力/敏/智（魔力、寒冷）或
        力/敏/信（神圣）」「力/敏/感（血、毒）」排列。特殊武器单独列出。
      </p>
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
        点击武器名称，可在图鉴中切换质变并查看面板。表中补正参数来自 Smithbox，图鉴仅开放有获取记录的质变。
      </p>
      <Table
        columns={specialColumns}
        dataSource={SPECIAL_WEAPONS.map((row) => ({ ...row, key: row.name }))}
        rowKey="key"
        size="small"
        bordered
        pagination={false}
        scroll={{ x: 900 }}
      />

      <Drawer title="补正曲线" size={760} zIndex={1100} open={curveOpen} onClose={() => setCurveOpen(false)}>
        <p className={styles.hint}>横轴为能力点，纵轴为成长值（%）。成长曲线系数等于成长值除以 100。</p>
        <ScalingCurveChart curves={SCALING_CURVES} height={340} theme={theme} />
        <p className={styles.hint}>
          0 号曲线在 0、24、49、74、99 点时分别达到 0%、96%、168%、216%、240%。4 号曲线从 0% 线性增长至 300%。
        </p>
      </Drawer>

      <div className={styles.source}>
        资料来自{DATA.meta.author}整理的《{DATA.meta.title}》。{DATA.meta.note}
      </div>
    </div>
  );
}
