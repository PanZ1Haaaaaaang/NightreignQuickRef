import { useState } from 'react';
import { Input, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { renderImpulseText } from '@/components/common/renderImpulseText';
import { WEAPON_BLESSING_REFERENCE } from '@/config/dataSourceConfig';
import { weaponBlessings as rows } from '@/features/weapons/weaponBlessings';
import styles from './weaponSkillMagicView.module.css';

type Blessing = (typeof rows)[number];

const columns: TableColumnsType<Blessing> = [
  { title: '武器名称', dataIndex: 'name', width: 150 },
  {
    title: '类型',
    dataIndex: '类型',
    width: 100,
    filters: [...new Set(rows.map((row) => row.类型))].map((value) => ({ text: value, value })),
    onFilter: (value, row) => row.类型 === value,
  },
  { title: '庇佑', dataIndex: '特效', width: 160 },
  {
    title: '作用',
    dataIndex: '作用',
    width: 112,
    filters: [...new Set(rows.map((row) => row.作用))].map((value) => ({ text: value, value })),
    onFilter: (value, row) => row.作用 === value,
  },
  { title: '描述', dataIndex: '描述', render: renderImpulseText },
  { title: '削韧', dataIndex: '削韧', width: 200 },
];

export default function WeaponBlessingView({ initialKeyword }: { initialKeyword: string }) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const search = keyword.trim();
  const results = rows.filter(
    (row) => row.name.includes(search) || row.特效.includes(search) || row.作用.includes(search),
  );

  return (
    <>
      <Input
        aria-label="搜索武器、庇佑或作用"
        placeholder="搜索武器、庇佑或作用"
        prefix={<SearchOutlined />}
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        allowClear
        className={styles.blessingSearch}
      />
      <Table
        className={styles.table}
        columns={columns}
        dataSource={results}
        rowKey="weaponId"
        pagination={false}
        size="small"
        bordered
        scroll={{ x: 1050 }}
        locale={{ emptyText: '没有匹配的武器或庇佑' }}
      />
      <p className={styles.blessingSource}>
        数据参考 Smithbox 解包与社区资料。基值和倍率采用参数口径，实际命中与触发条件见各项说明。{' '}
        <a href={WEAPON_BLESSING_REFERENCE.url} target="_blank" rel="noreferrer">
          {WEAPON_BLESSING_REFERENCE.title}
        </a>
      </p>
    </>
  );
}
