import { useEffect, useMemo, useState } from 'react';
import { Button, Collapse, Empty, Flex, Input, Segmented, Select, Switch, Tabs, Tag, Tooltip, Typography } from 'antd';
import { EyeOutlined, InfoCircleOutlined, TableOutlined } from '@ant-design/icons';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import EntryStatusIcon from '@/components/common/EntryStatusIcon';
import CustomPagination from '@/components/CustomPagination';
import { usePagination } from '@/hooks/usePagination';
import chestDropPoolsJson from '@/data/zh-CN/chest-drop-pools.json';
import dropPoolsJson from '@/data/zh-CN/drop-pools.json';
import enemyDropPoolsJson from '@/data/zh-CN/enemy-drop-pools.json';
import invaderAffixJson from '@/data/zh-CN/invader-affixes.json';
import specialDropPoolsJson from '@/data/zh-CN/special-drop-pools.json';
import type {
  DropGroup,
  DropOption,
  DropPoolsData,
  DropSegment,
  InvaderWeaponAffix,
  InvaderWeaponAffixData,
} from '@/types';
import { POTENTIAL_POOL_LABEL } from '@/config/potentialPoolConfig';
import { CHEST_PICKUP_VIDEO_REFERENCES, EXTRA_POWER_MAP } from '@/config/dataSourceConfig';
import { TALISMAN_DROP_POOLS } from '@/config/talismanCategoryConfig';
import type { PageTabProps } from '@/config/navigationConfig';
import type { TerrainKey } from '@/config/terrainConfig';
import { TERRAIN_OPTIONS, terrainOf } from './terrainConfig';
import {
  adjustSegmentPercents,
  calcDiscovery,
  DEFAULT_DISCOVERY_SETUP,
  normalizeDiscoveryArcane,
  type DiscoverySetup,
} from './discoveryConfig';
import { BASE_POOL_KINDS, KIND_CLASS } from './poolKinds';
import BasePoolDrawer from './BasePoolDrawer';
import PotentialPoolDrawer from './PotentialPoolDrawer';
import TalismanPoolDrawer, { type TalismanPoolSelection } from './TalismanPoolDrawer';
import DiscoveryDrawer from './DiscoveryDrawer';
import ChestDropPools from './ChestDropPools';
import EnemyDropPools from './EnemyDropPools';
import SpecialDropPools from './SpecialDropPools';
import styles from './dropPoolView.module.css';

const { Link, Title, Text } = Typography;

const DATA = dropPoolsJson as unknown as DropPoolsData;
const INVADER_AFFIXES = invaderAffixJson as InvaderWeaponAffixData;
const PAGE_SIZE = 12;
const TERRAIN_FILTER_OPTIONS = [{ label: '全部地形', value: 'all' }, ...TERRAIN_OPTIONS];

const potentialNotes = (
  <ul className={styles.notesList}>
    <li>普通模式下，据点和精英掉落的潜在能力球有 2～3 个选项，玩家只能选一个。百分比是各槽位在该选项内的权重占比。</li>
    <li>
      深夜模式下，普通据点通常沿用普通掉落，远古魔法师塔有专用深夜掉落。变异据点的红皮怪选项数相同，奖池升级。入侵使要塞和教堂的球变为
      3 个选项，首领使用入侵奖池。
    </li>
    <li>
      深夜入侵据点还会出现黑夜入侵者。大教堂和小型要塞固定出现一名，其余据点出现两名。选项 1 是入侵者使用的武器（75%
      原版、25% 诅咒版），选项 2 是通用掉落（75% 蓝武器池、25% 紫武器池）。
    </li>
    <li>
      槽位类型按解包物品表划分为武器、诅咒武器、潜在能力、遗物、护符和道具。悬停在选项上可查看掉落
      ID。普通潜在能力池为蓝色，高级池为紫色。5% 的道具槽对应金色的徘徊赐福，锻造石【２】为紫色。 12
      个武器基池的名称、ID 和条目数可在「基池对照表」查看。「窄」表示战灰可换池，悬停可查看池内 75% 变体和 25%
      原版的构成。
    </li>
    <li>
      <EyeOutlined aria-hidden /> 表示该槽位权重随观察力提高。观察力 100 对应原始权重。
    </li>
  </ul>
);

const chestNotes = (
  <ul className={styles.notesList}>
    <li>卡片按当前观察力显示单个宝箱、白点、补给箱或石棺至少掉落一次该物品的概率。</li>
    <li>尸体白点收录已核对的石剑钥匙、金色武器和细绳来源。摸金点位可参照下方的视频。</li>
    <li>细绳只在宁姆韦德掉落，概率不受观察力影响。消耗一根细绳可打开主城附近的隐藏石门，拾取三个牺牲细枝。</li>
    <li>大空洞没有细绳和隐藏石门。火山口地形覆盖了原本的石门位置，因此整个火山口对局的细绳掉落概率为 0%。</li>
    <li>深夜的红色武器概率包含诅咒盾牌。详情按所选模式列出每一抽及对应的奖池 ID。</li>
    <li>深度 3 起，隐藏夜王或地图信息缺失的对局中，部分宝箱和白点可能改为掉落潜在能力球。点位见下方地图。</li>
  </ul>
);

const enemyNotes = (
  <ul className={styles.notesList}>
    <li>每组装备和空抽属于同一次抽取。标明件数的多抽分别结算。切换观察力可查看原始概率和换算结果。</li>
    <li>卡片底部显示未变异奖池 ID。深夜中，可展开「变异掉落」查看该敌人的专用奖池。</li>
    <li>
      通用变异奖池必出一件诅咒武器。「变异抽中诅咒池」是抽中通用红武池的概率。例如失乡骑士（剑盾）的固定掉落是蓝色大剑和白色戟，变异后仍可从通用池抽到其他红武。
    </li>
    <li>
      通用红武池收录紫武的红色版本。「有红色版」表示可以从这个池抽到同名红武。比如奥陶琵斯的大剑，熔炉骑士的固定池使用紫武
      ID，通用红武池使用该武器的红色版 ID。
    </li>
    <li>
      诅咒版带两条正面词条和一条负面词条。武器带诅咒时可以保留蓝色或紫色品质。红武的品质介于紫武和金武之间，且必带诅咒。
    </li>
  </ul>
);

const specialNotes = (
  <ul className={styles.notesList}>
    <li>每组并排的百分比是同一次抽取的槽位概率。石像的通用装备池也含圣印记。</li>
    <li>
      <EyeOutlined aria-hidden /> 表示该槽位的权重受观察力影响。箭头后是按当前观察力重新计算的概率。
    </li>
    <li>断尾的两次道具抽取使用同一个池。观察力影响第二次抽取是否出货，池内道具的相对权重固定。</li>
  </ul>
);

const dropPoolNotes = {
  'potential-drops': {
    label: '潜在能力球说明',
    notes: potentialNotes,
    sourceNote: DATA.meta.sourceNote,
    params: 'ItemLotParam_enemy、ItemLotParam_map、ItemTableParam',
  },
  'chest-drops': {
    label: '宝箱与拾取说明',
    notes: chestNotes,
    sourceNote: chestDropPoolsJson.meta.sourceNote,
    params: 'ItemLotParam_map、ItemLotParam_enemy、ItemTableParam、地图 MSB',
  },
  'enemy-drops': {
    label: '敌人掉落说明',
    notes: enemyNotes,
    sourceNote: enemyDropPoolsJson.meta.sourceNote,
    params: 'NpcParam、ItemLotParam_enemy、EquipParamWeapon、ItemTableParam、地图 MSB',
  },
  'special-drops': {
    label: '特殊掉落说明',
    notes: specialNotes,
    sourceNote: specialDropPoolsJson.meta.sourceNote,
    params: 'ItemLotParam_map、ItemLotParam_enemy、ItemTableParam、NpcParam、地图 MSB',
  },
};

/** 深夜模式下据点的三种状态（变异 / 入侵可分别对应 +10 / +50 两套掉落） */
type NightState = 'normal' | 'mutation' | 'invasion';

const kindLabel = (kind: string) => DATA.meta.kinds[kind as keyof typeof DATA.meta.kinds] ?? kind;

/**
 * 当前状态下这颗球实际展示的选项：
 * - 普通模式：普通掉落
 * - 深夜 · 普通据点：优先使用深夜专用掉落，否则沿用普通掉落
 * - 深夜 · 变异据点：+10 那套（选项数不变，池子升级）
 * - 深夜 · 入侵据点：+50 那套（要塞 / 教堂变成 3 个选项，boss 只用这套池）
 */
const optionsOf = (group: DropGroup, nightMode: boolean, nightState: NightState) => {
  if (nightMode) {
    if (nightState === 'normal' && group.deepNightOptions?.length) return group.deepNightOptions;
    if (nightState === 'mutation' && group.mutationOptions?.length) return group.mutationOptions;
    if (nightState === 'invasion' && group.invasionOptions?.length) return group.invasionOptions;
  }
  return group.options;
};

const hasState = (group: DropGroup, nightState: NightState) => {
  if (nightState === 'mutation') return Boolean(group.mutationOptions?.length);
  if (nightState === 'invasion') return Boolean(group.invasionOptions?.length);
  return true;
};

/** 当前展示的选项里是否能出金，包括金武器池及单件金武。 */
const hasGoldDrop = (options: DropOption[]) =>
  options.some((option) =>
    option.segments.some(([, kind]) => kind === 'goldWeapon' || kind === 'goldChar' || kind === 'goldWeaponItem'),
  );

/**
 * 单个槽位：百分比 + 掉落类型
 * buff 段使用「局内-潜在能力」的词条池标签（buff / 紫buff / 特殊buff池…），
 * 普通池蓝色、其余紫色；徘徊赐福金色；锻造石【2】紫色。
 * 第四项 note：元素变体（出血 / 冻伤 / 火焰…）、护符分类、特殊效果名等；detail 只放池内拆分。
 * 12 个基池的槽位可点击：打开「基池对照表」并高亮对应行；
 * buff 槽位可点击：打开「潜在能力池明细」，词条数据按需懒加载。
 * 第六项 luck：带「观察力」小标记，表示该槽位权重随观察力提升。
 * 第七项 statusIconId：直接显示的具体效果的状态图标。
 */
const SegmentChip: React.FC<{
  segment: DropSegment;
  /** 观察力模拟开启时该槽位换算后的权重（%），与原始值相同则不显示 */
  adjustedPercent?: number;
  onPoolClick?: (kind: string) => void;
  onBuffClick?: (pool: string) => void;
  onTalismanPoolClick?: (pool: TalismanPoolSelection) => void;
  /** 入侵者武器：该武器的词条概率（只在「选项 1」的武器槽位上带） */
  affixes?: InvaderWeaponAffix[];
  /** 词条池 ID（AttachEffectTableParam），显示在 tooltip 里便于核对 */
  affixPoolId?: string;
}> = ({ segment, adjustedPercent, onPoolClick, onBuffClick, onTalismanPoolClick, affixes, affixPoolId }) => {
  const [percent, kind, pool, note, detail, luck, statusIconId] = segment;
  let label = kindLabel(kind);
  let className = KIND_CLASS[kind] ?? '';

  if (kind === 'buff') {
    if (pool) {
      label = POTENTIAL_POOL_LABEL[pool] ?? label;
      className = pool === 'normal' ? styles.kindBuff : styles.kindBuffPurple;
    }
  } else if (kind === 'wending') {
    label = DATA.meta.kinds.wending ?? '徘徊赐福';
    className = styles.kindWending;
  } else if (kind === 'redWeaponItem') {
    label = note ? `${note}（诅咒）` : kindLabel(kind);
    className = KIND_CLASS[kind] ?? '';
  } else if (
    (kind === 'specialBuff' || kind === 'weaponItem' || kind === 'goldWeaponItem' || kind === 'goods') &&
    note
  ) {
    label = note;
  } else if (kind === 'accessory' && note) {
    label = `护符池（${note}）`;
  }

  const canOpenBasePool = BASE_POOL_KINDS.has(kind) && Boolean(onPoolClick);
  const canOpenBuff = kind === 'buff' && pool && onBuffClick;
  const talismanPoolName = kind === 'accessory' ? TALISMAN_DROP_POOLS.find((name) => name === note) : undefined;
  const canOpenTalismanPool = talismanPoolName && onTalismanPoolClick;
  const openPool = canOpenBasePool
    ? () => onPoolClick?.(kind)
    : canOpenBuff
      ? () => onBuffClick(pool)
      : canOpenTalismanPool
        ? () => onTalismanPoolClick({ name: talismanPoolName, percent: adjustedPercent ?? percent, detail })
        : undefined;
  const chipClass = `${styles.segment} ${className}`;
  const detailText = kind === 'flameWeapon' && detail ? `可能的武器：${detail}` : detail;
  const luckHint = luck ? '受观察力影响：观察力越高，该槽位权重越高' : undefined;
  const description = [detailText, luckHint].filter(Boolean).join(' ') || undefined;

  const chipContent = (
    <>
      <b className={styles.percent}>{percent}%</b>
      {adjustedPercent !== undefined && adjustedPercent !== percent ? (
        <span className={adjustedPercent > percent ? styles.percentUp : styles.percentDown}>→{adjustedPercent}%</span>
      ) : null}
      {statusIconId !== undefined && <EntryStatusIcon iconId={statusIconId} size={16} />}
      <span>{label}</span>
      {affixes && affixes.length > 0 ? <InfoCircleOutlined className={styles.affixIcon} /> : null}
      {luck ? <EyeOutlined className={styles.luckIcon} /> : null}
    </>
  );
  const chip = openPool ? (
    <button
      type="button"
      className={`${chipClass} ${styles.clickable}`}
      aria-haspopup="dialog"
      aria-description={description}
      onClick={openPool}
    >
      {chipContent}
    </button>
  ) : (
    <span className={chipClass}>{chipContent}</span>
  );

  const clickHint = canOpenBasePool
    ? '点击查看基池对照表'
    : canOpenBuff
      ? '点击查看该池可能的词条'
      : canOpenTalismanPool
        ? '点击查看该池可能掉落的护符'
        : null;
  const tooltip =
    detailText || clickHint || luck || (affixes && affixes.length > 0) ? (
      <div className={styles.tipBox}>
        {detailText && <div>{detailText}</div>}
        {clickHint && <div className={styles.tipHint}>{clickHint}</div>}
        {luckHint && <div className={styles.tipHint}>{luckHint}</div>}
        {affixes && affixes.length > 0 ? (
          <div>
            <div className={styles.tipHint}>
              {kind === 'redWeaponItem'
                ? `诅咒版：2 条正面词条 + 1 条负面，正面词条取自下表`
                : `原版：随机 1 条词条（池 ${affixPoolId}），各词条权重如下`}
            </div>
            <ul className={styles.affixList}>
              {affixes.map((affix) => (
                <li key={affix.id}>
                  <span>{affix.name}</span>
                  <b>{affix.percent}%</b>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    ) : null;

  if (tooltip) {
    return (
      <Tooltip
        title={tooltip}
        placement="bottom"
        // 抽屉关闭后会将焦点还给按钮，提示仅由悬停触发。
        trigger="hover"
        mouseEnterDelay={0.2}
        // 词条概率的列表用更宽的 tooltip，避免长词条名换行
        classNames={affixes && affixes.length > 0 ? { root: styles.affixTip } : undefined}
      >
        {openPool ? chip : <span className={styles.noteHover}>{chip}</span>}
      </Tooltip>
    );
  }
  return chip;
};

const DropCard: React.FC<{
  group: DropGroup;
  nightMode: boolean;
  nightState: NightState;
  onPoolClick?: (kind: string) => void;
  onBuffClick?: (pool: string) => void;
  onTalismanPoolClick: (pool: TalismanPoolSelection) => void;
  /** 观察力模拟：换算后的槽位权重，100 时不做换算 */
  discovery: number;
}> = ({ group, nightMode, nightState, onPoolClick, onBuffClick, onTalismanPoolClick, discovery }) => {
  const options = optionsOf(group, nightMode, nightState);
  const titleName = group.names[0] ?? '未命名';
  const otherNames = group.names.slice(1);
  const showMutation = nightMode && nightState === 'mutation';
  const showInvasion = nightMode && nightState === 'invasion';

  // 入侵者球的第二个名字是使用的武器，取「的」之前的渡夜者名。
  const invaderOwner = group.invader ? group.names[1]?.split('的')[0] : undefined;
  const invaderAffix = invaderOwner ? INVADER_AFFIXES.byCharacter[invaderOwner] : undefined;

  return (
    <div
      className={styles.card}
      data-drop-id={group.id}
      data-night={nightMode ? '1' : '0'}
      data-state={nightMode ? nightState : 'normal'}
    >
      <div className={styles.cardHead}>
        <span className={styles.primary}>
          {invaderOwner ? <CharacterAvatar name={invaderOwner} label={titleName} size={18} /> : titleName}
        </span>
        <span className={styles.tags}>
          {showMutation && <Tag color="volcano">变异</Tag>}
          {showInvasion && !group.invader && <Tag color="red">入侵</Tag>}
          {group.invader && <Tag color="purple">黑夜入侵者</Tag>}
        </span>
      </div>

      {otherNames.length > 0 && (
        <div className={styles.names}>
          {otherNames.map((name) => (
            <Tag key={name} className={styles.nameTag}>
              {name}
            </Tag>
          ))}
        </div>
      )}

      <div className={styles.options}>
        {options.map((option, index) => {
          const adjusted = adjustSegmentPercents(option.segments, discovery);
          return (
            <div key={option.id} className={styles.option} data-option-id={option.id}>
              <Tooltip title={String(option.id)} placement="top" mouseEnterDelay={0.2}>
                <span className={styles.optionLabel}>选项 {index + 1}</span>
              </Tooltip>
              <div className={styles.segments}>
                {option.segments.map((segment, segmentIndex) => (
                  <SegmentChip
                    key={segmentIndex}
                    segment={segment}
                    adjustedPercent={adjusted[segmentIndex]}
                    onPoolClick={onPoolClick}
                    onBuffClick={onBuffClick}
                    onTalismanPoolClick={onTalismanPoolClick}
                    // 只有第 1 个选项里、入侵者使用的那把武器才带词条概率
                    affixes={
                      index === 0 && (segment[1] === 'weaponItem' || segment[1] === 'redWeaponItem')
                        ? invaderAffix?.affixes
                        : undefined
                    }
                    affixPoolId={
                      index === 0 && (segment[1] === 'weaponItem' || segment[1] === 'redWeaponItem')
                        ? invaderAffix?.poolId
                        : undefined
                    }
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DropPoolView = ({ activeSubTab, onSubTabChange }: PageTabProps) => {
  const activeTab = activeSubTab || 'potential-drops';
  const footnote = dropPoolNotes[activeTab as keyof typeof dropPoolNotes] ?? dropPoolNotes['potential-drops'];
  const isSpecialTab = activeTab === 'special-drops';
  const [mode, setMode] = useState<'normal' | 'night'>('normal');
  const [nightState, setNightState] = useState<NightState>('normal');
  const [keyword, setKeyword] = useState('');
  const [terrain, setTerrain] = useState<TerrainKey | null>(null);
  const [goldOnly, setGoldOnly] = useState(false);
  const [basePoolOpen, setBasePoolOpen] = useState(false);
  /** 从卡片槽位点进来时要高亮的基池 kind；从按钮打开则为 null */
  const [basePoolKind, setBasePoolKind] = useState<string | null>(null);
  /** 潜在能力池明细：当前池 key（normal / purple / …） */
  const [buffOpen, setBuffOpen] = useState(false);
  const [buffPool, setBuffPool] = useState<string | null>(null);
  const [talismanPool, setTalismanPool] = useState<{ open: boolean; selection?: TalismanPoolSelection }>({
    open: false,
  });
  /** 观察力模拟：来源选择 + 换算后的观察力 */
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [discoverySetup, setDiscoverySetup] = useState<DiscoverySetup>(() => {
    try {
      const raw = localStorage.getItem('nightreign-discovery-setup');
      if (raw) {
        const saved = JSON.parse(raw) as Partial<DiscoverySetup> | null;
        return { ...DEFAULT_DISCOVERY_SETUP, ...saved, arcane: normalizeDiscoveryArcane(saved?.arcane) };
      }
    } catch {
      // 本地存档损坏时退回默认值
    }
    return DEFAULT_DISCOVERY_SETUP;
  });
  const discovery = calcDiscovery(discoverySetup);

  useEffect(() => {
    try {
      localStorage.setItem('nightreign-discovery-setup', JSON.stringify(discoverySetup));
    } catch {
      // 无痕模式写不进去也不影响使用
    }
  }, [discoverySetup]);
  const openBasePool = (kind?: string) => {
    setBasePoolKind(kind ?? null);
    setBasePoolOpen(true);
  };

  /** buff 槽位：打开潜在能力池明细（词条 JSON 在抽屉里懒加载） */
  const openBuffPool = (pool: string) => {
    setBuffPool(pool);
    setBuffOpen(true);
  };

  const search = keyword.trim().toLowerCase();
  const filtered = useMemo(() => {
    const night = mode === 'night';
    return DATA.groups.filter((group) => {
      // 黑夜入侵者：只在「深夜 · 入侵据点」出现
      if (group.invader) {
        if (!night || nightState !== 'invasion') return false;
      } else if (night && !hasState(group, nightState)) {
        // 变异 / 入侵只列出确实有这套掉落的据点
        return false;
      }
      // 特殊地形（火山 / 山顶 / 隐城 / 大空洞）
      if (terrain && terrainOf(group) !== terrain) return false;
      const options = optionsOf(group, night, nightState);
      // 只看能出金：当前展示的选项里有任意金武器来源
      if (goldOnly && !hasGoldDrop(options)) return false;
      if (search) {
        const ids = options.map((option) => String(option.id));
        const matched =
          ids.some((id) => id.includes(search)) || group.names.some((name) => name.toLowerCase().includes(search));
        if (!matched) return false;
      }
      return true;
    });
  }, [mode, nightState, search, terrain, goldOnly]);

  const { currentPage, showPagination, onPageChange } = usePagination(
    filtered.length,
    PAGE_SIZE,
    JSON.stringify([mode, nightState, search, terrain, goldOnly]),
    PAGE_SIZE + 1,
  );
  const pageGroups = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const stateLabel = DATA.meta.states[nightState] ?? '';

  const sharedFilters = (
    <Flex wrap align="center" gap="middle" role="group" aria-label="掉落池筛选" className={styles.filterBar}>
      {!isSpecialTab && (
        <>
          <Segmented<'normal' | 'night'>
            aria-label="游戏模式"
            value={mode}
            onChange={(value) => {
              setMode(value);
              setNightState('normal');
            }}
            options={[
              { label: '普通', value: 'normal' },
              { label: '深夜', value: 'night' },
            ]}
          />
          <Select<TerrainKey | 'all'>
            aria-label="按特殊地形筛选"
            value={terrain ?? 'all'}
            allowClear={terrain !== null}
            onChange={(value) => setTerrain(value === 'all' ? null : (value ?? null))}
            options={TERRAIN_FILTER_OPTIONS}
            style={{ width: 124 }}
          />
          <Flex align="center" gap="small">
            <Switch
              id="drop-pool-gold-only"
              aria-label="只看出金"
              size="small"
              checked={goldOnly}
              onChange={setGoldOnly}
            />
            <label htmlFor="drop-pool-gold-only">只看出金</label>
          </Flex>
        </>
      )}
      <Button icon={<EyeOutlined />} onClick={() => setDiscoveryOpen(true)}>
        观察力 {discovery}
      </Button>
    </Flex>
  );

  const potentialPools = (
    <>
      <Flex wrap align="center" gap="small" className={styles.potentialFilters}>
        {mode === 'night' && (
          <Segmented<NightState>
            aria-label="据点状态"
            value={nightState}
            onChange={setNightState}
            options={[
              { label: '普通据点', value: 'normal' },
              { label: '变异据点', value: 'mutation' },
              { label: '入侵据点', value: 'invasion' },
            ]}
          />
        )}
        <Input.Search
          allowClear
          placeholder="搜索地形 / 敌人 / 掉落ID"
          style={{ width: 240, maxWidth: '100%' }}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Button icon={<TableOutlined />} onClick={() => openBasePool()}>
          基池对照表
        </Button>
      </Flex>

      <div className={styles.resultInfo} id="drop-pool-result">
        共 {filtered.length} 颗球
        {keyword && ` · 搜索「${keyword}」`}
        {mode === 'night' && ` · 深夜 · ${stateLabel}据点`}
        {terrain && ` · ${TERRAIN_OPTIONS.find((option) => option.value === terrain)?.label ?? ''}`}
        {goldOnly && ' · 只看出金'}
      </div>

      {filtered.length === 0 ? (
        <Empty description="没有匹配的掉落" />
      ) : (
        <>
          <div className={styles.grid} id="drop-pool-grid">
            {pageGroups.map((group) => (
              <DropCard
                key={group.id}
                group={group}
                nightMode={mode === 'night'}
                nightState={nightState}
                onPoolClick={openBasePool}
                onBuffClick={openBuffPool}
                onTalismanPoolClick={(selection) => setTalismanPool({ open: true, selection })}
                discovery={discovery}
              />
            ))}
          </div>
          {showPagination && (
            <CustomPagination
              currentPage={currentPage}
              pageSize={PAGE_SIZE}
              totalItems={filtered.length}
              onPageChange={onPageChange}
              itemUnit="颗球"
              ariaLabel="掉落池分页"
            />
          )}
        </>
      )}

      <BasePoolDrawer
        open={basePoolOpen}
        onClose={() => setBasePoolOpen(false)}
        basePools={DATA.meta.basePools}
        kinds={DATA.meta.kinds}
        focusKind={basePoolKind}
      />

      <PotentialPoolDrawer open={buffOpen} onClose={() => setBuffOpen(false)} poolKey={buffPool} />

      <TalismanPoolDrawer {...talismanPool} onClose={() => setTalismanPool((pool) => ({ ...pool, open: false }))} />
    </>
  );

  return (
    <div className="content-wrapper" id="drop-pool-top">
      <Title level={3} className={styles.title}>
        🎁 掉落池
      </Title>
      <Tabs
        type="card"
        activeKey={activeTab}
        onChange={onSubTabChange}
        renderTabBar={(props, DefaultTabBar) => (
          <>
            <DefaultTabBar {...props} />
            {sharedFilters}
          </>
        )}
        items={[
          { key: 'potential-drops', label: '潜在能力球', children: potentialPools },
          {
            key: 'chest-drops',
            label: '宝箱与拾取',
            children: (
              <ChestDropPools
                deepNight={mode === 'night'}
                discovery={discovery}
                terrain={terrain}
                goldOnly={goldOnly}
              />
            ),
          },
          {
            key: 'enemy-drops',
            label: '敌人掉落',
            children: (
              <EnemyDropPools
                deepNight={mode === 'night'}
                discovery={discovery}
                terrain={terrain}
                goldOnly={goldOnly}
              />
            ),
          },
          { key: 'special-drops', label: '特殊掉落', children: <SpecialDropPools discovery={discovery} /> },
        ]}
      />
      <Flex vertical gap="small" className={styles.footnote}>
        <Collapse
          key={activeTab}
          size="small"
          items={[
            {
              key: 'help',
              label: footnote.label,
              children: (
                <>
                  {footnote.notes}
                  <Text type="secondary" className={styles.sourceDetails}>
                    {footnote.sourceNote}
                  </Text>
                </>
              ),
            },
          ]}
        />
        <Flex wrap gap="small" className={styles.sourceDetails}>
          <Text type="secondary">数据来源 · Smithbox 2.2.6（{footnote.params}）</Text>
          {activeTab === 'potential-drops' && <Text type="secondary">黑夜君临掉落数据 · Supuritto</Text>}
          {!isSpecialTab && (
            <Link href={EXTRA_POWER_MAP.url} target="_blank" rel="noreferrer">
              {EXTRA_POWER_MAP.title}
            </Link>
          )}
        </Flex>
        {activeTab === 'chest-drops' && (
          <Flex wrap gap="small" className={styles.sourceDetails}>
            <Text type="secondary">摸金点位视频</Text>
            {CHEST_PICKUP_VIDEO_REFERENCES.map(({ shortTitle, url }) => (
              <Link key={url} href={url} target="_blank" rel="noreferrer">
                {shortTitle}
              </Link>
            ))}
          </Flex>
        )}
      </Flex>
      <DiscoveryDrawer
        open={discoveryOpen}
        onClose={() => setDiscoveryOpen(false)}
        setup={discoverySetup}
        onChange={setDiscoverySetup}
      />
    </div>
  );
};

export default DropPoolView;
