import { useState } from 'react';
import { TableOutlined } from '@ant-design/icons';
import { Button, Grid, Modal, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import FilterBar from '@/components/common/FilterBar';
import { NIGHTREIGN_VERSION } from '@/config/versionConfig';
import { attackBonusRules, attackCategorySamples } from '@/features/weapons/attackBonuses';
import styles from './AttackBonusButton.module.css';

const views = [
  { value: 'rules', label: '词条对照' },
  { value: 'index', label: '分类索引' },
];

interface ReferenceRow {
  id: number;
  name: string;
  label: string;
  categories: number[];
  condition?: string;
  note: string;
}

const rules: ReferenceRow[] = attackBonusRules.map(({ effectId, ...rule }) => ({ ...rule, id: effectId }));
const indexRows: ReferenceRow[] = attackCategorySamples.map(({ code, name, attackId }) => {
  const matches = rules.filter((rule) => rule.categories.includes(code));
  return {
    id: attackId,
    name,
    label: name,
    categories: [code],
    note: matches.map((rule) => rule.name).join('、') || '本表未收录直接匹配该编号的增伤词条。',
  };
});

function matchesQuery(row: ReferenceRow, query: string) {
  if (/^\d+$/.test(query)) {
    const id = Number(query);
    // 例如查 103 时，只返回防御反击，排除说明中拿它作对照的突刺反击。
    if (id >= 100 && id <= 130) return row.categories.includes(id);
    return row.id === id || `${row.condition ?? ''} ${row.note}`.match(/\d+/g)?.includes(query);
  }
  return [row.label, row.name, row.condition, row.note].join(' ').toLowerCase().includes(query);
}

function AttackBonusTable() {
  const [view, setView] = useState('rules');
  const [search, setSearch] = useState('');
  const { md } = Grid.useBreakpoint();
  const byRule = view === 'rules';
  const query = search.trim().toLowerCase();
  const rows = (byRule ? rules : indexRows).filter((row) => matchesQuery(row, query));
  const classification = (row: ReferenceRow) => (
    <span className={styles.classification}>
      {row.categories.map((code) => (
        <code key={code}>{code}</code>
      ))}
      {row.condition && <span>{row.condition}</span>}
    </span>
  );
  const columns: TableColumnsType<ReferenceRow> = [
    {
      title: byRule ? '攻击词条' : '分类名称',
      key: 'name',
      width: md ? 218 : undefined,
      render: (_, row) => (
        <>
          <strong>{row.name}</strong>
          {!md && classification(row)}
          <div className={styles.reference}>
            {byRule ? '效果' : '攻击行'} ID　{row.id}
          </div>
          {!md && <div>{row.note}</div>}
        </>
      ),
    },
    {
      title: byRule ? '分类与条件' : '编号',
      key: 'categories',
      hidden: !md,
      width: byRule ? 156 : 86,
      render: (_, row) => classification(row),
    },
    { title: byRule ? '判定与示例' : '对应词条', dataIndex: 'note', hidden: !md },
  ];

  return (
    <div className={styles.content}>
      <FilterBar
        options={views}
        value={view}
        onChange={setView}
        categoryLabel="查询方式"
        searchPlaceholder="搜索词条、分类编号或 ID"
        searchValue={search}
        onSearchChange={setSearch}
      />
      <div className={styles.hint}>
        {byRule
          ? '同一行的分类编号满足任意一个即可。另列的条件也须满足。致命一击和突刺反击单独判定。'
          : '列出 100–130 号分类，每类附一条攻击行样本。此处只列匹配该编号的词条，完整条件见「词条对照」。'}
      </div>
      <Table
        size="small"
        bordered
        pagination={false}
        scroll={{ y: 'min(44vh, 520px)' }}
        columns={columns}
        dataSource={rows}
        rowKey={byRule ? 'id' : 'name'}
        locale={{ emptyText: '没有匹配的记录' }}
      />
      <div className={styles.hint}>
        <strong>Smithbox · Reg Ver. {NIGHTREIGN_VERSION.regulationVersion}</strong>
        <div>
          从 <code>AttachEffectParam.passiveSpEffectId_1</code> 查效果 ID。逐段对照{' '}
          <code>SpEffectParam.magicSubCategoryChange1–3</code> 和 <code>AtkParam_Pc.subCategory1–5</code>。
        </div>
      </div>
    </div>
  );
}

export default function AttackBonusButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon={<TableOutlined />} onClick={() => setOpen(true)}>
        攻击词条表
      </Button>
      <Modal
        title="攻击词条表"
        width={920}
        zIndex={1100}
        style={{ top: '5vh' }}
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <AttackBonusTable />
      </Modal>
    </>
  );
}
