import { Fragment, lazy, Suspense, useMemo, useState } from 'react';
import { Button, Checkbox, Collapse, Grid, Segmented, Select, Spin } from 'antd';
import type { TableColumnsType } from 'antd';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import FilterBar from '@/components/common/FilterBar';
import PagedTable from '@/components/common/PagedTable';
import SkillLabel from '@/components/common/SkillLabel';
import WeaponName from '@/components/common/WeaponName';
import { RESCUE_REFERENCES } from '@/config/dataSourceConfig';
import { NIGHTREIGN_VERSION } from '@/config/versionConfig';
import {
  baseGroups,
  catalystBase,
  claw,
  rescue,
  skillRows,
  skillWeapons,
  spellRows,
  tiers,
  weaponLabel,
  weaponOptions,
  weaponRows,
  weaponTypes,
  weaponsById,
} from './rescue';
import type { RescueRow } from './rescue';
import { rescueResultColumns } from './rescueResultColumns';
import styles from './rescueView.module.css';

const NightfarerRescue = lazy(() => import('./NightfarerRescue'));
const categories = [
  { label: '武器动作', value: 'weapon' },
  { label: '战技', value: 'skill' },
  { label: '魔法与祷告', value: 'spell' },
  { label: '渡夜者与道具', value: 'nightfarer' },
];
const skillOptions = weaponOptions.filter((w) => skillWeapons.has(w.value));
const typeOptions = weaponTypes.map(({ value, name }) => ({ value, label: name }));

function NearDeath() {
  return (
    <section className={styles.summary}>
      <h3>
        濒死量表 <span>三人模式 · 三倒是一倒的 {tiers[2].target / tiers[0].target} 倍</span>
      </h3>
      <div className={styles.tiers}>
        {tiers.map(({ name, target, blocks }) => (
          <div className={styles.tier} key={name}>
            <span className={styles.gauge} aria-hidden="true" data-blocks={blocks} />
            <div>
              <strong>{name}</strong>
              <div>
                <b>{target}</b> 点
              </div>
              <span>
                {blocks} 格 × {target / blocks} 点
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className={styles.rules}>
        <div>
          <strong>倒地惩罚</strong>救起后短时间内再倒，量表增加一格，最多三格。每连续存活 <b>3 分钟</b>
          ，惩罚减一档。触碰赐福会清空惩罚，下次从一倒开始。
        </div>
        <div>
          <strong>救援中断</strong>攻击倒地队友可削减量表，清空即可救起。连续 <b>{rescue.delay} 秒</b>
          未受到救援，量表开始回填，倒地档位越高，回填越快。
        </div>
        <div>
          <strong>救援时限</strong>白天探索时有 <b>{rescue.duration} 秒</b>
          救援时间，救援期间倒计时暂停。守夜强敌和夜王战中没有这项倒计时。
        </div>
      </div>
    </section>
  );
}

function Breakdown({ row }: { row: RescueRow }) {
  const multipleSources = row.sources && row.sources.length > 1;
  return (
    <div className={styles.breakdown}>
      {row.hits.map((hit, i) => (
        <div key={i}>
          <b>{row.hits.length > 1 && (row.skill?.id === 4080 ? ['弹体', '爆炸'][i] : `第 ${i + 1} 段`)}</b> {row.base} ×{' '}
          {hit.rate}% → {hit.points} 点{hit.fixed ? `，另有固定值 ${hit.fixed}，两者如何合算待核实` : null}
          {!multipleSources && <span>AtkParam_Pc · {hit.id}</span>}
        </div>
      ))}
      {!!row.alternatives?.length && <div>同倍率的其他攻击行 {row.alternatives.join('、')}，未重复累加。</div>}
      {row.hits.length > 1 && (
        <div>
          逐段取整后合计 {row.hits.map((h) => h.points).join(' + ')} = {row.total} 点。只命中部分时，仅计算命中段。
        </div>
      )}
      {multipleSources
        ? row.sources?.map(({ ids, weapons }) => (
            <div className={styles.source} key={ids.join('-')}>
              <code>AtkParam_Pc · {ids.join(' + ')}</code>
              {weapons.map(weaponLabel).join('、')}
            </div>
          ))
        : row.weapons && (
            <div>
              适用武器（{row.weapons.length}） {row.weapons.map(weaponLabel).join('、')}
            </div>
          )}
    </div>
  );
}

function rescueColumns(compact: boolean, showSkillWeapons: boolean): TableColumnsType<RescueRow> {
  const action: TableColumnsType<RescueRow>[number] = {
    title: compact ? '动作' : '动作 / 命中段',
    key: 'action',
    render: (_, row) => (
      <div className={styles.action}>
        {row.skill && <SkillLabel paramId={row.skill.id}>{row.skill.name}</SkillLabel>}
        <span>{row.name}</span>
        {row.differs && row.weapons && (
          <span className={styles.applies}>
            {row.weapons.length <= 3
              ? row.weapons.map(weaponLabel).join('、')
              : `${weaponLabel(row.weapons[0])}等 ${row.weapons.length} 把`}
          </span>
        )}
        {showSkillWeapons && row.weapons && (
          <span>
            {weaponLabel(row.weapons[0])}
            {row.weapons.length > 1 && `等 ${row.weapons.length} 把`}
          </span>
        )}
      </div>
    ),
  };
  const results = rescueResultColumns<RescueRow>(compact);
  if (compact) return [action, ...results];
  return [
    action,
    {
      title: '基础值',
      dataIndex: 'base',
      align: 'center',
      width: 84,
      sorter: (a, b) => a.base - b.base,
    },
    {
      title: '救人倍率',
      key: 'rate',
      align: 'center',
      width: 155,
      render: (_, row) => row.hits.map((h) => h.rate + '%').join(' + '),
    },
    ...results,
  ];
}

function Notes() {
  return (
    <>
      <Collapse
        size="small"
        items={[
          {
            key: 'bases',
            label: '武器基础救人值速查',
            children: (
              <dl className={styles.bases}>
                {baseGroups.map(({ base, names }) => (
                  <Fragment key={base}>
                    <dt>{base}</dt>
                    <dd>
                      {names}
                      {base === claw.base && (
                        <>
                          、<WeaponName name={claw.name} />
                        </>
                      )}
                    </dd>
                  </Fragment>
                ))}
              </dl>
            ),
          },
          {
            key: 'notes',
            label: '计算方法与数据范围',
            children: (
              <div className={styles.notes}>
                <p>
                  武器动作、战技和法术的每段救人值取「基础值 ×
                  救人倍率」的整数部分，再将命中段相加。满量表所需次数按量表总值除以本行救人值、向上取整。连击中的某一击按该击重复命中估算，不包含前置动作或量表回填。
                </p>
                <p>
                  例如海摩炮弹不蓄力时，弹体与爆炸分别为 14 × 469% = 65.66，各取 65 点。两段都命中为 130
                  点，只有爆炸命中为 65 点。法术弹数与实际命中数可能不同。
                </p>
                <p>
                  普通武器动作按计算器的「武器」和「模组」工作表关联当前攻击行。双手各持分左右手计算，弩与弩炮按普通弹药单发计算。战技汇总各品质、质变和特殊掉落中的可用武器，具体获取条件请查武器面板。参考和候选攻击行的触发条件待核实，不能直接相加。
                </p>
                <p>
                  濒死量表取自 GameSystemCommonParam，三档回填参数依次为 {tiers.map((t) => t.decay + '%').join('、')}
                  。三倒回填速度的资料与参数直接折算结果不同，实际每秒回填量待实测。双人模式另有差异，表中次数仅供三人模式参考。
                </p>
                <p>
                  渡夜者与道具的救人值取自{' '}
                  <a href="?page=characters&section=nightfarer-skills">渡夜者能力 / 技艺 / 绝招</a> 和{' '}
                  <a href="?page=characters&section=scholar-knowledge">学者携物知识</a>
                  ，按表中分段计算。已知能救助队友但点数待实测的效果仅展示触发条件，不估算救起次数。
                </p>
              </div>
            ),
          },
        ]}
      />
      <footer className={styles.sources}>
        <div>
          Smithbox · Reg Ver. {NIGHTREIGN_VERSION.regulationVersion} · GameSystemCommonParam / EquipParamWeapon /
          AtkParam_Pc / Magic / Bullet / BehaviorParam_PC / SpEffectParam
        </div>
        <div>动作对应与取整参考虚空蛋黄酱《黑夜君临 n合一计算器 v1.03.3》</div>
        <div>
          {RESCUE_REFERENCES.map(({ title, url }) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              {title}
            </a>
          ))}
        </div>
      </footer>
    </>
  );
}

export default function RescueView() {
  const { md } = Grid.useBreakpoint();
  const [mode, setMode] = useState('weapon');
  const [weaponType, setWeaponType] = useState(5);
  const [weaponId, setWeaponId] = useState<number>();
  const [searchingWeapons, setSearchingWeapons] = useState(false);
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [skillWeapon, setSkillWeapon] = useState<number>();
  const [special, setSpecial] = useState(false);
  const [query, setQuery] = useState('');
  const category = weaponTypes.find((type) => type.value === weaponType)!;
  const weapon = weaponId == null ? undefined : weaponsById.get(weaponId);
  const hero = weapon ? weapon.hero : category.hero;
  const keyword = query.trim().toLowerCase();
  const isWeapon = mode === 'weapon';
  const isSkill = mode === 'skill';
  const isNightfarer = mode === 'nightfarer';
  const motions = useMemo(() => weaponRows(weapon ? [weapon] : category.weapons, special), [category, weapon, special]);
  const compare = isWeapon && !weapon;
  const canCompare = compare && motions.some((r) => r.differs) && motions.some((r) => !r.differs);
  const attacks: Record<string, { pool: RescueRow[]; placeholder: string }> = {
    weapon: { pool: motions, placeholder: '搜索动作或攻击 ID' },
    skill: { pool: skillRows, placeholder: '搜索战技、命中段或攻击 ID' },
    spell: { pool: spellRows, placeholder: '搜索法术、命中段或攻击 ID' },
  };
  const rows = (attacks[mode]?.pool ?? []).filter(
    (row) =>
      (!canCompare || !onlyDifferences || row.differs) &&
      (!isSkill || !skillWeapon || row.weapons?.some((w) => w.id === skillWeapon)) &&
      (!keyword ||
        [
          row.name,
          row.skill?.name,
          ...(row.sources?.flatMap((s) => s.ids) ?? row.hits.map((h) => h.id)),
          ...(row.alternatives ?? []),
        ]
          .join(' ')
          .toLowerCase()
          .includes(keyword)),
  );
  const selected = isWeapon ? weapon : isSkill && skillWeapon ? weaponsById.get(skillWeapon) : undefined;
  function selectWeapon(type: number, id?: number) {
    setWeaponType(type);
    setWeaponId(id);
    if (type !== weaponType || (id != null && !weaponsById.get(id)?.hero)) setSpecial(false);
    setOnlyDifferences(false);
  }

  return (
    <div className={styles.root}>
      <NearDeath />
      <h3>救人值查询</h3>
      <FilterBar
        options={categories}
        value={mode}
        onChange={(value) => {
          setMode(value);
          setQuery('');
        }}
        categoryLabel="救援方式"
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder={attacks[mode]?.placeholder ?? '搜索角色、技能或道具'}
        actions={
          isWeapon ? (
            <div className={styles.weapons}>
              <Select<number>
                aria-label="武器类别"
                showSearch={{ optionFilterProp: 'label' }}
                options={typeOptions}
                value={weaponType}
                onChange={(type) => selectWeapon(type)}
              />
              <Select<number>
                aria-label="指定武器"
                placeholder={md ? '全部武器 · 可搜武器名' : '全部 · 搜武器'}
                allowClear
                showSearch={{ optionFilterProp: 'label', onSearch: (value) => setSearchingWeapons(!!value) }}
                onOpenChange={(open) => {
                  if (!open) setSearchingWeapons(false);
                }}
                options={searchingWeapons ? weaponOptions : category.options}
                value={weaponId}
                onChange={(id) => selectWeapon(weaponsById.get(id)?.type ?? weaponType, id)}
              />
            </div>
          ) : isSkill ? (
            <Select<number>
              aria-label="按武器筛选战技"
              className={styles.select}
              showSearch={{ optionFilterProp: 'label' }}
              options={skillOptions}
              value={skillWeapon}
              placeholder="全部武器"
              allowClear
              onChange={setSkillWeapon}
            />
          ) : mode === 'spell' ? (
            <Button onClick={() => setQuery('海摩炮弹')}>海摩炮弹</Button>
          ) : null
        }
      />
      {isNightfarer ? (
        <Suspense fallback={<Spin aria-label="加载渡夜者与道具救人值" />}>
          <NightfarerRescue keyword={keyword} onSearch={setQuery} compact={!md} />
        </Suspense>
      ) : (
        <>
          <div className={styles.selection}>
            {compare && (
              <span>
                {category.name}共 {category.weapons.length} 把 · 基础救人值 <b>{category.bases}</b>
              </span>
            )}
            {selected && (
              <>
                <WeaponName name={selected.name} label={weaponLabel(selected)} />
                <span>
                  基础救人值 <b>{selected.base}</b>
                </span>
              </>
            )}
            {isWeapon && hero && (
              <Segmented
                aria-label="武器动作模组"
                value={special ? 'hero' : 'general'}
                onChange={(v) => {
                  setSpecial(v === 'hero');
                  setOnlyDifferences(false);
                }}
                options={[
                  { label: '通用动作', value: 'general' },
                  { label: <CharacterAvatar name={hero} />, value: 'hero' },
                ]}
              />
            )}
            {canCompare && (
              <Checkbox checked={onlyDifferences} onChange={(event) => setOnlyDifferences(event.target.checked)}>
                只看差异
              </Checkbox>
            )}
            {compare && special && category.weapons.some((w) => !w.hero) && <span>无专属动作的武器沿用通用动作。</span>}
            {isWeapon && (weapon?.id === 33770000 || (compare && weaponType === 57)) && (
              <span>征兆版隐士的手杖仅列行为参数 1102 可核实的重攻击。</span>
            )}
            {isSkill && !selected && <span>同一战技按动作模组与基础值分行，展开可查看对应武器。</span>}
            {mode === 'spell' && (
              <span>
                法杖和圣印记的基础救人值均为 <b>{catalystBase}</b>。多发法术按所列命中段计算。
              </span>
            )}
            <span aria-live="polite">{rows.length} 条</span>
          </div>
          <div className={styles.hint}>
            {compare && '同类武器共用的动作合并显示，有差异时标出适用武器。'}
            基础值 × 救人倍率，逐段向下取整后相加。次数按各段全中、期间无回填估算。展开可查{compare && '武器名单、'}攻击
            ID 和分段数值。
          </div>
          <PagedTable
            rowKey="key"
            size="small"
            bordered
            className={styles.table}
            columns={rescueColumns(!md, isSkill && !selected)}
            dataSource={rows}
            contextKey={JSON.stringify([mode, weaponType, weaponId, special, onlyDifferences, skillWeapon, keyword])}
            tableLayout="fixed"
            scroll={{ x: md ? 780 : 280 }}
            expandable={{ columnWidth: md ? 44 : 30, expandedRowRender: (row) => <Breakdown row={row} /> }}
            locale={{ emptyText: '没有匹配的攻击记录' }}
          />
        </>
      )}
      <Notes />
    </div>
  );
}
