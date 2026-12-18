import React, { lazy, Suspense, useMemo, useState } from 'react';
import type { PageTabProps } from '@/config/navigationConfig';
import { NIGHTREIGN_VERSION } from '@/config/versionConfig';
import { WEAPON_REFERENCE_PANEL_RATE } from '@/features/weapons/weaponPanel';
import { Button, Checkbox, Input, Select, Spin, Table, Tabs, Tag, Tooltip } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import PagedTable from '@/components/common/PagedTable';
import type { PageLocalColumns } from '@/components/common/PagedTable';
import sorceries from '@/data/zh-CN/sorceries.json';
import incantations from '@/data/zh-CN/incantations.json';
import weaponArts from '@/data/zh-CN/weapon-arts.json';
import uniqueWeaponArts from '@/data/zh-CN/unique-weapon-arts.json';
import supportSpells from '@/data/zh-CN/support-spells.json';
import weaponArtCategoryHints from '@/data/zh-CN/weapon-art-category-hints.json';
import { HintOption } from '@/components/HintOption';
import { DAMAGE_LABELS, damageTypeOf } from '@/assets/icons/damage';
import { spellIdOf, weaponArtIdOf } from '@/assets/icons/skillIcons';
import BlessingText from '@/components/common/BlessingText';
import DamageTypeIcon from '@/components/common/DamageTypeIcon';
import SkillLabel from '@/components/common/SkillLabel';
import { weaponImageColumn } from '@/components/common/weaponImageColumn';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import type { DamageType } from '@/types';
import styles from './weaponSkillMagicView.module.css';

const WeaponBlessingView = lazy(() => import('./WeaponBlessingView'));

type Row = Record<string, string>;

const sorceryRows = sorceries as unknown as Row[];
const incantationRows = incantations as unknown as Row[];
const weaponArtRows = weaponArts as unknown as Row[];
const uniqueWeaponArtRows = uniqueWeaponArts as unknown as Row[];
const supportMagicRows = supportSpells['辅助魔法'] as unknown as Row[];
const supportIncantationRows = supportSpells['辅助祷告'] as unknown as Row[];
const categoryHints = weaponArtCategoryHints as Record<string, string>;

const sourceNote = (title: string) =>
  `原表《黑夜君临 v1.01 ${title}》由虚空蛋黄酱整理。数值修订依据 Smithbox 导出的 Reg. ${NIGHTREIGN_VERSION.regulationVersion} 参数。`;

const skillFormula =
  'A 类取武器对应属性的面板乘动作倍率。B 类用独立基值，按武器强化等级和该段的能力补正计算。A&B 类在同一命中内合并两部分。\n表内附魔的攻击参数与参考面板增量分开标注。各段的补正、触发条件及具体攻击力可在「武器面板」查阅。';

const weaponArtNotes = [
  sourceNote('战技倍率、基础攻击力表'),
  '部分战技的模组、威力、性能与武器分类有关。武器分类及基础削韧值如下：\n轻：短剑3、长剑5、刺剑4、重刺剑5.5、曲剑5、反手剑5、刀5、槌6、连枷6、斧5、拳头5、钩爪4、鞭子4\n重：大剑5.5、大刀5.5、大曲剑5.5、大斧5.5、大槌6.5\n特大：特大剑6、特大武器7\n长柄：双头剑5、矛5、大矛5.5、戟5、镰刀5\n盾牌类：小盾5，中盾5.5，大盾6',
  skillFormula,
  '在「武器面板 → 战技与攻击力试算」可逐段查看适用词条。例如冻霜踏地的冰晶爆裂只匹配近战，箭雨的落箭匹配战技和射击。',
];

const uniqueWeaponArtNotes = [
  sourceNote('专用战技倍率、基础攻击力表'),
  skillFormula,
  '在「武器面板 → 战技与攻击力试算」可逐段查看适用词条。例如月光剑的普通重击剑气只匹配近战，蓄力剑气还能匹配战技和战技蓄力。',
  '补正列列出武器的能力权重。部分弹体使用独立补正或无能力补正，请以对应命中段为准。',
];

const spellNotes = (school: '魔法' | '祷告') => [
  sourceNote(`${school}基础攻击力表`),
  `单次参考攻击力 = 基础威力 × ${WEAPON_REFERENCE_PANEL_RATE} × ${school}加成 ÷ 100。「武器面板」使用触媒显示的整数加成试算。固定扣血另计。`,
  '「+」连接伤害分项或不同命中段，「/」表示不同判定，「×」表示重复次数。表内合计按所列段数全部命中计算，实际命中次数受距离和目标体型影响。削韧按各段的基础值列出，未计目标修正。',
];
const sorceryNotes = spellNotes('魔法');
const incantationNotes = spellNotes('祷告');

const supportNotes = [
  '辅助类法术效果沿用虚空蛋黄酱整理的《黑夜君临 v1.01 辅助类法术》，专注值消耗按当前参数核对。',
  '原表的治疗与附魔估算公式为基础值 ×（1 + 智力或信仰 × 1.5 ÷ 99）。固定效果按各自说明查看。',
];

const NOT_IMPLEMENTED = '未实装';

const damageTypeOption = (type: DamageType) => ({
  value: DAMAGE_LABELS[type],
  label: (
    <span className="damage-type-option">
      <DamageTypeIcon type={type} size={16} className="damage-type-icon" />
      <span>{DAMAGE_LABELS[type]}</span>
    </span>
  ),
});

const damageFilterOptions = [
  {
    label: '攻击类别',
    options: [
      damageTypeOption('standard'),
      damageTypeOption('strike'),
      damageTypeOption('slash'),
      damageTypeOption('pierce'),
    ],
  },
  {
    label: '属性类别',
    options: [
      damageTypeOption('magic'),
      damageTypeOption('fire'),
      damageTypeOption('lightning'),
      damageTypeOption('holy'),
    ],
  },
];

const renderDamageTypes = (value: string) =>
  value.split(/([+＋/\n、,，]+)/).map((token, index) => {
    const type = damageTypeOf(token.trim());
    return type ? (
      <span className="damage-type-option" key={index}>
        <DamageTypeIcon type={type} size={14} />
        <span>{DAMAGE_LABELS[type]}</span>
      </span>
    ) : (
      token
    );
  });

const damageTypesOf = (row: Row): string[] => {
  const result = new Set<string>();
  [row['伤害类型'], row['物理类型']].forEach((value) => {
    if (!value) return;
    value.split(/[+＋/\n、,，]+/).forEach((token) => {
      const type = damageTypeOf(token.trim());
      if (type) result.add(DAMAGE_LABELS[type]);
    });
  });
  return [...result];
};

// 取行上的分类标签；战技/专用战技的 DLC 行都带「未实装」
const categoryTagsOf = (row: Row, kind?: 'weaponArt' | 'unique'): string[] => {
  const raw = row['分类'] || '';
  if (kind === 'weaponArt') {
    if (row['版本'] === 'DLC' || raw === 'DLC新增') {
      return [NOT_IMPLEMENTED];
    }
    return raw
      .split(/[、,，/]/)
      .map((item) => item.replace(/战灰$/, '').trim())
      .filter(Boolean);
  }
  const tags = raw
    .split(/[、,，/]/)
    .map((item) => item.replace(/类$/, '').trim())
    .filter(Boolean);
  if (row['版本'] === 'DLC') {
    tags.push(NOT_IMPLEMENTED);
  }
  return tags;
};

interface MergeRule {
  columnKey: string;
  groupKey: (row: Row) => string;
}

interface DetailConfig {
  field: string;
  linkColumnKey: string;
  title: string;
}

// 合并单元格时使用稳定行 key，避免翻页/筛选后 React 复用错误的行
const rowKeyMap = new WeakMap<Row, string>();
let rowKeySequence = 0;
const getRowKey = (row: Row) => {
  let key = rowKeyMap.get(row);
  if (!key) {
    rowKeySequence += 1;
    key = `row-${rowKeySequence}`;
    rowKeyMap.set(row, key);
  }
  return key;
};

interface DataTableProps {
  columns: PageLocalColumns<Row>;
  data: Row[];
  title?: string;
  searchPlaceholder: string;
  marginBottom?: number;
  pagination?: boolean;
  notes?: string[];
  skillFilterKind?: 'weaponArt' | 'unique';
  mergeRules?: MergeRule[];
  detail?: DetailConfig;
  damageFilter?: boolean;
}

const DataTable: React.FC<DataTableProps> = ({
  columns,
  data,
  title,
  searchPlaceholder,
  marginBottom = 24,
  pagination = true,
  notes,
  skillFilterKind,
  mergeRules,
  detail,
  damageFilter,
}) => {
  const [keyword, setKeyword] = useState('');
  const [paginationReset, setPaginationReset] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedDamageTypes, setSelectedDamageTypes] = useState<string[]>([]);
  const [showNotImplemented, setShowNotImplemented] = useState(false);
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);
  const search = keyword.trim().toLowerCase();

  const categoryOptions = useMemo(() => {
    if (!skillFilterKind) return [];
    const tags = new Set<string>();
    data.forEach((row) => {
      categoryTagsOf(row, skillFilterKind).forEach((tag) => tags.add(tag));
    });
    return [...tags]
      .filter((tag) => tag !== NOT_IMPLEMENTED || showNotImplemented)
      .map((tag) => ({
        value: tag,
        label: tag,
        // 只有「战技」分类有对应的悬停说明；专用战技不需要右侧内容
        hint: skillFilterKind === 'weaponArt' ? categoryHints[tag] : undefined,
      }));
  }, [data, skillFilterKind, showNotImplemented]);

  const filteredData = useMemo(() => {
    let rows = data;

    if (skillFilterKind) {
      rows = rows.filter((row) => {
        const tags = categoryTagsOf(row, skillFilterKind);
        if (!showNotImplemented && tags.includes(NOT_IMPLEMENTED)) {
          return false;
        }
        if (selectedCategories.length > 0 && !tags.some((tag) => selectedCategories.includes(tag))) {
          return false;
        }
        return true;
      });
    }

    if (damageFilter && selectedDamageTypes.length > 0) {
      rows = rows.filter((row) => {
        const types = damageTypesOf(row);
        return types.some((type) => selectedDamageTypes.includes(type));
      });
    }

    if (!search) return rows;
    return rows.filter(
      (row) =>
        Object.values(row).some((value) => String(value).toLowerCase().includes(search)) ||
        damageTypesOf(row).some((type) => type.toLowerCase().includes(search)),
    );
  }, [data, damageFilter, search, selectedCategories, selectedDamageTypes, showNotImplemented, skillFilterKind]);

  const displayColumns = useMemo(() => {
    if (!detail) return columns;

    return columns.map((column) => {
      if (String(column.key) !== detail.linkColumnKey) return column;

      const originalRender = column.render;
      return {
        ...column,
        render: (value: unknown, record: Row, index?: number) => {
          const content = (originalRender ? originalRender(value, record, index ?? 0) : value) as React.ReactNode;
          if (!record[detail.field]) return content;

          const expanded = expandedRowKeys.includes(getRowKey(record));
          return (
            <div className={styles.detailTrigger}>
              <span>{content}</span>
              <Button
                type="link"
                size="small"
                className={styles.detailToggle}
                onClick={() => {
                  const key = getRowKey(record);
                  setExpandedRowKeys((prev) =>
                    prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
                  );
                }}
              >
                {expanded ? '收起说明' : '展开说明'}
              </Button>
            </div>
          );
        },
      };
    });
  }, [columns, detail, expandedRowKeys]);

  const buildPageColumns = (pageRows: readonly Row[]): PageLocalColumns<Row> => {
    if (!mergeRules?.length) return displayColumns;

    const spansByColumn = new Map<string, number[]>();
    mergeRules.forEach((rule) => {
      const spans = new Array<number>(pageRows.length).fill(1);
      let start = 0;
      while (start < pageRows.length) {
        const key = rule.groupKey(pageRows[start]);
        let end = start + 1;
        while (end < pageRows.length && rule.groupKey(pageRows[end]) === key) {
          end += 1;
        }
        spans[start] = end - start;
        for (let index = start + 1; index < end; index += 1) {
          spans[index] = 0;
        }
        start = end;
      }
      spansByColumn.set(rule.columnKey, spans);
    });

    return displayColumns.map((column) => {
      const spans = spansByColumn.get(String(column.key));
      if (!spans) return column;
      return {
        ...column,
        onCell: (record: Row, index?: number) => {
          const rowIndex = index ?? 0;
          const previous = column.onCell?.(record, rowIndex) ?? {};
          return {
            ...previous,
            rowSpan: spans[rowIndex] ?? 1,
            style: { ...previous.style, verticalAlign: 'top' },
          };
        },
      };
    });
  };

  const expandable = detail
    ? {
        expandedRowRender: (record: Row) => (
          <div className={styles.detailPanel}>
            <div className={styles.detailTitle}>{detail.title}</div>
            <div className={styles.detailText}>{renderImpulseText(record[detail.field])}</div>
          </div>
        ),
        rowExpandable: (record: Row) => Boolean(record[detail.field]),
        expandedRowKeys,
        showExpandColumn: false,
      }
    : undefined;

  const tableProps = {
    className: styles.table,
    rowKey: getRowKey,
    size: 'small' as const,
    bordered: true,
    scroll: { x: 'max-content' },
    expandable,
    locale: { emptyText: '没有匹配的数据' },
  };

  return (
    <div style={{ marginBottom }}>
      {title && (
        <div
          style={{
            margin: '8px 0 12px',
            fontSize: 15,
            fontWeight: 600,
            color: 'var(--color-text-1)',
          }}
        >
          {title}
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder={searchPlaceholder}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          style={{ width: 280 }}
        />
        {skillFilterKind && (
          <Select
            mode="multiple"
            allowClear
            popupMatchSelectWidth={false}
            classNames={{ popup: { root: 'hint-option-popup' } }}
            styles={{ popup: { root: { minWidth: 340 } } }}
            placeholder="按分类筛选"
            options={categoryOptions}
            optionRender={skillFilterKind === 'weaponArt' ? (option) => <HintOption data={option.data} /> : undefined}
            value={selectedCategories}
            onChange={setSelectedCategories}
            maxTagCount="responsive"
            style={{ minWidth: 220, maxWidth: 360 }}
          />
        )}
        {damageFilter && (
          <Select
            mode="multiple"
            allowClear
            showSearch={false}
            placeholder="按伤害类型筛选"
            options={damageFilterOptions}
            value={selectedDamageTypes}
            onChange={setSelectedDamageTypes}
            maxTagCount="responsive"
            listHeight={360}
            className="damage-type-select"
            style={{ minWidth: 250, maxWidth: 400 }}
          />
        )}
        {skillFilterKind && (
          <>
            <Checkbox
              checked={showNotImplemented}
              onChange={(e) => {
                const checked = e.target.checked;
                setShowNotImplemented(checked);
                if (!checked) {
                  setSelectedCategories((prev) => prev.filter((tag) => tag !== NOT_IMPLEMENTED));
                }
              }}
            >
              显示未实装
            </Checkbox>
            <Button
              onClick={() => {
                setKeyword('');
                setSelectedCategories([]);
                setSelectedDamageTypes([]);
                setShowNotImplemented(false);
                setPaginationReset((reset) => reset + 1);
              }}
            >
              清除所有
            </Button>
          </>
        )}
      </div>
      {pagination ? (
        <PagedTable<Row>
          {...tableProps}
          columns={mergeRules?.length ? buildPageColumns : displayColumns}
          dataSource={filteredData}
          contextKey={JSON.stringify([
            search,
            selectedCategories,
            selectedDamageTypes,
            showNotImplemented,
            paginationReset,
          ])}
        />
      ) : (
        <Table<Row>
          {...tableProps}
          columns={buildPageColumns(filteredData)}
          dataSource={filteredData}
          pagination={false}
        />
      )}
      {notes && notes.length > 0 && (
        <div className="weapon-skill-magic-notes">
          <div className="weapon-skill-magic-notes-title">说明</div>
          {notes.map((note, index) => (
            <div key={index} className="weapon-skill-magic-note">
              {note}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const textColumn = (
  title: string,
  key: string,
  width: number,
  render?: (value: string, row: Row) => React.ReactNode,
): PageLocalColumns<Row>[number] => ({
  title,
  dataIndex: key,
  key,
  width,
  render,
});

const damageTypeColumn = (width: number): PageLocalColumns<Row>[number] => ({
  title: '伤害类型',
  dataIndex: '伤害类型',
  key: '伤害类型',
  width,
  render: (value: string) => renderDamageTypes(value || ''),
});

const spellDetailConfig: DetailConfig = {
  field: '详情',
  linkColumnKey: '基础威力',
  title: '弹道说明',
};

const spellNameColumn = textColumn('名称', '名称', 156, (name) => (
  <SkillLabel paramId={spellIdOf(name)}>{name}</SkillLabel>
));

const artNameColumn = textColumn('战技', '战技', 166, (name, row) => (
  <SkillLabel paramId={weaponArtIdOf(name, row['武器'])}>{name}</SkillLabel>
));

const spellColumns: PageLocalColumns<Row> = [
  spellNameColumn,
  textColumn('基础威力', '基础威力', 190),
  textColumn('耗蓝', '耗蓝', 90),
  textColumn('霸体', '霸体', 90),
  damageTypeColumn(90),
  textColumn('加成', '加成', 90),
  textColumn('削韧', '削韧', 160),
  textColumn('备注', '备注', 320, renderImpulseText),
];

const supportColumns: PageLocalColumns<Row> = [
  spellNameColumn,
  textColumn('效果', '效果', 480, renderImpulseText),
  textColumn('耗蓝', '耗蓝', 80),
  textColumn('持续时间', '持续时间', 100),
  textColumn('备注', '备注', 280, renderImpulseText),
];

const categoryColorMap: Record<string, string> = {
  厚重: 'volcano',
  锋利: 'cyan',
  优质: 'green',
  寒冷: 'blue',
  无属性: 'default',
  毒: 'green',
  血: 'red',
  火焰: 'volcano',
  焰术: 'orange',
  神圣: 'gold',
  神秘: 'purple',
  雷电: 'geekblue',
  魔力: 'magenta',
  短剑: 'blue',
  刺剑: 'blue',
  重刺剑: 'blue',
  直剑: 'blue',
  大剑: 'blue',
  特大剑: 'blue',
  轻大剑: 'blue',
  刀: 'cyan',
  大刀: 'cyan',
  大曲剑: 'cyan',
  曲剑: 'cyan',
  双头剑: 'cyan',
  反手剑: 'cyan',
  斧: 'volcano',
  大斧: 'volcano',
  槌: 'volcano',
  大槌: 'volcano',
  特大武器: 'volcano',
  矛: 'purple',
  大矛: 'purple',
  戟: 'purple',
  镰刀: 'purple',
  鞭: 'purple',
  连枷: 'purple',
  盾: 'gold',
  火把: 'orange',
  弓弩: 'geekblue',
  法杖: 'blue',
  拳头: 'green',
  调香瓶: 'magenta',
};

const splitCategoryTags = (category: string, suffix: RegExp): string[] =>
  category
    .split(/[、,，/]/)
    .map((item) => item.replace(suffix, '').trim())
    .filter(Boolean);

const renderCategoryTags = (tags: string[], hints?: Record<string, string>) => (
  <div className={styles.categoryTags} style={{ display: 'flex', flexWrap: 'nowrap', gap: 4, whiteSpace: 'nowrap' }}>
    {tags.map((tag) => {
      const hint = hints?.[tag];
      const tagNode = (
        <Tag
          color={tag === NOT_IMPLEMENTED ? 'orange' : categoryColorMap[tag] || 'blue'}
          style={hint ? { cursor: 'help' } : undefined}
        >
          {tag}
        </Tag>
      );
      return hint ? (
        <Tooltip key={tag} title={hint} placement="top" mouseEnterDelay={0.15}>
          {tagNode}
        </Tooltip>
      ) : (
        <React.Fragment key={tag}>{tagNode}</React.Fragment>
      );
    })}
  </div>
);

const renderWeaponArtCategory = (_: string, record: Row) => {
  if (record['版本'] === 'DLC' || record['分类'] === 'DLC新增') {
    return renderCategoryTags([NOT_IMPLEMENTED]);
  }
  return renderCategoryTags(splitCategoryTags(record['分类'] || '', /战灰$/), categoryHints);
};

const renderUniqueCategory = (_: string, record: Row) => {
  const tags = splitCategoryTags(record['分类'] || '', /类$/);
  if (record['版本'] === 'DLC') {
    return renderCategoryTags([NOT_IMPLEMENTED, ...tags]);
  }
  return renderCategoryTags(tags);
};

const weaponArtColumns: PageLocalColumns<Row> = [
  {
    title: '分类',
    dataIndex: '分类',
    key: '分类',
    width: 80,
    render: renderWeaponArtCategory,
  },
  artNameColumn,
  textColumn('动作', '动作', 120),
  textColumn('耗蓝', '耗蓝', 80),
  textColumn('霸体', '霸体', 80),
  textColumn('类型', '类型', 64),
  textColumn('攻击倍率/基础攻击力', '攻击倍率/基础攻击力', 230),
  textColumn('削韧', '削韧', 170),
  textColumn('物理类型', '物理类型', 90),
  damageTypeColumn(100),
  textColumn('特殊加成', '特殊加成', 100),
  textColumn('备注', '备注', 320, renderImpulseText),
];

// 同一行列出多把武器时，让名称和补正逐行对齐各自的图片。
const renderWeaponLines = (value: string, row: Row) =>
  row['武器'].includes('\n') ? <div className={styles.weaponLines}>{value}</div> : value;

const uniqueWeaponArtColumns: PageLocalColumns<Row> = [
  {
    title: '分类',
    dataIndex: '分类',
    key: '分类',
    width: 70,
    render: renderUniqueCategory,
  },
  { ...weaponImageColumn, dataIndex: '武器' },
  textColumn('武器', '武器', 130, renderWeaponLines),
  artNameColumn,
  textColumn('补正', '补正', 140, renderWeaponLines),
  textColumn('动作', '动作', 120),
  textColumn('耗蓝', '耗蓝', 70),
  textColumn('霸体', '霸体', 70),
  textColumn('类型', '类型', 60),
  textColumn('攻击倍率/基础攻击力', '攻击倍率/基础攻击力', 220),
  textColumn('特殊加成', '特殊加成', 100),
  textColumn('削韧', '削韧', 180),
  damageTypeColumn(110),
  textColumn('备注', '备注', 320, (text, row) => (
    <BlessingText text={text} weapon={row.武器} renderPlain={renderImpulseText} />
  )),
];

const mergeKey = (...parts: string[]) => parts.join('\u0000');

// 战技：同一分类下的同一个战技，合并“分类”和“战技”列
const weaponArtMergeRules: MergeRule[] = [
  {
    columnKey: '分类',
    groupKey: (row) => mergeKey(row['版本'] || '', row['分类'] || '', row['战技'] || ''),
  },
  {
    columnKey: '战技',
    groupKey: (row) => mergeKey(row['版本'] || '', row['分类'] || '', row['战技'] || ''),
  },
];

const uniqueWeaponKey = (row: Row) => mergeKey(row['版本'] || '', row['分类'] || '', row['武器'] || '');

const uniqueWeaponArtMergeRules: MergeRule[] = [
  ...['分类', weaponImageColumn.key, '武器', '补正'].map((columnKey) => ({ columnKey, groupKey: uniqueWeaponKey })),
  {
    columnKey: '战技',
    groupKey: (row) => mergeKey(uniqueWeaponKey(row), row['战技'] || ''),
  },
];

const WeaponSkillMagicView: React.FC<PageTabProps> = ({ activeSubTab, onSubTabChange }) => {
  const blessingFilter = new URLSearchParams(window.location.search).get('blessing') ?? '';
  return (
    <div className="content-wrapper">
      <Tabs
        type="card"
        style={{ marginTop: '20px' }}
        activeKey={activeSubTab}
        onChange={onSubTabChange}
        className="custom-tabs"
        items={[
          {
            key: '战技',
            label: '⚔️ 战技',
            children: (
              <div id="weapon-skills">
                <DataTable
                  columns={weaponArtColumns}
                  data={weaponArtRows}
                  searchPlaceholder="搜索战技 / 动作 / 分类 / 备注"
                  notes={weaponArtNotes}
                  skillFilterKind="weaponArt"
                  mergeRules={weaponArtMergeRules}
                  damageFilter
                />
              </div>
            ),
          },
          {
            key: '专用战技',
            label: '🗡️ 专用战技',
            children: (
              <div id="unique-weapon-skills">
                <DataTable
                  columns={uniqueWeaponArtColumns}
                  data={uniqueWeaponArtRows}
                  searchPlaceholder="搜索武器 / 战技 / 动作 / 备注"
                  notes={uniqueWeaponArtNotes}
                  skillFilterKind="unique"
                  mergeRules={uniqueWeaponArtMergeRules}
                  damageFilter
                />
              </div>
            ),
          },
          {
            key: '庇佑效果',
            label: '🌟 庇佑效果',
            children: (
              <div id="weapon-blessing-effects">
                <Suspense fallback={<Spin />}>
                  <WeaponBlessingView key={blessingFilter} initialKeyword={blessingFilter} />
                </Suspense>
              </div>
            ),
          },
          {
            key: '魔法',
            label: '🔮 魔法',
            children: (
              <div id="sorceries">
                <DataTable
                  columns={spellColumns}
                  data={sorceryRows}
                  searchPlaceholder="搜索魔法 / 伤害类型 / 备注"
                  notes={sorceryNotes}
                  detail={spellDetailConfig}
                  damageFilter
                />
              </div>
            ),
          },
          {
            key: '祷告',
            label: '🙏 祷告',
            children: (
              <div id="incantations">
                <DataTable
                  columns={spellColumns}
                  data={incantationRows}
                  searchPlaceholder="搜索祷告 / 伤害类型 / 备注"
                  notes={incantationNotes}
                  damageFilter
                />
              </div>
            ),
          },
          {
            key: '辅助类',
            label: '✨ 辅助类',
            children: (
              <div id="support-skills">
                <DataTable
                  title="辅助魔法"
                  columns={supportColumns}
                  data={supportMagicRows}
                  searchPlaceholder="搜索辅助魔法 / 效果 / 备注"
                  marginBottom={24}
                  pagination={false}
                  notes={supportNotes}
                />
                <DataTable
                  title="辅助祷告"
                  columns={supportColumns}
                  data={supportIncantationRows}
                  searchPlaceholder="搜索辅助祷告 / 效果 / 备注"
                  marginBottom={0}
                  pagination={false}
                  notes={supportNotes}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
};

export default WeaponSkillMagicView;
