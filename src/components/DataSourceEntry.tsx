import { useState } from 'react';
import { Button, Drawer, Empty, Input, Select, Tooltip } from 'antd';
import {
  BaiduOutlined,
  BilibiliOutlined,
  ExportOutlined,
  LinkOutlined,
  ReadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import xiaoheiheIcon from '@/assets/icons/xiaoheihe.png';
import { DATA_SOURCE_CONFIG, type DataSourceIcon } from '@/config/dataSourceConfig';
import styles from './dataSourceEntry.module.css';

const sourceIcons = {
  baidu: <BaiduOutlined />,
  bilibili: <BilibiliOutlined />,
  xiaoheihe: <img src={xiaoheiheIcon} alt="小黑盒" width={16} height={16} />,
  link: <LinkOutlined />,
} satisfies Record<DataSourceIcon, React.ReactNode>;

const groupOptions = [
  { value: '', label: '全部分组' },
  ...DATA_SOURCE_CONFIG.map(({ name }) => ({ value: name, label: name })),
];

const DataSourceEntry = () => {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState('');
  const [search, setSearch] = useState('');
  const keyword = search.trim().toLowerCase();
  const groups = DATA_SOURCE_CONFIG.filter(({ name }) => !group || group === name)
    .map(({ name, items }) => ({
      name,
      items: items.filter(({ title, url }) => `${name} ${title} ${url}`.toLowerCase().includes(keyword)),
    }))
    .filter(({ items }) => items.length > 0);
  const count = groups.reduce((total, { items }) => total + items.length, 0);

  const resetFilters = () => {
    setSearch('');
    setGroup('');
  };

  return (
    <>
      <Tooltip title={open ? null : '查看数据来源'} placement="bottom">
        <Button
          type="text"
          icon={<ReadOutlined />}
          className="visits-counter-btn"
          aria-label="查看数据来源"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        />
      </Tooltip>
      <Drawer
        title="数据来源"
        extra={
          <span role="status" className={styles.count}>
            共 {count} 条
          </span>
        }
        open={open}
        size="min(560px, 100vw)"
        zIndex={1100}
        onClose={() => setOpen(false)}
        afterOpenChange={(visible) => {
          if (!visible) resetFilters();
        }}
        destroyOnHidden
        styles={{ body: { padding: 0, display: 'flex', flexDirection: 'column' } }}
      >
        <div className={styles.filters}>
          <Input
            aria-label="搜索数据来源"
            placeholder="搜索标题或网址"
            prefix={<SearchOutlined />}
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select aria-label="来源分组" options={groupOptions} value={group} onChange={setGroup} />
        </div>
        <div className={styles.results} key={`${group}:${keyword}`}>
          {groups.map(({ name, items }) => (
            <section key={name}>
              <h3 className={styles.heading}>
                {name}
                <span className={styles.count}>{items.length} 条</span>
              </h3>
              {items.map(({ title, url, icon }) => (
                <a className={styles.link} key={`${url}:${title}`} href={url} target="_blank" rel="noopener noreferrer">
                  {sourceIcons[icon]}
                  <span>{title}</span>
                  <ExportOutlined className={styles.external} aria-hidden />
                </a>
              ))}
            </section>
          ))}
          {!count && (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="未找到匹配的数据来源">
              <Button onClick={resetFilters}>清除筛选</Button>
            </Empty>
          )}
        </div>
      </Drawer>
    </>
  );
};

export default DataSourceEntry;
