// 更新记录与 TODO 清单。
//
// 这里的 TODO 按「完成后挂在哪个页面」分组：面板显示为「【页面名】条目」
export interface RoadmapTodoGroup {
  page: string;
  items: string[];
}

export const LATEST_UPDATES: string[] = [
  '夜王弱点累积公式、临时失衡条与永夜利普拉机制',
  '夜王韧性系统',
  '永夜利普拉技能的参数与战斗事件核验',
  '防御强度机制与格挡耗精说明',
  '渡夜者能力/技艺/绝招效果的 Smithbox 核验',
  '道具/采集效果补全与 Smithbox 核验',
  '仇恨机制',
  '异常值说明',
  '武器补正适配度',
];

export const ROADMAP_TODO: RoadmapTodoGroup[] = [
  {
    page: '游戏机制',
    items: ['救人值'],
  },
  {
    page: '机制',
    items: ['大盾数值待核对、双手举盾是否降低耗精'],
  },
  {
    page: '游戏机制',
    items: ['补充仇恨机制更多细节'],
  },
  {
    page: '掉落池',
    items: ['铁制宝箱出钥匙概率、马车出钥匙概率、锻造村特质宝箱出金概率、特殊地形白点出金概率'],
  },
  {
    page: '武器',
    items: ['全武器数值面板（估计要鸽。。）'],
  },
];
