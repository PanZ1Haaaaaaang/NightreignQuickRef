import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, Checkbox, Empty, Grid, Input, Segmented, Select, Tooltip, type InputRef } from 'antd';
import { CheckOutlined, LeftOutlined, RightOutlined, SearchOutlined } from '@ant-design/icons';
import CustomPagination from '@/components/CustomPagination';
import GameIcon from '@/components/common/GameIcon';
import Panel from '@/components/common/Panel';
import { QUALITIES, WEAPON_CATEGORIES, type WeaponFamily } from './weaponCatalog';
import styles from './weaponPicker.module.css';

const categories = [
  { label: '全部', value: 0 },
  ...Object.entries(WEAPON_CATEGORIES).map(([value, label]) => ({ label, value: Number(value) })),
];
const grades = [{ label: '全部', value: -1 }, ...QUALITIES.map(({ short, value }) => ({ label: short, value }))];
const all = { category: 0, rarity: -1, cursed: false, search: '' };
type Filters = typeof all;

function matches(item: WeaponFamily, filters: Filters) {
  const { category, rarity, cursed, search } = filters;
  if (search) return item.label.includes(search) || String(item.value).includes(search);
  return (
    (!category || category === item.category) && (rarity === -1 || rarity === item.rarity) && (!cursed || item.hasCurse)
  );
}

interface Props {
  families: WeaponFamily[];
  current: WeaponFamily;
  legendary: boolean;
  onChoose: (id: number, cursed: boolean) => void;
  actions: ReactNode;
  children: ReactNode;
}

export default function WeaponPicker({ families, current, legendary, onChoose, actions, children }: Props) {
  const { md, lg, xl } = Grid.useBreakpoint();
  const columns = xl ? 8 : lg ? 6 : md ? 5 : 3;
  const pageSize = columns * (md ? 4 : 3);
  const toggle = useRef<HTMLButtonElement>(null);
  const input = useRef<InputRef>(null);
  const tiles = useRef<HTMLDivElement>(null);
  const [recent, setRecent] = useState<WeaponFamily[]>([]);
  // 浏览中的筛选和已选武器的范围分开。取消浏览或搜不到结果时仍保留原配置。
  const [scope, setScope] = useState<Filters>({ ...all, rarity: legendary ? 3 : -1 });
  const [draft, setDraft] = useState<Filters>();
  const [offset, setOffset] = useState(0);
  const open = !!draft;
  const filters = draft ? { ...draft, search: draft.search.trim() } : scope;
  const results = families.filter((item) => matches(item, filters));
  const position = results.indexOf(current);
  const page = Math.floor(offset / pageSize) + 1;
  const start = (page - 1) * pageSize;
  const search = filters.search;

  function browse(change: Partial<Filters>) {
    setDraft({ ...filters, ...change });
    setOffset(0);
  }

  function closeGallery() {
    setDraft(undefined);
    // 回到面板按钮，避免收起后在触屏设备上重新唤起输入法。
    toggle.current?.focus({ preventScroll: true });
    const header = toggle.current?.parentElement;
    if (header && header.getBoundingClientRect().top < 0) {
      header.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function choose(item: WeaponFamily, fromRecent = false) {
    if (current.value !== item.value) {
      setRecent((last) =>
        [current, ...last.filter((w) => w.value !== item.value && w.value !== current.value)].slice(0, 5),
      );
    }
    const next = fromRecent || (search && results.length === 1) ? { ...all, category: item.category } : filters;
    setScope(next);
    if (open || fromRecent) closeGallery();
    onChoose(item.value, !next.search && next.cursed);
  }

  function move(event: KeyboardEvent<HTMLDivElement>) {
    if (!open || event.nativeEvent.isComposing || event.defaultPrevented) return;
    if (event.key === 'Escape') {
      closeGallery();
      return;
    }
    const buttons = tiles.current?.querySelectorAll('button');
    if (!buttons?.length) return;
    if (event.target === input.current?.input && event.key === 'ArrowDown') {
      event.preventDefault();
      buttons[0].focus();
      return;
    }
    const index = Array.from(buttons).findIndex((b) => b === event.target);
    if (index < 0) return;
    const shift = { ArrowDown: columns, ArrowUp: -columns, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (shift) {
      event.preventDefault();
      if (index + shift < 0) input.current?.focus();
      else buttons[index + shift]?.focus();
    }
  }

  return (
    <Panel id="weapon-catalog" className={styles.catalog}>
      <header className={styles.head}>
        <h2>武器图鉴</h2>
        <div className={styles.steps}>
          <Button
            size="small"
            aria-label="上一把武器"
            icon={<LeftOutlined />}
            disabled={position <= 0}
            onClick={() => choose(results[position - 1])}
          />
          <span>
            {position < 0 ? '—' : position + 1} / {results.length}
          </span>
          <Button
            size="small"
            aria-label="下一把武器"
            icon={<RightOutlined />}
            disabled={position < 0 || position === results.length - 1}
            onClick={() => choose(results[position + 1])}
          />
        </div>
        <Button
          ref={toggle}
          type="primary"
          aria-expanded={open}
          aria-controls="weapon-gallery"
          onKeyDown={(event) => {
            if (open && event.key === 'Escape') closeGallery();
          }}
          onClick={() => {
            setDraft(open ? undefined : scope);
            setOffset(Math.max(0, position));
          }}
        >
          {open ? '收起图鉴' : '切换武器'}
        </Button>
        <div className={styles.actions}>{actions}</div>
      </header>
      {children}
      <div className={styles.picker} onKeyDown={move}>
        <Input
          ref={input}
          id="weapon-choice"
          prefix={<SearchOutlined />}
          aria-label="全图鉴搜索武器名称或编号"
          placeholder={md ? `搜索全部 ${families.length} 把武器 · 名称或编号` : '搜索武器名称或编号'}
          allowClear
          autoComplete="off"
          value={draft?.search ?? ''}
          onChange={(e) => browse({ search: e.target.value })}
          onPressEnter={(e) => {
            if (e.nativeEvent.isComposing || !open || !results.length || !search) return;
            choose(results.find((w) => w.name === search || String(w.value) === search) ?? results[start]);
          }}
        />
        {recent.length > 0 && (
          <div className={styles.recent}>
            <span>最近查看</span>
            {recent.map((item) => (
              <Button size="small" key={item.value} onClick={() => choose(item, true)}>
                <GameIcon src={item.image} size={22} loading="lazy" />
                {item.label}
              </Button>
            ))}
          </div>
        )}
        {open && (
          <div id="weapon-gallery">
            <div className={styles.tools}>
              <strong role="status">
                {search ? '全图鉴匹配' : (WEAPON_CATEGORIES[filters.category] ?? '全部')} · {results.length} 把
              </strong>
              {search ? (
                <Button size="small" onClick={() => browse({ search: '' })}>
                  返回分类
                </Button>
              ) : (
                <>
                  {!md && (
                    <Select
                      aria-label="武器类别"
                      id="weapon-category"
                      options={categories}
                      value={filters.category}
                      onChange={(category) => browse({ category })}
                    />
                  )}
                  <div className={styles.filters}>
                    <span>初始品质</span>
                    <Segmented
                      aria-label="初始品质"
                      options={grades}
                      value={filters.rarity}
                      onChange={(rarity) => browse({ rarity })}
                    />
                    <Checkbox checked={filters.cursed} onChange={(e) => browse({ cursed: e.target.checked })}>
                      可出红武
                    </Checkbox>
                  </div>
                </>
              )}
            </div>
            <div className={styles.gallery}>
              {md && !search && (
                <nav className={styles.categories} aria-label="武器类别">
                  {categories.map(({ label, value }) => (
                    <Button
                      type="text"
                      key={value}
                      aria-pressed={value === filters.category}
                      onClick={() => browse({ category: value })}
                    >
                      {label}
                    </Button>
                  ))}
                </nav>
              )}
              <div className={styles.matches}>
                {results.length ? (
                  <div
                    ref={tiles}
                    className={styles.tiles}
                    style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                  >
                    {results.slice(start, start + pageSize).map((item) => {
                      const selected = current.value === item.value;
                      const meta = `${WEAPON_CATEGORIES[item.category]} · 初始${QUALITIES[item.rarity].short}色${item.hasCurse ? ' · 可出红武' : ''}`;
                      return (
                        <Tooltip key={item.value} title={meta} mouseEnterDelay={0.45}>
                          <button
                            type="button"
                            className={styles.tile}
                            aria-pressed={selected}
                            aria-label={`${item.label} · ${meta}`}
                            onClick={() => choose(item)}
                          >
                            <span className={styles.quality} data-grade={item.rarity} />
                            {selected && <CheckOutlined className={styles.check} />}
                            <GameIcon src={item.image} size={56} loading="lazy" />
                            <span>{item.label}</span>
                          </button>
                        </Tooltip>
                      );
                    })}
                  </div>
                ) : (
                  <Empty
                    description={search ? '全图鉴没有匹配的武器' : '该类别下没有符合当前品质条件的武器'}
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  />
                )}
                {results.length > pageSize && (
                  <CustomPagination
                    currentPage={page}
                    pageSize={pageSize}
                    totalItems={results.length}
                    onPageChange={(next) => setOffset((next - 1) * pageSize)}
                    itemUnit="把"
                    ariaLabel="武器图鉴分页"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
