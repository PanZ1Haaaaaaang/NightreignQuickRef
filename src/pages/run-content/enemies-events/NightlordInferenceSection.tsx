import { useState } from 'react';
import { Button, Segmented, Select, Table } from 'antd';
import { nightlordImageOf } from '@/assets/icons/nightlords';
import GameIcon from '@/components/common/GameIcon';
import Panel from '@/components/common/Panel';
import clues from '@/data/zh-CN/nightlord-clues.json';
import nightlords from '@/data/zh-CN/nightlords.json';
import styles from './nightlordInference.module.css';

const clueGroups = ['firstNight', 'secondNight', 'events'] as const;
type MapType = keyof typeof clues.events;
type ClueGroup = (typeof clueGroups)[number];
type Relations = Record<string, number[]>;

const firstNight: Relations = clues.firstNight;
const secondNight: Relations = clues.secondNight;
const optionsFor = (rows: Relations) => Object.keys(rows).map((name) => ({ label: name, value: name }));
const mapNames = { normal: '普通地图', hollow: '大空洞' };

const bosses = clues.nightlords.map(({ id, name }) => {
  const icon = nightlords.find((boss) => boss.id === id)?.icons.normal;
  return { id, name, image: icon ? nightlordImageOf(icon) : undefined };
});

const NightlordList = ({ items }: { items: typeof bosses }) => (
  <div className={styles.list}>
    {items.map(({ id, name, image }) => (
      <span className={styles.boss} key={id}>
        <GameIcon src={image} size={24} loading="lazy" />
        {name}
      </span>
    ))}
  </div>
);

const NightlordInferenceSection = () => {
  const [map, setMap] = useState<MapType>('normal');
  const [first, setFirst] = useState<string>();
  const [second, setSecond] = useState<string>();
  const [selectedEvent, setSelectedEvent] = useState<string>();
  const [group, setGroup] = useState<ClueGroup>('firstNight');

  const eventTable: Relations = clues.events[map];
  const filters = {
    firstNight: { title: '第一夜 Boss', rows: firstNight, value: first, onChange: setFirst },
    secondNight: { title: '第二夜 Boss', rows: secondNight, value: second, onChange: setSecond },
    events: { title: '特殊事件', rows: eventTable, value: selectedEvent, onChange: setSelectedEvent },
  };
  const reference = filters[group];
  const candidates = bosses.filter(({ id }) =>
    clueGroups.every((key) => {
      const { rows, value } = filters[key];
      return !value || rows[value].includes(id);
    }),
  );

  const changeMap = (next: MapType) => {
    setMap(next);
    if (selectedEvent && !Object.hasOwn(clues.events[next], selectedEvent)) {
      setSelectedEvent(undefined);
    }
    setGroup('events');
  };

  const clearClues = () => {
    setFirst(undefined);
    setSecond(undefined);
    setSelectedEvent(undefined);
  };

  return (
    <div className={styles.section}>
      <div className={styles.heading}>
        <Segmented<MapType>
          aria-label="地图类型"
          options={[
            { label: mapNames.normal, value: 'normal' },
            { label: mapNames.hollow, value: 'hollow' },
          ]}
          value={map}
          onChange={changeMap}
        />
        <span>选择已遇到的守夜 Boss 和特殊事件，查看同时符合所有线索的夜王。地图只影响特殊事件。</span>
      </div>
      <div className={styles.filters}>
        {clueGroups.map((key) => {
          const { title, rows, value, onChange } = filters[key];
          const id = `nightlord-${key}`;
          return (
            <div className={styles.field} key={key}>
              <label htmlFor={id}>{title}</label>
              <Select<string>
                id={id}
                showSearch
                allowClear
                placeholder="不限"
                options={optionsFor(rows)}
                value={value}
                onChange={(selection) => {
                  onChange(selection);
                  setGroup(key);
                }}
              />
            </div>
          );
        })}
        <Button disabled={!first && !second && !selectedEvent} onClick={clearClues}>
          清空线索
        </Button>
      </div>
      <Panel className={styles.result}>
        <div role="status" aria-live="polite" aria-atomic="true">
          <strong>可能的夜王（{candidates.length}）</strong>
          {candidates.length ? (
            <NightlordList items={candidates} />
          ) : (
            <span>没有同时符合这些线索的夜王，请核对地图、夜次和事件。</span>
          )}
        </div>
      </Panel>
      <div className={styles.heading}>
        <strong>对应关系速查</strong>
        <Segmented<ClueGroup>
          aria-label="查看对应关系"
          options={[
            { label: '第一夜', value: 'firstNight' },
            { label: '第二夜', value: 'secondNight' },
            { label: '特殊事件', value: 'events' },
          ]}
          value={group}
          onChange={setGroup}
        />
      </div>
      <Table
        className={styles.table}
        bordered
        size="small"
        tableLayout="fixed"
        pagination={false}
        rowKey="name"
        columns={[
          {
            title: group === 'events' ? `特殊事件（${mapNames[map]}）` : reference.title,
            dataIndex: 'name',
            width: '27%',
            render: (name: string) => (reference.value === name ? <strong>{name}</strong> : name),
          },
          {
            title: '可能出现的夜王',
            key: 'nightlords',
            render: (_, row) => <NightlordList items={bosses.filter(({ id }) => row.ids.includes(id))} />,
          },
        ]}
        dataSource={Object.entries(reference.rows).map(([name, ids]) => ({ name, ids }))}
      />
    </div>
  );
};

export default NightlordInferenceSection;
