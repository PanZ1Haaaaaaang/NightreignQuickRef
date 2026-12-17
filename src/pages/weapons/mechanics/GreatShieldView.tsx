import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { weaponImageOf } from '@/assets/icons/weapons';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import Panel from '@/components/common/Panel';
import { SpellName, WeaponArtName } from '@/components/common/SkillName';
import TalismanName from '@/components/common/TalismanName';
import { GUARD_BOOST_REFERENCE } from '@/config/dataSourceConfig';
import shieldData from '@/data/zh-CN/greatshields.json';
import mechanicJson from '@/data/zh-CN/guard-boost-mechanics.json';
import type { DamageType, GuardMechanicData } from '@/types';
import styles from './greatShieldView.module.css';

// 守护者（渡夜者）的被动是「开启强防御」，所以这面盾对玩守护者的玩家最常用，单独做轻标注
const GUARDIAN_SHIELD = '守护者的大盾';

// 防御强度机制（数据见 src/data/zh-CN/guard-boost-mechanics.json）
const MECHANIC = mechanicJson as GuardMechanicData;

const renderGuardSource = (name: string) => {
  if (name === '铁壁盾防') return <WeaponArtName name={name} />;
  if (name === '魔力盾牌' || name === '不变盾牌') return <SpellName name={name} />;
  return <TalismanName name={name} />;
};

interface ShieldRow {
  name: string;
  iconId: number;
  guard: number;
  magic: number;
  fire: number;
  lightning: number;
  holy: number;
}

type NumberKey = Exclude<keyof ShieldRow, 'name' | 'iconId'>;

const NUMBER_KEYS: NumberKey[] = ['guard', 'magic', 'fire', 'lightning', 'holy'];

/**
 * 盾牌缩略图：进入视口（提前 200px）才真正设置 src，
 * 29 面盾一屏渲染时不会一次性把全部图片拉下来；占位块保持行高不跳动。
 */
const ShieldThumb: React.FC<Pick<ShieldRow, 'name' | 'iconId'>> = ({ name, iconId }) => {
  const src = weaponImageOf(iconId);
  const holderRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder || !src) return;

    // 老浏览器 / 无 IntersectionObserver 时直接加载
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(holder);

    return () => observer.disconnect();
  }, [src]);

  if (!src) return null;

  return (
    <div ref={holderRef} className={styles.shieldThumb}>
      {visible && (
        <img
          src={src}
          alt={name}
          width={40}
          height={40}
          loading="lazy"
          decoding="async"
          className={styles.shieldImage}
        />
      )}
    </div>
  );
};

interface NumberColumn {
  key: NumberKey;
  title: string;
  damageType?: DamageType;
  defaultSortOrder?: 'ascend' | 'descend';
}

// 五个数值列都可排序，默认按防御强度降序
const NUMBER_COLUMNS: NumberColumn[] = [
  { key: 'guard', title: '防御强度' },
  { key: 'magic', title: '魔力抗性', damageType: 'magic' },
  { key: 'fire', title: '火焰抗性', damageType: 'fire' },
  { key: 'lightning', title: '雷电抗性', damageType: 'lightning' },
  { key: 'holy', title: '神圣抗性', damageType: 'holy' },
];

const GreatShieldView: React.FC = () => {
  const dataSource = useMemo(() => shieldData as ShieldRow[], []);

  // 每列的极值：最高亮绿、最低标红（这几列都是数值越高越好）
  const bounds = useMemo(() => {
    const result = {} as Record<NumberKey, { min: number; max: number }>;
    NUMBER_KEYS.forEach((key) => {
      const values = dataSource.map((row) => row[key]);
      result[key] = { min: Math.min(...values), max: Math.max(...values) };
    });
    return result;
  }, [dataSource]);

  const columns: TableColumnsType<ShieldRow> = [
    {
      title: '图片',
      key: 'image',
      width: 72,
      align: 'center',
      render: (_: unknown, record: ShieldRow) => <ShieldThumb name={record.name} iconId={record.iconId} />,
    },
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 160,
      align: 'left',
      render: (name: string) =>
        name === GUARDIAN_SHIELD ? <CharacterAvatar name="守护者" label={name} size={18} /> : name,
    },
    ...NUMBER_COLUMNS.map((column) => ({
      title: column.damageType ? (
        <span className={styles.columnHeader}>
          <DamageTypeIcon type={column.damageType} />
          <span>{column.title}</span>
        </span>
      ) : (
        column.title
      ),
      dataIndex: column.key,
      key: column.key,
      width: 96,
      align: 'center' as const,
      defaultSortOrder: column.defaultSortOrder,
      // 数值列第一下点击先看高的
      sortDirections: ['descend', 'ascend'] as Array<'descend' | 'ascend'>,
      sorter: (a: ShieldRow, b: ShieldRow) => a[column.key] - b[column.key],
      render: (value: number) => {
        const { min, max } = bounds[column.key];
        const extremeClass = value === max ? styles.valueMax : value === min ? styles.valueMin : '';
        return <span className={`${styles.value} ${extremeClass}`}>{value}</span>;
      },
    })),
  ];

  return (
    <div className={styles.pageBody}>
      <div className={styles.layout}>
        <Panel className={styles.panel} id="shield-values">
          <h3 className={styles.cardTitle}>
            <span aria-hidden="true">📊</span>
            数值
          </h3>
          <Table<ShieldRow>
            columns={columns}
            dataSource={dataSource}
            rowKey="name"
            size="small"
            bordered
            pagination={false}
            scroll={{ x: 640 }}
            rowClassName={(record) => (record.name === GUARDIAN_SHIELD ? styles.guardianRow : '')}
          />
          <div className={styles.note}>数据来源：b站-模组工艺。</div>
        </Panel>

        <Panel className={styles.panel} id="shield-mechanics">
          <h3 className={styles.cardTitle}>
            <span aria-hidden="true">🛡️</span>
            防御强度机制
          </h3>
          <p className={styles.mechIntro}>{MECHANIC.intro}</p>
          <ul className={styles.mechTypes}>
            {MECHANIC.types.map((item) => (
              <li key={item.key}>
                <b>{item.key}</b>
                {item.desc}
              </li>
            ))}
          </ul>

          <h4 className={styles.mechSubtitle}>格挡耗精怎么算</h4>
          <p className={styles.mechFormula}>{MECHANIC.calculation.formula}</p>
          <p className={styles.mechIntro}>{MECHANIC.calculation.example}</p>
          <table className={styles.mechTable}>
            <thead>
              <tr>
                <th scope="col">生效配置</th>
                <th scope="col">每次格挡耗精</th>
              </tr>
            </thead>
            <tbody>
              {MECHANIC.calculation.examples.map(({ setup, result }) => (
                <tr key={setup}>
                  <th scope="row" className={styles.mechSetup}>
                    {setup}
                  </th>
                  <td>{result}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4 className={styles.mechSubtitle}>防御强度与耗精的来源</h4>
          <table className={styles.mechTable}>
            <thead>
              <tr>
                <th>来源</th>
                <th>类型</th>
                <th>效果</th>
              </tr>
            </thead>
            <tbody>
              {MECHANIC.entries.map((entry) => (
                <tr key={entry.name} className={entry.source === '解包' ? undefined : styles.mechUnverified}>
                  <td className={styles.mechName}>
                    {renderGuardSource(entry.name)}
                    {entry.source === '解包' ? null : <span className={styles.sourceTag}>{entry.source}</span>}
                  </td>
                  <td className={styles.mechType}>{entry.type}</td>
                  <td>{entry.effect}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4 className={styles.mechSubtitle}>强化系数（防御强度 × 系数）</h4>
          <table className={styles.upgradeTable}>
            <thead>
              <tr>
                {MECHANIC.upgrade.columns.map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MECHANIC.upgrade.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, index) => (
                    <td key={index} className={index === 0 ? styles.upgradeName : undefined}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className={styles.note}>{MECHANIC.upgrade.note}</div>
          <h4 className={styles.mechSubtitle}>格挡规则与例外</h4>
          <ul className={styles.mechNotes}>
            {MECHANIC.notes.map(({ title, desc }) => (
              <li key={title}>
                <b>{renderGuardSource(title)}</b> {desc}
              </li>
            ))}
          </ul>
          <div className={styles.note}>
            <div>
              {MECHANIC.meta.source} · 核验于{' '}
              <time dateTime={MECHANIC.meta.verifiedAt}>{MECHANIC.meta.verifiedAt}</time>
            </div>
            <a href={GUARD_BOOST_REFERENCE.url} target="_blank" rel="noopener noreferrer">
              {GUARD_BOOST_REFERENCE.title}
            </a>
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default GreatShieldView;
