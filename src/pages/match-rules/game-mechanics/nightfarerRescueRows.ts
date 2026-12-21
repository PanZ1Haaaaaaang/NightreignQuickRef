import skills from '@/data/zh-CN/nightfarer-skills.json';
import knowledge from '@/data/zh-CN/scholar-item-knowledge.json';
import type { NightfarerSkillRow } from '@/types';

interface RescueReading {
  detail: string;
  total: number | null;
  direct?: boolean;
  scoreLabel?: string;
  durationSeconds?: number;
}

export interface NightfarerRescueRow extends RescueReading {
  key: string;
  character: string;
  skill: string;
  searchAlias?: string;
  image?: string;
}

function reading(detail: string, value: number | string): RescueReading {
  if (typeof value === 'number') return { detail, total: value };
  return { detail, total: null, scoreLabel: value, direct: value === '直接救起' };
}

// 具名分段分别展示。只有明确写出加法与乘法的连续命中才合算。
function skillReadings({ skill, rescue, note }: NightfarerSkillRow): RescueReading[] {
  if (Array.isArray(rescue)) return rescue.map(({ label, value }) => reading(label, value));
  if (rescue === '直接救起') return [reading('范围内', rescue)];
  const value = rescue.replace(/\s/g, '');
  if (!value || value === '/') return [];

  if (skill === '遗物效果：共感术（持续伤害）') return [{ detail: note, scoreLabel: rescue, total: null }];

  if (skill === '绝招：共感术')
    return [
      {
        detail: '命中已连结的敌人时，向已连结的濒死队友传递本次攻击的部分救人值，不产生救人仇恨。',
        scoreLabel: rescue,
        total: null,
      },
    ];

  if (/^基础\d+$/.test(value)) return [{ detail: '随攻击动作变化', scoreLabel: rescue, total: null }];
  const hit = value.match(/^(每次|护罩反击)(\d+)$/);
  if (hit) return [{ detail: hit[1] === '每次' ? '每次命中' : hit[1], total: Number(hit[2]) }];
  if (/^\d+$/.test(value)) return [reading('单次', Number(value))];
  if (/^\d+(?:×\d+)?(?:\+\d+(?:×\d+)?)*$/.test(value)) {
    const total = value.split('+').reduce((sum, part) => {
      const [points, hits = 1] = part.split('×').map(Number);
      return sum + points * hits;
    }, 0);
    return [{ detail: '全中 · ' + value.replaceAll('+', ' + '), total }];
  }
  return [{ detail: rescue, total: null }];
}

export const nightfarerRescueRows: NightfarerRescueRow[] = skills.rows.flatMap((row) =>
  skillReadings(row).map((reading, index) => {
    // 普攻共用一行技能数据，家人姓名只写在「海伦普攻」等分段标签中。
    const member = row.skill === '技艺：召唤灵魂' && reading.detail.match(/^(.+)普攻$/)?.[1];
    return {
      ...reading,
      key: [row.character, row.skill, index].join('-'),
      character: row.character,
      skill: member ? `${row.skill}（${member}）` : row.skill,
      detail: member ? '普攻' : reading.detail,
      searchAlias: member ? reading.detail : undefined,
    };
  }),
);

// 只读取明确标为救人值的每秒数值，避免误取同一句中的回血量。
const stone = knowledge.categories.flatMap(({ items }) => items).find(({ name }) => name === '温热石');
if (stone) {
  const rate = Number(stone.lv3.match(/每秒[^。]*?约\s*(\d+)\s*点救人值/)?.[1]);
  const duration = Number(stone.lv3.match(/持续\s*(\d+)\s*秒/)?.[1]);
  const timed = rate > 0 && duration > 0;
  nightfarerRescueRows.push({
    key: 'scholar-stone',
    character: '学者',
    skill: `道具：3 级${stone.name}`,
    image: stone.image,
    detail: timed ? `范围内持续 ${duration} 秒，单颗约 ${rate * duration} 点` : stone.lv3,
    total: timed ? rate : null,
    scoreLabel: timed ? `每秒约 ${rate}` : undefined,
    durationSeconds: timed ? duration : undefined,
  });
}
