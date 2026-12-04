// 更新记录与 TODO 清单。
//
// 这里的 TODO 按「完成后挂在哪个页面」分组：面板显示为「【页面名】条目」
export interface RoadmapTodoGroup {
  page: string;
  items: string[];
}

export const LATEST_UPDATES: string[] = [
  '宝箱与拾取首批点位、钥匙与锻造村出金概率',
  '防御强度机制与格挡耗精说明',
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
    items: [
      '补充宝箱替换奖池，核对主城铁箱刷新规则与特殊地形白点出金概率，区分遗迹铁制宝箱',
      // 点位地图来源 https://extrapower.smillick.org/
      '补充深度 3 起隐藏夜王、地图信息缺失对局中的额外潜在能力球机制，并链接 ExtraPower 点位地图',
    ],
  },
  {
    page: '武器',
    items: ['全武器数值面板（估计要鸽。。）'],
  },
];
