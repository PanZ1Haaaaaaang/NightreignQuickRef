import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Empty,
  Grid,
  Input,
  Segmented,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { EyeOutlined, InfoCircleOutlined, TableOutlined } from '@ant-design/icons';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import CustomPagination from '@/components/CustomPagination';
import { usePagination } from '@/hooks/usePagination';
import dropPoolsJson from '@/data/zh-CN/drop-pools.json';
import invaderAffixJson from '@/data/zh-CN/invader-affixes.json';
import type {
  DropGroup,
  DropOption,
  DropPoolsData,
  DropSegment,
  InvaderWeaponAffix,
  InvaderWeaponAffixData,
} from '@/types';
import { POTENTIAL_POOL_LABEL } from '@/config/potentialPoolConfig';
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
import styles from './dropPoolView.module.css';

const { Title, Text } = Typography;

const DATA = dropPoolsJson as unknown as DropPoolsData;
const INVADER_AFFIXES = invaderAffixJson as InvaderWeaponAffixData;
const PAGE_SIZE = 12;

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
  const [percent, kind, pool, note, detail, luck] = segment;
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
  const screens = Grid.useBreakpoint();
  // 窄屏时把「基池对照表」放到说明末尾：Alert 右上角放按钮会把标题挤成多行
  const narrow = screens.md === false;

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

  const basePoolButton = (
    <Button size="small" icon={<TableOutlined />} onClick={() => openBasePool()}>
      基池对照表
    </Button>
  );

  const discoveryButton = (
    <Button size="small" icon={<EyeOutlined />} onClick={() => setDiscoveryOpen(true)}>
      观察力 {discovery}
    </Button>
  );

  const alertActions = (
    <div className={styles.alertActions}>
      {basePoolButton}
      {discoveryButton}
    </div>
  );

  const modeSwitch = (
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
  );

  const potentialPools = (
    <>
      <Alert
        type="info"
        showIcon
        className={styles.intro}
        title="一颗「潜在能力球」（掉球）里有 2~3 个选项，玩家只能选一个；每个选项下是各槽位的权重占比"
        action={narrow ? undefined : alertActions}
        description={
          <div className={styles.introDesc}>
            <div>∘ 普通模式：据点 / 精英的普通掉落，选项数量 2~3 个。</div>
            <div>
              ∘
              深夜模式：普通据点通常沿用普通掉落，远古魔法师塔有专用深夜掉落。「变异」指红皮怪，选项数量不变、池子升级。
              「入侵」（灾域）会让要塞和教堂的球变成 3 个选项，首领使用入侵池。
            </div>
            <div>
              ∘ 深夜 · 入侵据点还会出现「黑夜入侵者」：大教堂、小型要塞固定单入侵者，其他据点均为双入侵者； 固定 2
              个选项 —— 选项 1 是它使用的武器（75% 原版 / 25% 诅咒版），选项 2 是通用掉落（75% 蓝武器池 / 25%
              紫武器池）。
            </div>
            <div>
              ∘ 槽位类型按解包物品表判定（武器 / 诅咒武器 / 潜在能力 / 遗物 / 护符 / 道具），鼠标移到选项上可看掉落 ID。
              潜在能力池：普通 buff 为蓝色、高级 buff 为紫色；5% 的道具槽是徘徊赐福（金色）；锻造石【2】为紫色。
              武器槽会标到具体池（12 个基池的名称、池 ID、条目数见「基池对照表」）；「窄」池 = 战灰可换的武器，
              悬停可看池内 75% 变体 / 25% 原版的构成。
            </div>
            <div>
              ∘ <EyeOutlined /> 标记 = 该槽位受「观察力」影响：观察力越高，该槽位权重越高（100 为原始权重）。
            </div>
            {narrow && (
              <div className={styles.introAction}>
                {basePoolButton}
                {discoveryButton}
              </div>
            )}
          </div>
        }
      />

      <div className={styles.filterBar}>
        <Space size={[16, 10]} wrap>
          <Space size={[8, 8]} wrap>
            <span className={styles.filterLabel}>模式</span>
            {modeSwitch}
          </Space>

          {mode === 'night' && (
            <Space size={[8, 8]} wrap>
              <span className={styles.filterLabel}>据点状态</span>
              <Segmented
                value={nightState}
                onChange={(value) => setNightState(value as NightState)}
                options={[
                  { label: '普通据点', value: 'normal' },
                  { label: '变异据点', value: 'mutation' },
                  { label: '入侵据点', value: 'invasion' },
                ]}
              />
            </Space>
          )}

          <Space size={[8, 8]} wrap>
            <span className={styles.filterLabel}>特殊地形</span>
            <Select
              allowClear
              placeholder="全部地形"
              style={{ width: 120 }}
              value={terrain}
              onChange={(value) => setTerrain((value as TerrainKey | undefined) ?? null)}
              options={TERRAIN_OPTIONS}
            />
          </Space>

          <Space size={[8, 8]} wrap>
            <span className={styles.filterLabel}>只看能出金</span>
            <Switch checked={goldOnly} onChange={setGoldOnly} />
          </Space>

          <Input.Search
            allowClear
            placeholder="搜索地形 / 敌人 / 掉落ID"
            style={{ width: 240, maxWidth: '100%' }}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </Space>
      </div>

      <div className={styles.resultInfo} id="drop-pool-result">
        共 {filtered.length} 颗球
        {keyword && ` · 搜索「${keyword}」`}
        {mode === 'night' && ` · 深夜 · ${stateLabel}据点`}
        {terrain && ` · ${TERRAIN_OPTIONS.find((option) => option.value === terrain)?.label ?? ''}`}
        {goldOnly && ' · 只看能出金'}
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

      <div className={styles.footnote}>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {DATA.meta.sourceNote} & 黑夜君临 掉落数据 by：Supuritto
        </Text>
      </div>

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
        activeKey={activeSubTab || 'potential-drops'}
        onChange={onSubTabChange}
        items={[
          { key: 'potential-drops', label: '潜在能力球', children: potentialPools },
          {
            key: 'chest-drops',
            label: '宝箱与拾取',
            children: (
              <ChestDropPools
                deepNight={mode === 'night'}
                modeAction={modeSwitch}
                discovery={discovery}
                discoveryAction={discoveryButton}
              />
            ),
          },
        ]}
      />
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
