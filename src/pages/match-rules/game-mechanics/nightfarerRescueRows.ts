import skills from '@/data/zh-CN/nightfarer-skills.json';
import knowledge from '@/data/zh-CN/scholar-item-knowledge.json';
import type { NightfarerSkillRow } from '@/types';

interface RescueReading {
  detail: string;
  total: number | null;
  scoreLabel?: string;
  durationSeconds?: number;
}

export interface NightfarerRescueRow extends RescueReading {
  key: string;
  character: string;
  skill: string;
  image?: string;
}

// 资料表同时包含分段、持续命中和互斥判定。只合算明确的加法与乘法，未知写法保留原文。
function skillReadings({ skill, rescue, note }: NightfarerSkillRow): RescueReading[] {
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

  const wings = skill === '绝招：救世展翼' && value.match(/^(\d+)\+(\d+)$/);
  if (wings)
    return [
      { detail: '起飞', total: Number(wings[1]) },
      { detail: '落地 · 直接救起', total: Number(wings[2]) },
    ];

  const wave = value.match(/^(?:(\d+)\+)?贴脸(\d+)\/震波(\d+)$/);
  if (wave) {
    const first = Number(wave[1] ?? 0);
    return ['贴脸', '震波'].map((type, index) => {
      const last = Number(wave[index + 2]);
      return { detail: first ? `${type} · ${first} + ${last}` : type, total: first + last };
    });
  }
  const l2 = value.match(/^不强化(\d+)，强化(\d+)$/);
  if (l2)
    return [
      { detail: '不强化', total: Number(l2[1]) },
      { detail: '强化', total: Number(l2[2]) },
    ];
  const fire = value.match(/^空中每次(\d+)\+爆炸(\d+)$/);
  if (fire)
    return [
      { detail: '空中每次命中', total: Number(fire[1]) },
      { detail: '爆炸', total: Number(fire[2]) },
    ];
  if (/^基础\d+$/.test(value)) return [{ detail: '随攻击动作变化', scoreLabel: rescue, total: null }];
  const hit = value.match(/^(每次|护罩反击)(\d+)$/);
  if (hit) return [{ detail: hit[1] === '每次' ? '每次命中' : hit[1], total: Number(hit[2]) }];
  if (/^\d+$/.test(value)) {
    const detail = skill === '绝招：不死行军' ? '范围内直接救起' : skill === '遗物效果：大招地火' ? '每次命中' : '单次';
    return [{ detail, total: Number(value) }];
  }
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
  skillReadings(row).map((reading, index) => ({
    key: [row.character, row.skill, index].join('-'),
    character: row.character,
    skill: row.skill,
    ...reading,
  })),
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
