/**
 * 数据来源配置
 * 集中管理数据来源链接，方便统一更新和维护
 */

export type DataSourceIcon = 'baidu' | 'bilibili' | 'xiaoheihe' | 'link';

export interface DataSourceItem {
  /** 链接标题 */
  title: string;
  /** 链接地址 */
  url: string;
  /** 图标类型 */
  icon: DataSourceIcon;
}

export interface DataSourceGroup {
  /** 数据来源列表和筛选器使用的分组名称 */
  name: string;
  /** 该分组下的链接列表 */
  items: DataSourceItem[];
}

export const GUARD_BOOST_REFERENCE: DataSourceItem = {
  title: '防御强度与格挡耗精的玩家实测',
  url: 'https://www.reddit.com/r/Nightreign/comments/1tjahzv/',
  icon: 'link',
};

export const WEAPON_BLESSING_REFERENCE: DataSourceItem = {
  title: '全传说武器庇佑效果',
  url: 'https://tieba.baidu.com/p/9889921465?pid=152403477340&cid=#152403477340',
  icon: 'baidu',
};

export const MURK_REFERENCE: DataSourceItem = {
  title: '打一局掉多少暗痕',
  url: 'https://api.xiaoheihe.cn/v3/bbs/app/api/web/share?h_camp=link&h_src=YXBwX3NoYXJl&link_id=4d1e72ef5edf&new_post_share_style_v2=1',
  icon: 'xiaoheihe',
};

export const GREAT_HOLLOW_TOWER_REFERENCE: DataSourceItem = {
  title: 'GameWith · 大空洞双塔暗痕奖励',
  url: 'https://gamewith.jp/eldenring/532495',
  icon: 'link',
};

export const SIGIL_REFERENCES: DataSourceItem[] = [
  {
    title: '万代南梦宫 · 永夜王首次击败奖励',
    url: 'https://en.bandainamcoent.eu/elden-ring/news/the-everdark-sovereigns-have-emerged-elden-ring-nightreign',
    icon: 'link',
  },
  {
    title: 'Eldenpedia · 为王之证',
    url: 'https://eldenring.wiki.gg/wiki/Sovereign_Sigils',
    icon: 'link',
  },
  {
    title: 'leporis · 深夜模式结算实测',
    url: 'https://note.com/aim_les0121/n/n64c85f0dee2c',
    icon: 'link',
  },
];

export const RESCUE_REFERENCES: DataSourceItem[] = [
  {
    title: 'Supuritto · 共感术救人值传递比例（待实测）',
    url: 'https://www.bilibili.com/opus/1143126651336392741',
    icon: 'bilibili',
  },
  {
    title: '黑环抽象研究 · 共感术遗物持续救助',
    url: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3603437009&l=tchinese',
    icon: 'link',
  },
  {
    title: 'Zullie the Witch · 救援机制解析',
    url: 'https://www.youtube.com/watch?v=8HUe7JUs8_M',
    icon: 'link',
  },
  {
    title: 'GamesRadar+ · 倒地惩罚与赐福重置',
    url: 'https://www.gamesradar.com/games/action-rpg/elden-ring-nightreign-data-miner-uses-math-to-prove-fromsoftware-really-wants-you-to-stay-dead-reviving-teammates-gets-exponentially-harder-the-more-they-die/',
    icon: 'link',
  },
  {
    title: 'Eldenpedia · 濒死量表与回填',
    url: 'https://eldenring.wiki.gg/wiki/Near-Death_Gauge',
    icon: 'link',
  },
  {
    title: '双人模式救援次数实测',
    url: 'https://www.reddit.com/r/Nightreign/comments/1mhnbvi/',
    icon: 'link',
  },
];

export const EXTRA_POWER_MAP: DataSourceItem = {
  title: 'ExtraPower 点位地图 by：Smillick',
  url: 'https://extrapower.smillick.org/',
  icon: 'link',
};

export const CHEST_PICKUP_VIDEO_REFERENCES: (DataSourceItem & { shortTitle: string })[] = [
  {
    title: '[ERN]哪里有金？刷金全点位火山篇',
    shortTitle: '火山',
    url: 'https://bili2233.cn/ct2f3mj',
    icon: 'bilibili',
  },
  {
    title: '[ERN]上限29金！隐城摸金全点位攻略',
    shortTitle: '隐城',
    url: 'https://bili2233.cn/RmXBddo',
    icon: 'bilibili',
  },
  {
    title: '[ERN]完结篇！雪山森林摸金全点位',
    shortTitle: '山顶与腐败森林',
    url: 'https://bili2233.cn/ViplKuk',
    icon: 'bilibili',
  },
  {
    title: '【黑环大学习】大空洞全摸金点',
    shortTitle: '大空洞',
    url: 'https://bili2233.cn/nhZNUZo',
    icon: 'bilibili',
  },
];

/**
 * 数据来源链接配置
 */
export const DATA_SOURCE_CONFIG: DataSourceGroup[] = [
  {
    name: '百度贴吧',
    items: [
      {
        title: '黑夜君临 v1.01数据汇总',
        url: 'https://tieba.baidu.com/p/9906444262?pid=152430482433&cid=#152430482433',
        icon: 'baidu',
      },
      {
        title: '黑夜君临 新词条数据一览',
        url: 'https://tieba.baidu.com/p/9935090782?pid=152476350171&cid=#152476350171',
        icon: 'baidu',
      },
      WEAPON_BLESSING_REFERENCE,
      {
        title: '黑夜君临1.02.2部分详细更新内容（包含深夜模式改动）',
        url: 'https://tieba.baidu.com/p/10026641416?pid=152611338073&cid=#152611338073',
        icon: 'baidu',
      },
      {
        title: '剑骸马雷1.02.2具体成长曲线',
        url: 'https://tieba.baidu.com/p/10027082782?share=9105&fr=sharewise&see_lz=0',
        icon: 'baidu',
      },
    ],
  },
  {
    name: 'Bilibili',
    items: [
      {
        title: '【艾尔登法环：黑夜君临】全词条汇总！遗物+护符+武器固有效果+武器随机buff',
        url: 'https://www.bilibili.com/video/BV1GfMSzvE3V',
        icon: 'bilibili',
      },
      {
        title: '【艾尔登法环：黑夜君临】全角色回避翻滚动作，无敌帧分析对比！',
        url: 'https://www.bilibili.com/video/BV1LvuVzuEqo',
        icon: 'bilibili',
      },
      {
        title: '【黑夜君临】圣杯瓶恢复、缓回、群回机制解析及常见误区',
        url: 'https://www.bilibili.com/video/BV1M18jzQE9X',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 永夜山羊罪人NPC预设一览+部分buff/debuff数值',
        url: 'https://www.bilibili.com/video/BV1wzvNzREYQ/?spm_id_from=333.1387.upload.video_card.click&vd_source=37640654dbdd4ab80b471a16ac6da3c0',
        icon: 'bilibili',
      },
      {
        title: '【黑夜君临】局内减伤词条叠加测试',
        url: 'https://www.bilibili.com/opus/1100871642065666054',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临：渡夜者各等级属性点数一览',
        url: 'https://www.bilibili.com/video/BV1p5ThzfEy7',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临：复活机制解析',
        url: 'https://www.bilibili.com/video/BV1TnNLzXESx',
        icon: 'bilibili',
      },
      {
        title: '【艾尔登法环：黑夜君临】深夜模式，全词条！（遗物+武器+负面词条机制）',
        url: 'https://www.bilibili.com/video/BV1JLpxzmEdv',
        icon: 'bilibili',
      },
      {
        title: '【艾尔登法环：黑夜君临】DLC全词条！（遗物+改动词条+可叠加性）见弃空洞者',
        url: 'https://www.bilibili.com/video/BV1sQmTBmEGP',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 1.03.4更新内容(Reg版本)',
        url: 'https://www.bilibili.com/opus/1158092104127217697',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临商人表 v1.02.4 修正版v2（by 小辛）',
        url: 'https://www.bilibili.com/video/BV1weyMBMEN3',
        icon: 'bilibili',
      },
      {
        title: '最新版艾尔登法环黑夜君临全商人货物列表',
        url: 'https://www.bilibili.com/opus/1175087938239725592',
        icon: 'bilibili',
      },
      {
        title: '【艾尔登法环：黑夜君临】种族特攻？武器隐藏属性！夜王特殊机制分析！-哔哩哔哩',
        url: 'https://www.bilibili.com/video/BV17HWCzhEYz',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 泪滴转职属性修正一览（by 模组工艺）',
        url: 'https://www.bilibili.com/video/BV1EB2rBhERC',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 BOSS精英掉落解包数据 by：Supuritto',
        url: 'https://www.bilibili.com/opus/1088631358950998023',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临DLC BOSS精英掉落数据 by：Supuritto',
        url: 'https://www.bilibili.com/opus/1145131756809093159',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 即死机制解析 by：Supuritto',
        url: 'https://www.bilibili.com/opus/1104523657103802386',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 夜王弱点属性累积值数据 更新DLC by：Supuritto',
        url: 'https://www.bilibili.com/opus/1126592307126075427',
        icon: 'bilibili',
      },
      {
        title: '【艾尔登法环】8分钟了解，重要隐藏属性！——冲击力！（硬直系统） by：小辛',
        url: 'https://www.bilibili.com/video/BV1xT411o7Xh',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 1.03.4更新内容(Reg版本) by：Supuritto',
        url: 'https://www.bilibili.com/opus/1158092104127217697',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 执行者弹刀、开刃机制详解 by：Supuritto',
        url: 'https://www.bilibili.com/opus/1134615426311913481',
        icon: 'bilibili',
      },
      {
        title: '黑夜君临 动作仇恨值一览 by：Supuritto',
        url: 'https://www.bilibili.com/opus/1216365314145517591',
        icon: 'bilibili',
      },
      ...RESCUE_REFERENCES.filter(({ icon }) => icon === 'bilibili'),
    ],
  },
  {
    name: '摸金点位视频',
    items: CHEST_PICKUP_VIDEO_REFERENCES,
  },
  {
    name: '小黑盒',
    items: [
      {
        title: '大空洞金武商店对应武器',
        url: 'https://api.xiaoheihe.cn/v3/bbs/app/api/web/share?h_camp=link&h_session_id=WnAl0U54uSJoMc6y&h_src=YXBwX3NoYXJl&link_id=aa6371e96491&new_post_share_style_v2=0',
        icon: 'xiaoheihe',
      },
      {
        title: '简单用训练场MOD选了选山羊的buff',
        url: 'https://api.xiaoheihe.cn/v3/bbs/app/api/web/share?h_camp=link&h_src=YXBwX3NoYXJl&link_id=32ff72786e0c&new_post_share_style_v2=1',
        icon: 'xiaoheihe',
      },
      {
        title: '接肢飞龙处决模组',
        url: 'https://api.xiaoheihe.cn/v3/bbs/app/api/web/share?h_camp=link&h_src=YXBwX3NoYXJl&link_id=b0e972d8c91f&new_post_share_style_v2=1',
        icon: 'xiaoheihe',
      },
      MURK_REFERENCE,
    ],
  },
  {
    name: '其他资源',
    items: [
      GUARD_BOOST_REFERENCE,
      {
        title: '黑夜君临官方网站（新闻 / 维护公告）',
        url: 'https://nightreign.eldenring.jp/news.html',
        icon: 'link',
      },
      {
        title: '每日缩圈时间',
        url: 'https://mobalytics.gg/elden-ring-nightreign/guides/day-length',
        icon: 'link',
      },
      {
        title: '角色升级所需卢恩',
        url: 'https://game8.co/games/Elden-Ring-Nightreign/archives/522643',
        icon: 'link',
      },
      {
        title: '官方 Wiki',
        url: 'https://eldenringnightreign.wiki.fextralife.com/Elden+Ring+Nightreign+Wiki',
        icon: 'link',
      },
      {
        title: 'Eldenpedia（艾尔登法环采集物图标）',
        url: 'https://eldenring.wiki.gg/wiki/Crafting_Materials',
        icon: 'link',
      },
      {
        title: 'Eldenpedia（黑夜君临道具图标）',
        url: 'https://eldenring.wiki.gg/wiki/Category:Images_-_Nightreign_Tool_icons',
        icon: 'link',
      },
      {
        title: 'Eldenpedia（怨魂墓碑场景）',
        url: 'https://eldenring.wiki.gg/wiki/File:ERN_Material_Grave_Violet_2.png',
        icon: 'link',
      },
      {
        title: 'Gamerch（大空洞结晶场景）',
        url: 'https://gamerch.com/nightreign/953345',
        icon: 'link',
      },
      {
        title: 'Smithbox 2.2.6',
        url: 'https://github.com/vawser/Smithbox/releases#release-2.2.6',
        icon: 'link',
      },
      {
        title: 'Eldenpedia（15 级魔法加成与祷告加成对照）',
        url: 'https://eldenring.wiki.gg/wiki/Nightreign:Armament_Attack_Power_based_on_Character',
        icon: 'link',
      },
      ...RESCUE_REFERENCES.filter(({ icon }) => icon !== 'bilibili'),
      GREAT_HOLLOW_TOWER_REFERENCE,
      ...SIGIL_REFERENCES,
      EXTRA_POWER_MAP,
    ],
  },
];
