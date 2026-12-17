import { Grid, Table } from 'antd';
import type { TableColumnsType, TableColumnType } from 'antd';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import { SpellName, WeaponArtName } from '@/components/common/SkillName';
import WeaponName from '@/components/common/WeaponName';
import sinnerList from '@/data/zh-CN/sinner-presets.json';
import styles from './sinnerSection.module.css';

type SinnerPreset = (typeof sinnerList)[keyof typeof sinnerList][number];
type SinnerEquipment = SinnerPreset['左手'][number];

type SinnerRow = SinnerPreset & {
  key: string;
  characterName: string;
  buildIndex: number;
  rowSpan: number;
  shadedGroup: boolean;
};

const sinnerRows: SinnerRow[] = Object.entries(sinnerList).flatMap(([characterName, builds], groupIndex) =>
  builds.map((build, index) => ({
    ...build,
    key: `${characterName}-${index + 1}`,
    characterName,
    buildIndex: index + 1,
    rowSpan: index === 0 ? builds.length : 0,
    shadedGroup: groupIndex % 2 === 1,
  })),
);

const EquipmentList = ({ items }: { items: SinnerEquipment[] }) => {
  if (items.length === 0) return <span className={styles.empty}>无</span>;

  return (
    <ul className={styles.equipmentList}>
      {items.map(({ 名称, 招式类型, 招式 }) => (
        <li key={名称} className={styles.equipmentItem}>
          <strong className={styles.equipmentName}>
            <WeaponName name={名称} />
          </strong>
          {招式[0] === '无战技' ? (
            <span className={styles.empty}>
              <WeaponArtName name="无战技" />
            </span>
          ) : (
            <div className={styles.moves}>
              <span className={styles.moveKind}>{招式类型}</span>
              <ul className={styles.moveNames}>
                {招式.map((move) => (
                  <li key={move}>
                    {招式类型 === '战技' ? <WeaponArtName name={move} weapon={名称} /> : <SpellName name={move} />}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};

const characterColumn: TableColumnType<SinnerRow> = {
  title: '罪人',
  dataIndex: 'characterName',
  width: 84,
  align: 'center',
  rowScope: 'row',
  className: styles.characterCell,
  onCell: (record) => ({ rowSpan: record.rowSpan }),
  render: (name: string) => <CharacterAvatar name={name} size={28} stacked />,
};

const desktopColumns: TableColumnsType<SinnerRow> = [
  characterColumn,
  {
    title: '配置',
    dataIndex: 'buildIndex',
    width: 72,
    align: 'center',
    render: (index: number) => `配置 ${index}`,
  },
  {
    title: '装备',
    key: 'equipment',
    children: [
      { title: '左手', dataIndex: '左手', render: (items: SinnerEquipment[]) => <EquipmentList items={items} /> },
      { title: '右手', dataIndex: '右手', render: (items: SinnerEquipment[]) => <EquipmentList items={items} /> },
    ],
  },
  {
    title: '消耗品',
    dataIndex: '消耗品',
    width: 160,
    render: (value: string) => (value === '无' ? <span className={styles.empty}>无</span> : value),
  },
];

const compactColumns: TableColumnsType<SinnerRow> = [
  characterColumn,
  {
    title: '配置与装备',
    key: 'mobileLoadout',
    render: (_, record) => (
      <div className={styles.mobileLoadout}>
        <strong>配置 {record.buildIndex}</strong>
        <dl className={styles.mobileHands}>
          <div>
            <dt>左手</dt>
            <dd>
              <EquipmentList items={record.左手} />
            </dd>
          </div>
          <div>
            <dt>右手</dt>
            <dd>
              <EquipmentList items={record.右手} />
            </dd>
          </div>
        </dl>
        {record.消耗品 !== '无' && (
          <div className={styles.mobileConsumable}>
            <span>消耗品</span> {record.消耗品}
          </div>
        )}
      </div>
    ),
  },
];

const sinnerFooter = () => (
  <div className="footer-text">
    <div>罪人均为满级，自带仇恨 −6。双人时生命值 ×1.1，三人时 ×1.2。</div>
    <div>罪人金身第一层提高 20% 攻击，之后每层再提高 2%。</div>
  </div>
);

const SinnerSection = () => {
  const { md } = Grid.useBreakpoint();

  return (
    <div id="sinner-details" className={md ? undefined : styles.compact}>
      <Table
        className={styles.table}
        columns={md ? desktopColumns : compactColumns}
        dataSource={sinnerRows}
        rowClassName={({ rowSpan, shadedGroup }, index) =>
          [index > 0 && rowSpan > 0 && styles.groupStart, shadedGroup && styles.shadedGroup].filter(Boolean).join(' ')
        }
        tableLayout="fixed"
        pagination={false}
        size="small"
        bordered
        footer={sinnerFooter}
      />
    </div>
  );
};

export default SinnerSection;
