import React, { useState, useEffect, useMemo } from 'react';
import type { PageTabProps } from '@/config/navigationConfig';
import { Input, Select, Tabs, Tag, Spin, Button, Checkbox, Segmented, Space, Tooltip } from 'antd';
import { message } from '@/utils/feedback';
import type { TableColumnsType, TableProps } from 'antd';
import type { EntryData, ItemEffect } from '@/types';
import { typeColorMap } from '@/types';
import DataManager from '@/utils/dataManager';
import type { EnhancementCategory } from '@/utils/dataManager';
import { debounce } from 'lodash';
import { SearchOutlined } from '@ant-design/icons';
import PagedTable from '@/components/common/PagedTable';
import type { PageLocalColumns } from '@/components/common/PagedTable';
import AbilityIcon from '@/components/common/AbilityIcon';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import EntryStatusIcon from '@/components/common/EntryStatusIcon';
import GoodsLabel from '@/components/common/GoodsLabel';
import { MixedMagicName, SpellName, WeaponArtName } from '@/components/common/SkillName';
import SpecialTerrainTag from '@/components/common/SpecialTerrainTag';
import WeaponName from '@/components/common/WeaponName';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import { DEEP_NIGHT_IN_GAME_TYPE_ORDER } from '@/config/entryTypeConfig';
import { POTENTIAL_POOL_TAGS } from '@/config/potentialPoolConfig';
import { DEFAULT_TABLE_PAGE_SIZE } from '@/config/tablePagination';
import { HintOption } from '@/components/HintOption';
import { TALISMAN_CATEGORIES, TALISMAN_CATEGORY_ORDER } from '@/config/talismanCategoryConfig';
import TalismanEntriesTable from './TalismanEntriesTable';
import { compareEntryIds, compareEntryNames, entrySearchFields, entrySearchTerms } from './entryTableData';

const renderEnhancementSkill = (type: string | undefined, label: string) => {
  const [name] = label.split('(');
  switch (type) {
    case '庇佑':
      return <WeaponName name={name} label={label} />;
    case '战技':
      return <WeaponArtName name={name.split('战技')[0]} label={label} />;
    case '魔法':
    case '祷告':
      return <SpellName name={name} label={label} />;
    case '技艺':
      return label === '隐士: 混合吐息' ? <MixedMagicName name={label} mark="魔火圣" /> : label;
    case '绝招':
      return (
        <Space size={6}>
          <AbilityIcon character={name.split('绝招')[0]} kind="ultimate" size={20} loading="lazy" />
          {label}
        </Space>
      );
    case '道具':
      return <GoodsLabel>{label}</GoodsLabel>;
    default:
      return label;
  }
};

// 只为备注中明确引用的招式加图，保留引号及“不属于”等限定语。
const renderEnhancementNotes = (notes: string[]) => {
  if (!notes?.length) return '-';
  return notes
    .join('; ')
    .split(/(战技「[^」]+」|"[^"]+")/)
    .map((part, index) => {
      if (part.startsWith('战技「')) return <WeaponArtName key={index} name={part.slice(3, -1)} label={part} />;
      if (part.startsWith('"')) return <SpellName key={index} name={part.slice(1, -1)} label={part} />;
      return part;
    });
};

// 自定义搜索组件接口
interface CustomSearchProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  allowClear?: boolean;
}

// 自定义搜索组件
const CustomSearch: React.FC<CustomSearchProps> = ({
  placeholder,
  value,
  onChange,
  className = '',
  allowClear = true,
}) => {
  const [inputValue, setInputValue] = useState(value);

  // 防抖处理搜索
  const debouncedSearch = useMemo(() => debounce(onChange, 300), [onChange]);

  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  // 处理输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    debouncedSearch(newValue);
  };

  // 处理回车搜索
  const handlePressEnter = () => {
    debouncedSearch.cancel();
    onChange(inputValue);
  };

  // 处理清除
  const handleClear = () => {
    debouncedSearch.cancel();
    setInputValue('');
    onChange('');
  };

  // 同步外部value变化
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  return (
    <div className={`custom-search-wrapper ${className}`}>
      <Input
        placeholder={placeholder}
        prefix={<SearchOutlined />}
        value={inputValue}
        onChange={handleInputChange}
        onPressEnter={handlePressEnter}
        allowClear={allowClear}
        onClear={handleClear}
        style={{ width: 200 }}
      />
    </div>
  );
};

// 扩展的强化类别接口，用于表格显示
interface EnhancedEnhancementCategory extends EnhancementCategory {
  skillType?: string;
  skills?: string[];
}

type OnChange = NonNullable<TableProps<EntryData>['onChange']>;
type Filters = Parameters<OnChange>[1];
type GetSingle<T> = T extends (infer U)[] ? U : never;
type Sorts = GetSingle<Parameters<OnChange>[2]>;

// 数据接口
interface DataState {
  outsiderEntries: EntryData[];
  talismanEntries: EntryData[];
  inGameEntries: EntryData[];
  inGamePotentialEntries: EntryData[];
  enhancementCategories: EnhancementCategory[];
  itemEffects: ItemEffect[];
  deepNightEntries: EntryData[];
  inGameDeepNightEntries: EntryData[];
  loading: boolean;
}

const outsiderTypeOptions = [
  { value: '能力值', label: '能力值' },
  { value: '攻击力', label: '攻击力' },
  { value: '技艺/绝招', label: '技艺/绝招' },
  { value: '魔法/祷告', label: '魔法/祷告' },
  { value: '减伤率', label: '减伤率' },
  { value: '对异常状态的抵抗力', label: '对异常状态的抵抗力' },
  { value: '恢复', label: '恢复' },
  { value: '行动', label: '行动' },
  { value: '队伍成员', label: '队伍成员' },
  { value: '仅限特定角色', label: '仅限特定角色' },
  { value: '仅限特定武器', label: '仅限特定武器' },
  { value: '出击时的武器（战技）', label: '出击时的武器（战技）' },
  { value: '出击时的武器（魔法）', label: '出击时的武器（魔法）' },
  { value: '出击时的武器（祷告）', label: '出击时的武器（祷告）' },
  { value: '出击时的武器（附加）', label: '出击时的武器（附加）' },
  { value: '出击时的道具', label: '出击时的道具' },
  { value: '场地环境', label: '场地环境' },
  { value: '专属遗物', label: '专属遗物' },
  { value: '武器固有', label: '武器固有' },
];

// 深夜模式局外词条类型选项
const deepNightTypeOptions = [
  { value: '攻击力', label: '攻击力' },
  { value: '减伤率', label: '减伤率' },
  { value: '对异常状态的抵抗力', label: '对异常状态的抵抗力' },
  { value: '恢复', label: '恢复' },
  { value: '技艺/绝招', label: '技艺/绝招' },
  { value: '能力值', label: '能力值' },
  { value: '行动', label: '行动' },
  { value: '仅限特定角色', label: '仅限特定角色' },
  { value: '出击时的道具(结晶露滴)', label: '出击时的道具(结晶露滴)' },
  { value: '出击时的道具', label: '出击时的道具' },
  { value: '仅限特定武器', label: '仅限特定武器' },
  { value: '减益(减伤率)', label: '减益(减伤率)' },
  { value: '减益(能力值)', label: '减益(能力值)' },
  { value: '减益(行动)', label: '减益(行动)' },
];

const characterOptions = [
  '追踪者',
  '守护者',
  '女爵',
  '执行者',
  '铁之眼',
  '复仇者',
  '隐士',
  '无赖',
  '学者',
  '送葬者',
].map((name) => ({ value: name, label: <CharacterAvatar name={name} size={16} /> }));

// 道具效果分类选项
const itemEffectTypeOptions = [
  { text: '圣杯瓶', value: '圣杯瓶' },
  { text: '采集', value: '采集' },
  { text: '道具', value: '道具' },
  { text: '苔药', value: '苔药' },
  { text: '露滴', value: '露滴' },
  { text: '壶', value: '壶' },
  { text: '飞刀', value: '飞刀' },
  { text: '石', value: '石' },
  { text: '香', value: '香' },
  { text: '油脂', value: '油脂' },
];

// 添加局内词条类型选项
const inGameTypeOptions = [
  { value: '能力值', label: '能力值' },
  { value: '攻击力', label: '攻击力' },
  { value: '强化', label: '强化' },
  { value: '恢复', label: '恢复' },
  { value: '减伤率', label: '减伤率' },
  { value: '技艺/绝招', label: '技艺/绝招' },
  { value: '额外效果', label: '额外效果' },
  { value: '武器属性', label: '武器属性' },
  { value: '附加异常状态', label: '附加异常状态' },
  { value: '对异常状态的抵抗力', label: '对异常状态的抵抗力' },
  { value: '庇佑', label: '庇佑' },
  { value: '不甘', label: '不甘' },
];

// 「潜在能力」是局内武器固有的一类词条（43 条），单独放在
// src/data/zh-CN/in-game-potential-entries.json，页签「局内-潜在能力」

// 局内-潜在能力词条类型选项（这 43 条里实际出现的类型）
const potentialAbilityTypeOptions = [
  { value: '能力值', label: '能力值' },
  { value: '攻击力', label: '攻击力' },
  { value: '强化', label: '强化' },
  { value: '恢复', label: '恢复' },
  { value: '减伤率', label: '减伤率' },
  { value: '技艺/绝招', label: '技艺/绝招' },
  { value: '额外效果', label: '额外效果' },
  { value: '附加异常状态', label: '附加异常状态' },
  { value: '对异常状态的抵抗力', label: '对异常状态的抵抗力' },
];

// 未实装标签：数据里 tags 含此值即视为「未实装」词条
const NOT_IMPLEMENTED_TAG = '未实装';
// 未实装标签配色（antd 预设色；放在「词条类型」列，需与普通类型标签明显区分）
const NOT_IMPLEMENTED_COLOR = 'orange';

const tagRender = (
  props: { label: React.ReactNode; value: string; closable?: boolean; onClose?: () => void },
  tagColor?: string,
) => {
  const { label, value, closable, onClose } = props;
  const onPreventMouseDown = (event: React.MouseEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const color = tagColor ?? typeColorMap[value] ?? 'default';

  return (
    <Tag
      color={color}
      onMouseDown={onPreventMouseDown}
      closable={closable}
      onClose={onClose}
      style={{ marginInlineEnd: 4 }}
    >
      {label}
    </Tag>
  );
};

const getTypeColor = (type: string | null | undefined): string => {
  if (!type) return 'default';
  return typeColorMap[type] || 'default';
};

const getSuperposabilityColor = (superposability: string | null | undefined): string => {
  if (!superposability) return 'default';

  switch (superposability) {
    case '可叠加':
      return 'green';
    case '不可叠加':
      return 'red';
    case '未知':
      return 'orange';
    case '不同级别可叠加':
      return 'purple';
    case '同种不甘不可叠加':
      return 'magenta';
    default:
      return 'blue';
  }
};

interface EntryDetailViewProps extends PageTabProps {
  // 拆页后固定只显示一个分段：局外（遗物词条，出击前生效）/ 局内（护符、道具、武器固有）
  scope?: EntryScope;
}

type EntryScope = '局外' | '局内';

const ENTRY_TAB_SCOPE: Record<string, EntryScope> = {
  局外词条: '局外',
  强化类别词条适用范围: '局外',
  深夜模式局外词条: '局外',
  局内词条: '局内',
  潜在能力: '局内',
  护符词条: '局内',
  道具效果: '局内',
  深夜模式局内词条: '局内',
};

const scopeOfEntryTab = (tab: string): EntryScope => ENTRY_TAB_SCOPE[tab] ?? '局外';
const EntryDetailView: React.FC<EntryDetailViewProps> = ({ activeSubTab: activeEntryTab, onSubTabChange, scope }) => {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedInGameTypes, setSelectedInGameTypes] = useState<string[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<string>('');
  const [selectedItemEffectTypes, setSelectedItemEffectTypes] = useState<string[]>([]);
  // 「潜在能力」按出现池筛选
  const [selectedPools, setSelectedPools] = useState<string[]>([]);
  // 「护符词条」按分类筛选
  const [selectedTalismanCategories, setSelectedTalismanCategories] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState(DEFAULT_TABLE_PAGE_SIZE);
  const [paginationReset, setPaginationReset] = useState(0);
  const [filteredInfo, setFilteredInfo] = useState<Filters>({});
  const [sortedInfo, setSortedInfo] = useState<Sorts>({});
  // 是否展示未实装词条（默认不展示）
  const [showNotImplemented, setShowNotImplemented] = useState(false);
  const [wieldingPreview, setWieldingPreview] = useState('已握持');
  const [data, setData] = useState<DataState>({
    outsiderEntries: [],
    talismanEntries: [],
    inGameEntries: [],
    inGamePotentialEntries: [],
    enhancementCategories: [],
    itemEffects: [],
    deepNightEntries: [],
    inGameDeepNightEntries: [],
    loading: true,
  });

  const implementedDeepNightInGameEntries = useMemo(
    () => data.inGameDeepNightEntries.filter((entry) => !entry.tags?.includes(NOT_IMPLEMENTED_TAG)),
    [data.inGameDeepNightEntries],
  );
  const visibleDeepNightInGameEntries = showNotImplemented
    ? data.inGameDeepNightEntries
    : implementedDeepNightInGameEntries;
  const inGameDeepNightTypeOptions = useMemo(() => {
    const types = new Set<string>();
    for (const { entry_type } of visibleDeepNightInGameEntries) {
      if (entry_type && entry_type !== NOT_IMPLEMENTED_TAG) types.add(entry_type);
    }
    const ordered = DEEP_NIGHT_IN_GAME_TYPE_ORDER.filter((type) => types.has(type));
    const extra = [...types].filter((type) => !DEEP_NIGHT_IN_GAME_TYPE_ORDER.includes(type));
    const options = [...ordered, ...extra];
    if (visibleDeepNightInGameEntries.length > implementedDeepNightInGameEntries.length) {
      options.push(NOT_IMPLEMENTED_TAG);
    }
    return options.map((type) => ({ value: type, label: type }));
  }, [visibleDeepNightInGameEntries, implementedDeepNightInGameEntries.length]);

  // 菜单和历史导航切换页签时，与手动切换一样重置筛选。
  useEffect(() => {
    setSearchKeyword('');
    setSelectedTypes([]);
    setSelectedInGameTypes([]);
    setSelectedCharacter('');
    setSelectedItemEffectTypes([]);
    setSelectedPools([]);
    setSelectedTalismanCategories([]);
    setFilteredInfo({});
    setSortedInfo({});
  }, [activeEntryTab]);

  // 从DataManager获取数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const dataManager = DataManager.getInstance();
        await dataManager.loadGroup('entries');

        setData({
          outsiderEntries: dataManager.getOutsiderEntries(),
          talismanEntries: dataManager.getTalismanEntries(),
          inGameEntries: dataManager.getInGameEntries(),
          inGamePotentialEntries: dataManager.getInGamePotentialEntries(),
          enhancementCategories: dataManager.getEnhancementCategories(),
          itemEffects: dataManager.getItemEffects(),
          deepNightEntries: dataManager.getDeepNightEntries(),
          inGameDeepNightEntries: dataManager.getInGameDeepNightEntries(),
          loading: false,
        });
      } catch (error) {
        console.error('Failed to load data:', error);
        message.error('数据加载失败');
        setData((prev) => ({ ...prev, loading: false }));
      }
    };

    void loadData();
  }, []);

  // 清除所有筛选和排序
  const clearAll = () => {
    setSearchKeyword('');
    setSelectedTypes([]);
    setSelectedInGameTypes([]);
    setSelectedCharacter('');
    setSelectedItemEffectTypes([]);
    setSelectedPools([]);
    setSelectedTalismanCategories([]);
    setFilteredInfo({});
    setSortedInfo({});
    setPaginationReset((previous) => previous + 1);
    setPageSize(DEFAULT_TABLE_PAGE_SIZE);
    message.success('已清除所有筛选和排序');
  };

  // 表格变化处理函数
  const handleTableChange: OnChange = (_pagination, filters, sorter) => {
    // console.log('Table change - filters:', filters, 'sorter:', sorter);
    setFilteredInfo(filters);
    setSortedInfo(sorter as Sorts);
  };

  // 道具效果表格变化处理函数
  const handleItemEffectTableChange: TableProps<ItemEffect>['onChange'] = (_pagination, filters, sorter) => {
    setFilteredInfo(filters);
    setSortedInfo(sorter as Sorts);
  };

  const handleDeepNightInGameVisibilityChange = (checked: boolean) => {
    setShowNotImplemented(checked);
    if (!checked) {
      setSelectedInGameTypes((selected) =>
        selected.filter(
          (type) =>
            type !== NOT_IMPLEMENTED_TAG &&
            implementedDeepNightInGameEntries.some((entry) => entry.entry_type === type),
        ),
      );
    }
  };

  const paginationContext = JSON.stringify([
    activeEntryTab,
    entrySearchTerms(searchKeyword),
    selectedTypes,
    selectedInGameTypes,
    selectedCharacter,
    selectedItemEffectTypes,
    selectedPools,
    selectedTalismanCategories,
    showNotImplemented,
    filteredInfo.superposability,
    sortedInfo.columnKey,
    sortedInfo.order,
    paginationReset,
  ]);

  // 搜索过滤函数
  const filterData = (
    data: EntryData[],
    searchValue: string,
    types?: string[],
    character?: string,
    inGameTypes?: string[],
    superposabilityFilters?: string[],
  ) => {
    let filtered = data;

    // 类型筛选（「未实装」是标签而不是 entry_type，需要单独匹配）
    const matchesType = (item: EntryData, list: string[]) =>
      (item.entry_type !== NOT_IMPLEMENTED_TAG && list.includes(item.entry_type || '')) ||
      (list.includes(NOT_IMPLEMENTED_TAG) && (item.tags || []).includes(NOT_IMPLEMENTED_TAG));

    if (types && types.length > 0) {
      filtered = filtered.filter((item) => matchesType(item, types));
    }

    // 局内词条类型筛选
    if (inGameTypes && inGameTypes.length > 0) {
      filtered = filtered.filter((item) => matchesType(item, inGameTypes));
    }

    // 角色筛选
    if (character && character.trim()) {
      filtered = filtered.filter(
        (item) => item.entry_name?.includes(character) || item.explanation?.includes(character),
      );
    }

    // 叠加性筛选
    if (superposabilityFilters && superposabilityFilters.length > 0) {
      // console.log('Applying superposability filter:', superposabilityFilters);
      // const beforeCount = filtered.length;
      filtered = filtered.filter((item) => {
        const itemSuperposability = item.superposability || '';
        const isIncluded = superposabilityFilters.includes(itemSuperposability);
        if (!isIncluded) {
          // console.log(`Filtered out item "${item.entry_name}" with superposability "${itemSuperposability}"`);
        }
        return isIncluded;
      });
      // console.log(`Superposability filter: ${beforeCount} -> ${filtered.length} items`);
    }

    // 关键词搜索
    const searchTerms = entrySearchTerms(searchValue);
    if (searchTerms.length === 0) return filtered;

    return filtered.filter((item) => {
      const searchableFields = entrySearchFields(item);
      return searchTerms.every((term) => searchableFields.some((field) => field.includes(term)));
    });
  };

  // 道具效果搜索过滤函数
  const filterItemEffectData = (data: ItemEffect[], searchValue: string, types?: string[]) => {
    let filtered = data;

    // 分类筛选
    if (types && types.length > 0) {
      filtered = filtered.filter((item) => types.includes(item.type));
    }

    // 关键词搜索
    if (!searchValue.trim()) return filtered;

    const searchTerms = searchValue
      .toLowerCase()
      .split(/\s+/)
      .filter((term) => term.length > 0);

    return filtered.filter((item) => {
      const searchableFields = [
        item.name || '',
        item.effect || '',
        item.type || '',
        item.region || '',
        item.singleGridQty?.toString() || '',
      ].map((field) => String(field).toLowerCase());

      return searchTerms.every((term) => searchableFields.some((field) => field.includes(term)));
    });
  };

  // 将强化类别数据转换为支持rowSpan的格式
  const transformEnhancementData = (data: EnhancementCategory[]): EnhancedEnhancementCategory[] => {
    const transformedData: EnhancedEnhancementCategory[] = [];

    data.forEach((item) => {
      Object.entries(item.applicable_scope).forEach(([skillType, skills]) => {
        transformedData.push({
          ...item,
          skillType,
          skills,
        });
      });
    });

    return transformedData;
  };

  // 词条名称 + 标签：「未实装」归到「词条类型」列，这里只渲染「XX专属遗物」等标签
  const renderEntryName = (name: string | null | undefined, record: EntryData, framed = false) => {
    const tags = (record.tags || []).filter((tag) => tag !== NOT_IMPLEMENTED_TAG);
    // 少数词条名里带 \n（如 7030500「【追踪者】发动绝招后，\n能提升…」），要 pre-wrap 才会换行
    const rolePrefix = name?.match(/^【([^】]+)】/);
    const label = (
      <span style={{ whiteSpace: 'pre-wrap' }}>
        {rolePrefix ? (
          <>
            <CharacterAvatar name={rolePrefix[1]} label={rolePrefix[0]} size={16} />
            {name?.slice(rolePrefix[0].length)}
          </>
        ) : (
          name || '-'
        )}
      </span>
    );
    const nameWithIcon =
      record.statusIconId !== undefined ? (
        <Space size={6}>
          <EntryStatusIcon
            iconId={record.statusIconId}
            framed={framed}
            wielded={record.requiresWielding ? wieldingPreview === '已握持' : undefined}
          />
          {label}
        </Space>
      ) : (
        label
      );

    if (tags.length === 0) return nameWithIcon;
    return (
      <Space size={4} wrap>
        {nameWithIcon}
        {tags.map((tag) => (
          <Tag key={tag} color="gold" style={{ marginInlineEnd: 0, fontSize: '11px', lineHeight: '18px' }}>
            {tag}
          </Tag>
        ))}
      </Space>
    );
  };

  // 词条类型列：未实装词条只显示「未实装」标签，不再显示词条类型
  const renderEntryType = (type: string | null | undefined, record: EntryData) => {
    if ((record.tags || []).includes(NOT_IMPLEMENTED_TAG)) {
      return <Tag color={NOT_IMPLEMENTED_COLOR}>{NOT_IMPLEMENTED_TAG}</Tag>;
    }
    return type ? <Tag color={getTypeColor(type)}>{type}</Tag> : '-';
  };

  // 「未实装」条目默认隐藏，勾选「显示未实装」后才在类型筛选里提供该选项
  const withNotImplemented = (opts: { value: string; label: string }[]) =>
    showNotImplemented ? [...opts, { value: NOT_IMPLEMENTED_TAG, label: NOT_IMPLEMENTED_TAG }] : opts;

  // 局外词条表格列定义
  const outsiderColumns: TableColumnsType<EntryData> = [
    {
      title: 'ID',
      dataIndex: 'entry_id',
      key: 'entry_id',
      width: '8%',
      align: 'center',
      onCell: () => ({
        style: { fontSize: '11px', color: 'var(--theme-text-secondary)' },
      }),
      sorter: compareEntryIds,
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'entry_id' ? sortedInfo.order : null,
    },
    {
      title: '词条名称',
      dataIndex: 'entry_name',
      key: 'entry_name',
      width: '30%',
      sorter: compareEntryNames,
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'entry_name' ? sortedInfo.order : null,
      render: (text: string, record: EntryData) => renderEntryName(text, record, true),
    },
    {
      title: '解释',
      dataIndex: 'explanation',
      key: 'explanation',
      width: '40%',
      render: (text) => {
        if (!text) return '-';

        return (
          <div
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              lineHeight: '1.6',
              fontSize: '13px',
            }}
          >
            {renderImpulseText(text)}
          </div>
        );
      },
      onCell: () => ({
        style: {
          padding: '12px 8px',
        },
      }),
    },
    {
      title: '词条类型',
      dataIndex: 'entry_type',
      key: 'entry_type',
      align: 'center',
      width: '12%',
      render: (text: string, record: EntryData) => renderEntryType(text, record),
    },
    {
      title: '叠加性',
      dataIndex: 'superposability',
      key: 'superposability',
      width: '12%',
      align: 'center',
      render: (text) => (text ? <Tag color={getSuperposabilityColor(text)}>{text}</Tag> : '-'),
      filters: [
        { text: '可叠加', value: '可叠加' },
        { text: '不可叠加', value: '不可叠加' },
        { text: '未知', value: '未知' },
      ],
      filteredValue: filteredInfo.superposability || null,
    },
  ];

  // 局内词条表格列定义
  const createInGameColumns = (framed: boolean): TableColumnsType<EntryData> => [
    {
      title: 'ID',
      dataIndex: 'entry_id',
      key: 'entry_id',
      width: '8%',
      align: 'center',
      onCell: () => ({
        style: { fontSize: '11px', color: 'var(--theme-text-secondary)' },
      }),
      sorter: compareEntryIds,
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'entry_id' ? sortedInfo.order : null,
    },
    {
      title: '词条名称',
      dataIndex: 'entry_name',
      key: 'entry_name',
      width: '20%',
      sorter: compareEntryNames,
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'entry_name' ? sortedInfo.order : null,
      render: (text: string, record: EntryData) => renderEntryName(text, record, framed),
    },
    {
      title: '解释',
      dataIndex: 'explanation',
      key: 'explanation',
      width: '45%',
      render: (text) => {
        if (!text) return '-';

        return (
          <div
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              lineHeight: '1.6',
              fontSize: '13px',
            }}
          >
            {renderImpulseText(text)}
          </div>
        );
      },
      onCell: () => ({
        style: {
          padding: '12px 8px',
        },
      }),
    },
    {
      title: '词条类型',
      dataIndex: 'entry_type',
      key: 'entry_type',
      align: 'center',
      width: '12%',
      render: (text: string, record: EntryData) => renderEntryType(text, record),
    },
    {
      title: '叠加性',
      dataIndex: 'superposability',
      key: 'superposability',
      width: '12%',
      align: 'center',
      render: (text) => (text ? <Tag color={getSuperposabilityColor(text)}>{text}</Tag> : '-'),
      filters: [
        { text: '可叠加', value: '可叠加' },
        { text: '不可叠加', value: '不可叠加' },
        { text: '未知', value: '未知' },
        { text: '不同级别可叠加', value: '不同级别可叠加' },
        { text: '同种不甘不可叠加', value: '同种不甘不可叠加' },
      ],
      filteredValue: filteredInfo.superposability || null,
    },
  ];

  const inGameColumns = createInGameColumns(true);

  // 「局内-潜在能力」页签额外展示各词条出现的池
  const potentialPoolColumn: TableColumnsType<EntryData>[number] = {
    title: '出现池',
    key: 'pools',
    width: '17%',
    align: 'center',
    render: (_: unknown, record: EntryData) => {
      const pools = record.pools ?? [];
      if (pools.length === 0) return '-';
      return (
        <Space size={4} wrap>
          {pools.map((key) => {
            const meta = POTENTIAL_POOL_TAGS[key];
            if (!meta) return null;
            return (
              <Tooltip key={key} title={meta.tip}>
                <Tag color={meta.color} style={{ marginInlineEnd: 0 }}>
                  {meta.label}
                </Tag>
              </Tooltip>
            );
          })}
        </Space>
      );
    },
  };

  const potentialColumns: TableColumnsType<EntryData> = [
    ...createInGameColumns(false).map((column) =>
      column.key === 'explanation' ? { ...column, width: '28%' } : column,
    ),
    potentialPoolColumn,
  ];

  const deepNightColumns: TableColumnsType<EntryData> = [
    {
      title: 'ID',
      dataIndex: 'entry_id',
      key: 'entry_id',
      width: '8%',
      align: 'center',
      onCell: () => ({
        style: { fontSize: '11px', color: 'var(--theme-text-secondary)' },
      }),
      sorter: compareEntryIds,
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'entry_id' ? sortedInfo.order : null,
    },
    {
      title: '词条名称',
      dataIndex: 'entry_name',
      key: 'entry_name',
      width: '35%',
      sorter: compareEntryNames,
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'entry_name' ? sortedInfo.order : null,
      render: (text: string, record: EntryData) => renderEntryName(text, record, true),
    },
    {
      title: '解释',
      dataIndex: 'explanation',
      key: 'explanation',
      width: '35%',
      render: (text) => {
        if (!text) return '-';

        return (
          <div
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              lineHeight: '1.6',
              fontSize: '13px',
            }}
          >
            {renderImpulseText(text)}
          </div>
        );
      },
      onCell: () => ({
        style: {
          padding: '12px 8px',
        },
      }),
    },
    {
      title: '词条类型',
      dataIndex: 'entry_type',
      key: 'entry_type',
      align: 'center',
      width: '12%',
      render: (text: string, record: EntryData) => renderEntryType(text, record),
    },
    {
      title: '叠加性',
      dataIndex: 'superposability',
      key: 'superposability',
      width: '12%',
      align: 'center',
      render: (text) => (text ? <Tag color={getSuperposabilityColor(text)}>{text}</Tag> : '-'),
      filters: [
        { text: '可叠加', value: '可叠加' },
        { text: '不可叠加', value: '不可叠加' },
        { text: '未知', value: '未知' },
      ],
      filteredValue: filteredInfo.superposability || null,
    },
  ];

  // 道具效果表格列定义
  const itemEffectColumns: TableColumnsType<ItemEffect> = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: '15%',
      align: 'center',
      render: (name: string, { image }) => <GoodsLabel image={image}>{name}</GoodsLabel>,
      sorter: (a, b) => {
        const nameA = a.name || '';
        const nameB = b.name || '';
        return nameA.localeCompare(nameB, 'zh-CN');
      },
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'name' ? sortedInfo.order : null,
    },
    {
      title: '分类',
      dataIndex: 'type',
      key: 'type',
      width: '10%',
      align: 'center',
      render: (text) => (text ? <Tag color={getTypeColor(text)}>{text}</Tag> : '-'),
      sorter: (a, b) => {
        const typeA = a.type || '';
        const typeB = b.type || '';
        return typeA.localeCompare(typeB, 'zh-CN');
      },
      sortDirections: ['ascend', 'descend'],
      sortOrder: sortedInfo.columnKey === 'type' ? sortedInfo.order : null,
    },
    {
      title: '单格数量 / 采集区域',
      dataIndex: 'singleGridQty',
      key: 'singleGridQty',
      width: 145,
      align: 'center',
      render: (text, item) => (item.region ? <SpecialTerrainTag name={item.region} /> : text || '-'),
    },
    {
      title: '效果',
      dataIndex: 'effect',
      key: 'effect',
      render: (text) => renderImpulseText(text || '-'),
    },
  ];

  // 创建强化类别表格列定义
  const createEnhancementColumns = (
    paginatedData: readonly EnhancedEnhancementCategory[],
  ): PageLocalColumns<EnhancedEnhancementCategory> => {
    // 计算rowSpan信息
    const rowSpanInfo = new Map<string, { firstIndex: number; count: number }>();

    paginatedData.forEach((item, index) => {
      if (!rowSpanInfo.has(item.category)) {
        const categoryRows = paginatedData.filter((row) => row.category === item.category);
        rowSpanInfo.set(item.category, {
          firstIndex: index,
          count: categoryRows.length,
        });
      }
    });

    return [
      {
        title: '强化类别',
        dataIndex: 'category',
        key: 'category',
        width: '15%',
        align: 'center',
        onCell: (record: EnhancedEnhancementCategory, index?: number) => {
          const info = rowSpanInfo.get(record.category);
          if (info && index === info.firstIndex) {
            return { rowSpan: info.count };
          }
          return { rowSpan: 0 };
        },
      },
      {
        title: '技能类型',
        dataIndex: 'skillType',
        key: 'skillType',
        width: '10%',
        align: 'center',
        render: (_: unknown, record: EnhancedEnhancementCategory) => {
          if (!record.skillType) return '';

          const getSkillTypeColor = (skillType: string): string => {
            switch (skillType) {
              case '祷告':
                return 'cyan';
              case '战技':
                return 'green';
              case '庇佑':
                return 'red';
              case '魔法':
                return 'purple';
              case '技艺':
                return 'blue';
              case '道具':
                return 'orange';
              case '绝招':
                return 'magenta';
              default:
                return 'default';
            }
          };

          return <Tag color={getSkillTypeColor(record.skillType)}>{record.skillType}</Tag>;
        },
      },
      {
        title: '技能列表',
        dataIndex: 'skills',
        key: 'skills',
        width: '45%',
        render: (_: unknown, record: EnhancedEnhancementCategory) => {
          if (!record.skills) return '';
          return (
            <Space wrap size={[12, 6]}>
              {Array.from(new Set(record.skills), (label) => (
                <React.Fragment key={label}>{renderEnhancementSkill(record.skillType, label)}</React.Fragment>
              ))}
            </Space>
          );
        },
      },
      {
        title: '备注',
        dataIndex: 'notes',
        key: 'notes',
        width: '25%',
        render: renderEnhancementNotes,
        onCell: (record: EnhancedEnhancementCategory, index?: number) => {
          const info = rowSpanInfo.get(record.category);
          if (info && index === info.firstIndex) {
            return { rowSpan: info.count };
          }
          return { rowSpan: 0 };
        },
      },
    ];
  };

  // 渲染表格内容
  const renderTableContent = (tabKey: string) => {
    if (tabKey === '强化类别词条适用范围') {
      return renderEnhancementTable();
    }

    if (tabKey === '道具效果') {
      return renderItemEffectTable();
    }

    let tableData: EntryData[] = [];
    let columns: TableColumnsType<EntryData>;

    switch (tabKey) {
      case '局外词条':
        tableData = data.outsiderEntries;
        columns = outsiderColumns;
        tableData = filterData(
          tableData,
          searchKeyword,
          selectedTypes,
          selectedCharacter,
          undefined,
          filteredInfo.superposability as string[],
        );
        // 默认隐藏未实装词条，勾选「显示未实装」后才展示
        if (!showNotImplemented) {
          tableData = tableData.filter((item) => !(item.tags || []).includes(NOT_IMPLEMENTED_TAG));
        }
        break;
      case '深夜模式局外词条':
        tableData = data.deepNightEntries;
        columns = deepNightColumns;
        tableData = filterData(
          tableData,
          searchKeyword,
          selectedTypes,
          selectedCharacter,
          undefined,
          filteredInfo.superposability as string[],
        );
        // 默认隐藏未实装词条，勾选「显示未实装」后才展示
        if (!showNotImplemented) {
          tableData = tableData.filter((item) => !(item.tags || []).includes(NOT_IMPLEMENTED_TAG));
        }
        break;
      case '深夜模式局内词条':
        columns = inGameColumns; // 复用局内词条的列定义
        tableData = filterData(
          visibleDeepNightInGameEntries,
          searchKeyword,
          selectedInGameTypes,
          undefined,
          undefined,
          filteredInfo.superposability as string[],
        );
        break;
      case '局内词条':
        tableData = data.inGameEntries;
        columns = inGameColumns;
        tableData = filterData(
          tableData,
          searchKeyword,
          selectedInGameTypes,
          undefined,
          undefined,
          filteredInfo.superposability as string[],
        );
        // 默认隐藏未实装词条，勾选「显示未实装」后才展示
        if (!showNotImplemented) {
          tableData = tableData.filter((item) => !(item.tags || []).includes(NOT_IMPLEMENTED_TAG));
        }
        break;
      case '潜在能力':
        // 这 43 条都是已实装词条，没有「显示未实装」开关，也不需要隐藏逻辑
        tableData = data.inGamePotentialEntries;
        columns = potentialColumns;
        tableData = filterData(
          tableData,
          searchKeyword,
          selectedInGameTypes,
          undefined,
          undefined,
          filteredInfo.superposability as string[],
        );
        if (selectedPools.length > 0) {
          tableData = tableData.filter((entry) => (entry.pools ?? []).some((pool) => selectedPools.includes(pool)));
        }
        break;
      default:
        tableData = data.outsiderEntries;
        columns = outsiderColumns;
        tableData = filterData(
          tableData,
          searchKeyword,
          selectedTypes,
          selectedCharacter,
          undefined,
          filteredInfo.superposability as string[],
        );
    }

    return (
      <PagedTable
        columns={columns}
        dataSource={tableData}
        contextKey={paginationContext}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        rowKey="entry_id"
        onChange={handleTableChange}
        size="small"
        bordered
        loading={data.loading}
      />
    );
  };

  // 渲染强化类别表格
  const renderEnhancementTable = () => {
    const transformedData = transformEnhancementData(data.enhancementCategories);

    return (
      <PagedTable
        columns={createEnhancementColumns}
        dataSource={transformedData}
        contextKey={paginationContext}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        rowKey={(record) => `${record.category}-${record.skillType}`}
        size="small"
        bordered
        loading={data.loading}
      />
    );
  };

  // 渲染道具效果表格
  const renderItemEffectTable = () => {
    let tableData = data.itemEffects;

    // 为道具效果添加搜索过滤
    if (searchKeyword.trim()) {
      tableData = filterItemEffectData(tableData, searchKeyword, selectedItemEffectTypes);
    }

    // 为道具效果添加分类筛选
    if (selectedItemEffectTypes.length > 0) {
      tableData = filterItemEffectData(tableData, '', selectedItemEffectTypes); // 使用空字符串作为搜索关键词，只进行分类筛选
    }

    // 道具效果表格 footer
    const itemEffectFooter = () => (
      <div className="footer-text">
        <div>基础道具效果与单格数量按 Smithbox 导出的参数核对。道具升阶见「角色数据」中的「学者携物知识」。</div>
        <div>投掷物等的攻击力沿用参数基数 ×0.6 向下取整的展示口径。实战扣血还受目标防御与减伤影响。</div>
        <div>怨魂墓碑与辉剑结晶的缩略图根据游戏截图去底处理。辉剑结晶以大空洞的浅蓝晶簇示意。</div>
      </div>
    );

    return (
      <PagedTable
        columns={itemEffectColumns}
        dataSource={tableData}
        contextKey={paginationContext}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        rowKey="name"
        onChange={handleItemEffectTableChange}
        scroll={{ x: 600 }}
        size="small"
        bordered
        loading={data.loading}
        footer={itemEffectFooter}
      />
    );
  };

  const wieldingControl = (
    <Space wrap>
      <span>手标表示仅握持时生效</span>
      <Segmented
        aria-label="握持状态预览"
        options={['已握持', '未握持']}
        value={wieldingPreview}
        onChange={setWieldingPreview}
      />
    </Space>
  );

  // 渲染搜索和筛选器的函数
  const renderSearchAndFilter = (tabKey: string) => {
    // 「局内词条」和「潜在能力」共用同一套筛选控件，只有类型选项不同
    const isInGameEntriesTab = tabKey === '局内词条' || tabKey === '潜在能力';

    if (data.loading) {
      return (
        <div className="loading-container">
          <Spin spinning={true} />
        </div>
      );
    }

    if (tabKey !== activeEntryTab || tabKey === '强化类别词条适用范围') {
      return null;
    }

    if (tabKey === '道具效果') {
      return (
        <div className="filter-search-row">
          <div className="filter-search-content">
            {/* 左侧：搜索、多选、清除 */}
            <div className="filter-controls">
              <CustomSearch
                key={paginationReset}
                placeholder="搜索名称、效果或采集区域"
                value={searchKeyword}
                onChange={setSearchKeyword}
                className="custom-search-input"
                allowClear
              />
              <Select
                className="item-effect-type-select"
                mode="multiple"
                allowClear
                tagRender={tagRender}
                placeholder="按分类筛选"
                value={selectedItemEffectTypes}
                onChange={setSelectedItemEffectTypes}
                options={itemEffectTypeOptions}
                maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}...`}
              />
              <Button onClick={clearAll} type="default" size="medium">
                清除所有
              </Button>
            </div>
          </div>
        </div>
      );
    }

    if (tabKey === '护符词条') {
      return (
        <div className="filter-search-row">
          <div className="filter-search-content">
            <div className="filter-controls">
              <CustomSearch
                key={paginationReset}
                placeholder={`搜索 ${tabKey} 关键字`}
                value={searchKeyword}
                onChange={setSearchKeyword}
                className="custom-search-input"
                allowClear
              />
              <Select
                className="talisman-category-select"
                aria-label="按护符分类筛选"
                mode="multiple"
                allowClear
                popupMatchSelectWidth={false}
                classNames={{ popup: { root: 'hint-option-popup' } }}
                styles={{ popup: { root: { minWidth: 340 } } }}
                tagRender={(props) => tagRender(props, TALISMAN_CATEGORIES[props.value]?.color)}
                placeholder="按分类筛选"
                value={selectedTalismanCategories}
                onChange={setSelectedTalismanCategories}
                options={TALISMAN_CATEGORY_ORDER.map((value) => ({
                  value,
                  label: TALISMAN_CATEGORIES[value].label,
                  hint: TALISMAN_CATEGORIES[value].hint,
                }))}
                optionRender={(option) => <HintOption data={option.data} />}
                maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}...`}
              />
              <Button onClick={clearAll} type="default" size="medium">
                清除所有
              </Button>
            </div>
          </div>
        </div>
      );
    }

    if (tabKey === '局外词条') {
      return (
        <div className="filter-search-row">
          <div className="filter-search-content">
            {/* 左侧：搜索、多选、单选、清除 */}
            <div className="filter-controls">
              <CustomSearch
                key={paginationReset}
                placeholder={`搜索 ${tabKey} 关键字`}
                value={searchKeyword}
                onChange={setSearchKeyword}
                className="custom-search-input"
                allowClear
              />
              <Select
                className="outsider-type-select"
                mode="multiple"
                allowClear
                tagRender={tagRender}
                placeholder="按词条类型筛选"
                value={selectedTypes}
                onChange={setSelectedTypes}
                options={withNotImplemented(outsiderTypeOptions)}
                maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}...`}
              />
              <Select
                className="character-select"
                allowClear
                placeholder="按角色筛选"
                value={selectedCharacter || undefined}
                onChange={setSelectedCharacter}
                options={characterOptions}
                notFoundContent="暂无角色"
                showSearch={false}
              />
              <Checkbox checked={showNotImplemented} onChange={(e) => setShowNotImplemented(e.target.checked)}>
                显示未实装
              </Checkbox>
              <Button onClick={clearAll} type="default" size="medium">
                清除所有
              </Button>
            </div>
          </div>
        </div>
      );
    } else if (tabKey === '深夜模式局外词条') {
      return (
        <div className="filter-search-row">
          <div className="filter-search-content">
            {/* 左侧：搜索、多选、单选、清除 */}
            <div className="filter-controls">
              <CustomSearch
                key={paginationReset}
                placeholder={`搜索 ${tabKey} 关键字`}
                value={searchKeyword}
                onChange={setSearchKeyword}
                className="custom-search-input"
                allowClear
              />
              <Select
                className="deep-night-type-select"
                mode="multiple"
                allowClear
                tagRender={tagRender}
                placeholder="按词条类型筛选"
                value={selectedTypes}
                onChange={setSelectedTypes}
                options={withNotImplemented(deepNightTypeOptions)}
                maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}...`}
              />
              <Select
                className="character-select"
                allowClear
                placeholder="按角色筛选"
                value={selectedCharacter || undefined}
                onChange={setSelectedCharacter}
                options={characterOptions}
                notFoundContent="暂无角色"
                showSearch={false}
              />
              <Checkbox checked={showNotImplemented} onChange={(e) => setShowNotImplemented(e.target.checked)}>
                显示未实装
              </Checkbox>
              <Button onClick={clearAll} type="default" size="medium">
                清除所有
              </Button>
            </div>
          </div>
        </div>
      );
    } else if (tabKey === '深夜模式局内词条') {
      return (
        <div className="filter-search-row">
          <div className="filter-search-content">
            {/* 左侧：搜索、多选、清除 */}
            <div className="filter-controls">
              <CustomSearch
                key={paginationReset}
                placeholder={`搜索 ${tabKey} 关键字`}
                value={searchKeyword}
                onChange={setSearchKeyword}
                className="custom-search-input"
                allowClear
              />
              <Select
                className="deep-night-in-game-type-select"
                mode="multiple"
                allowClear
                tagRender={tagRender}
                placeholder="按词条类型筛选"
                value={selectedInGameTypes}
                onChange={setSelectedInGameTypes}
                options={inGameDeepNightTypeOptions}
                maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}...`}
              />
              <Checkbox
                checked={showNotImplemented}
                onChange={(e) => handleDeepNightInGameVisibilityChange(e.target.checked)}
              >
                显示未实装
              </Checkbox>
              <Button onClick={clearAll} type="default" size="medium">
                清除所有
              </Button>
            </div>
            {wieldingControl}
          </div>
        </div>
      );
    } else {
      return (
        <div className="search-container">
          <div className="filter-search-content">
            {/* 左侧：搜索、清除 */}
            <div className="filter-controls">
              <CustomSearch
                key={paginationReset}
                placeholder={`搜索 ${tabKey} 关键字`}
                value={searchKeyword}
                onChange={setSearchKeyword}
                className="custom-search-input"
                allowClear
              />
              {isInGameEntriesTab && (
                <Select
                  className="in-game-type-select"
                  mode="multiple"
                  allowClear
                  tagRender={tagRender}
                  placeholder="按词条类型筛选"
                  value={selectedInGameTypes}
                  onChange={setSelectedInGameTypes}
                  options={tabKey === '潜在能力' ? potentialAbilityTypeOptions : withNotImplemented(inGameTypeOptions)}
                  maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}...`}
                />
              )}
              {tabKey === '潜在能力' && (
                <Select
                  className="in-game-type-select"
                  mode="multiple"
                  allowClear
                  popupMatchSelectWidth={false}
                  classNames={{ popup: { root: 'hint-option-popup' } }}
                  styles={{ popup: { root: { minWidth: 340 } } }}
                  tagRender={tagRender}
                  placeholder="按出现池筛选"
                  value={selectedPools}
                  onChange={setSelectedPools}
                  options={Object.entries(POTENTIAL_POOL_TAGS).map(([value, meta]) => ({
                    value,
                    label: meta.label,
                    hint: meta.tip,
                  }))}
                  optionRender={(option) => <HintOption data={option.data} />}
                  maxTagPlaceholder={(omittedValues) => `+${omittedValues.length}...`}
                />
              )}
              {/* 「潜在能力」这 43 条都是已实装词条，不提供「显示未实装」开关 */}
              {tabKey === '局内词条' && (
                <Checkbox checked={showNotImplemented} onChange={(e) => setShowNotImplemented(e.target.checked)}>
                  显示未实装
                </Checkbox>
              )}
              <Button onClick={clearAll} type="default" size="medium">
                清除所有
              </Button>
            </div>
            {(tabKey === '局内词条' || tabKey === '潜在能力') && wieldingControl}
          </div>
        </div>
      );
    }
  };

  // 拆页后每个入口固定一个分段；未指定时按当前标签推断（保留旧行为）
  const activeScope = scope ?? scopeOfEntryTab(activeEntryTab);

  return (
    <div className="content-wrapper">
      <Tabs
        type="card"
        style={{
          marginTop: '8px',
        }}
        activeKey={activeEntryTab}
        onChange={onSubTabChange}
        items={[
          {
            key: '局外词条',
            label: '🌕 局外词条',
            children: (
              <div id="outsider-entries">
                {renderSearchAndFilter('局外词条')}
                {renderTableContent('局外词条')}
              </div>
            ),
          },
          {
            key: '局内词条',
            label: '🌖 局内词条',
            children: (
              <div id="in-game-entries">
                {renderSearchAndFilter('局内词条')}
                {renderTableContent('局内词条')}
              </div>
            ),
          },
          {
            key: '潜在能力',
            label: '🌖 局内-潜在能力',
            children: (
              <div id="in-game-potential-entries">
                {renderSearchAndFilter('潜在能力')}
                {renderTableContent('潜在能力')}
              </div>
            ),
          },
          {
            key: '护符词条',
            label: '🌗 护符词条',
            children: (
              <div id="talisman-entries">
                {renderSearchAndFilter('护符词条')}
                <TalismanEntriesTable
                  entries={data.talismanEntries}
                  keyword={searchKeyword}
                  categories={selectedTalismanCategories}
                  sort={sortedInfo}
                  onSortChange={setSortedInfo}
                  contextKey={paginationContext}
                  pageSize={pageSize}
                  onPageSizeChange={setPageSize}
                  loading={data.loading}
                  renderEntryName={renderEntryName}
                />
              </div>
            ),
          },
          {
            key: '强化类别词条适用范围',
            label: '🌘 强化类别词条适用范围',
            children: (
              <div id="enhancement-categories">
                {renderSearchAndFilter('强化类别词条适用范围')}
                {renderTableContent('强化类别词条适用范围')}
              </div>
            ),
          },
          {
            key: '道具效果',
            label: '🌒 道具/采集效果',
            children: (
              <div id="item-effects">
                {renderSearchAndFilter('道具效果')}
                {renderTableContent('道具效果')}
              </div>
            ),
          },
          {
            key: '深夜模式局外词条',
            label: '🌌 深夜模式-局外词条',
            children: (
              <div id="deep-night-entries">
                {renderSearchAndFilter('深夜模式局外词条')}
                {renderTableContent('深夜模式局外词条')}
              </div>
            ),
          },
          {
            key: '深夜模式局内词条',
            label: '🌌 深夜模式-局内词条',
            children: (
              <div id="deep-night-in-game-entries">
                {renderSearchAndFilter('深夜模式局内词条')}
                {renderTableContent('深夜模式局内词条')}
              </div>
            ),
          },
        ].filter((item) => ENTRY_TAB_SCOPE[String(item.key)] === activeScope)}
        className="custom-tabs"
      />
    </div>
  );
};

export default EntryDetailView;
