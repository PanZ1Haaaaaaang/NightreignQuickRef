// 更新记录与 TODO 清单。
//
// 这里的 TODO 按「完成后挂在哪个页面」分组：面板显示为「【页面名】条目」
export interface RoadmapTodoGroup {
  page: string;
  items: string[];
}

export const LATEST_UPDATES: string[] = [
  '暗痕、为王之证赚取',
  '夜王推断（从地图种子迁移来）',
  '救人值与濒死量表查询',
  '武器图鉴补齐全部武器图片',
  '全武器数值面板',
];

export const ROADMAP_TODO: RoadmapTodoGroup[] = [
  {
    page: '网站',
    items: ['离线包，可检测更新'],
  },
  {
    page: '游戏机制',
    items: ['部分救人值待补充'],
  },
  {
    page: '夜王数据',
    items: ['确认罪人学者配置三', '风暴管束者'],
  },
  {
    page: '机制',
    items: ['大盾数值待核对、双手举盾是否降低耗精'],
  },
  {
    page: '机制',
    items: ['武器处决'],
  },
  {
    page: '武器',
    items: ['全武器实测核验'],
  },
  {
    page: '掉落池',
    items: ['具体分配武器（在完成全武器面板之后完成）'],
  },
];
