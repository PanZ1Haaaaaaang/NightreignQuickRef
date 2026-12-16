import { lazy, Suspense, useMemo, useState } from 'react';
import { LineChartOutlined } from '@ant-design/icons';
import { Button, Drawer, InputNumber, Segmented, Slider, Spin, theme } from 'antd';
import { NIGHTREIGN_VERSION } from '@/config/versionConfig';
import { curvePercent, weaponCurves } from '@/features/weapons/weaponCurves';
import { getCurrentTheme } from '@/utils/themeUtils';
import styles from './scalingCurve.module.css';

const Line = lazy(() => import('@ant-design/plots').then(({ Line }) => ({ default: Line })));
const groups = [
  { value: 'attack', label: '攻击与施法' },
  { value: 'status', label: '异常量表' },
];
const curveLabels: Record<number, string> = {
  0: '常规物理与部分元素攻击',
  4: '常规元素攻击',
  5: '蛇弓自带中毒量表',
  6: '常规异常量表',
  16: '触媒攻击与魔法、祷告加成',
};
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format;
const percent = (id: number, points: number) => `${format(curvePercent(weaponCurves[id], points))}%`;

interface CurveContext {
  title: string;
  uses: { label: string; curveId: number; stats: { stat: string; points: number }[] }[];
}

interface Props {
  current?: CurveContext;
  defaultGroup?: 'attack' | 'status';
  className?: string;
}

function CurveExplorer({ current, defaultGroup = 'attack' }: Props) {
  const { token } = theme.useToken();
  const [view, setView] = useState(current ? 'current' : defaultGroup);
  const [points, setPoints] = useState(current?.uses[0]?.stats[0]?.points ?? 50);
  const options = current ? [{ label: '当前武器', value: 'current' }, ...groups] : groups;
  const selected = view === 'current' ? current : undefined;
  const ids = useMemo(() => {
    if (selected) return [...new Set(selected.uses.map((use) => use.curveId))];
    return view === 'status' ? [5, 6] : [0, 4, 16];
  }, [selected, view]);
  const colors: Record<number, string> = {
    0: token.colorPrimary,
    4: token.colorWarning,
    5: token.colorSuccess,
    6: token.purple,
    16: token.cyan,
  };
  const data = useMemo(
    () =>
      ids.flatMap((id) =>
        Array.from({ length: 100 }, (_, stat) => ({
          stat,
          value: curvePercent(weaponCurves[id], stat),
          curve: `${id} 号`,
        })),
      ),
    [ids],
  );

  return (
    <div className={styles.explorer}>
      <Segmented block aria-label="曲线分组" options={options} value={view} onChange={setView} />
      {selected && <strong>{selected.title}</strong>}
      {ids.length ? (
        <>
          <div className={styles.chart}>
            <Suspense fallback={<Spin aria-label="正在加载补正曲线" />}>
              <Line
                key={view}
                data={data}
                xField="stat"
                yField="value"
                colorField="curve"
                theme={getCurrentTheme()}
                autoFit
                height={280}
                animate={false}
                style={{ lineWidth: 2 }}
                scale={{
                  x: { domain: [0, 99], tickMethod: () => [0, 10, 24, 49, 74, 99] },
                  y: { domainMin: 0 },
                  color: { range: ids.map((id) => colors[id]) },
                }}
                axis={{
                  x: { title: '能力点', labelFill: token.colorText, labelOpacity: 1 },
                  y: { title: '成长值（%）', labelFill: token.colorText, labelOpacity: 1 },
                }}
                legend={false}
                tooltip={{ items: [{ field: 'value', valueFormatter: (value: number) => `${format(value)}%` }] }}
                annotations={[
                  { type: 'lineX', data: [points], style: { stroke: token.colorTextSecondary, lineDash: [4, 4] } },
                ]}
              />
            </Suspense>
          </div>
          <div className={styles.controls}>
            <span>查询点数</span>
            <Slider ariaLabelForHandle="查询能力点" min={0} max={99} value={points} onChange={setPoints} />
            <InputNumber
              aria-label="查询能力点"
              min={0}
              max={99}
              precision={0}
              value={points}
              onChange={(value) => value !== null && setPoints(value)}
            />
          </div>
          {ids.map((id) => {
            const curve = weaponCurves[id];
            const stages = new Set([
              curve.stageMaxVal0,
              curve.stageMaxVal1,
              curve.stageMaxVal2,
              curve.stageMaxVal3,
              curve.stageMaxVal4,
            ]);
            return (
              <section key={id} className={styles.curve}>
                <div className={styles.heading}>
                  <span className={styles.swatch} style={{ background: colors[id] }} />
                  <strong>
                    {id} 号 · {curveLabels[id]}
                  </strong>
                  <span className={styles.readout}>
                    {points} 点 <strong>{percent(id, points)}</strong>
                  </span>
                </div>
                <div className={styles.note}>
                  {[...stages].map((point, index) => (
                    <span className={styles.stage} key={point}>
                      {index > 0 && ' → '}
                      {point} 点 {percent(id, point)}
                    </span>
                  ))}
                </div>
                {selected?.uses
                  .filter((use) => use.curveId === id)
                  .map(({ label, stats }) => (
                    <div className={styles.usage} key={label}>
                      <span>{label}</span>
                      {stats.map(({ stat, points: actual }) => (
                        <Button
                          key={stat}
                          size="small"
                          type={points === actual ? 'primary' : 'default'}
                          onClick={() => setPoints(actual)}
                        >
                          {stat} {actual} 点 · {percent(id, actual)}
                        </Button>
                      ))}
                    </div>
                  ))}
              </section>
            );
          })}
          <div className={styles.note}>
            查询点数仅用于读图。攻击与施法的加成还需乘以补正权重，异常量表直接按成长值加成。
            {ids.includes(5) && '5 号与 4 号的成长值相同，适用分项不同。'}
          </div>
        </>
      ) : (
        <div className={styles.note}>当前武器没有参与能力补正的攻击分项或异常量表。</div>
      )}
      <div className={styles.note}>Smithbox · CalcCorrectGraph · Reg. {NIGHTREIGN_VERSION.regulationVersion}</div>
    </div>
  );
}

export default function ScalingCurveButton({ className, ...props }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        className={className}
        size={props.current ? 'middle' : 'small'}
        icon={<LineChartOutlined />}
        onClick={() => setOpen(true)}
      >
        补正曲线
      </Button>
      <Drawer
        title="补正曲线"
        size="min(720px, 100vw)"
        zIndex={1100}
        open={open}
        onClose={() => setOpen(false)}
        destroyOnHidden
        styles={{ body: { padding: 16 } }}
      >
        <CurveExplorer {...props} />
      </Drawer>
    </>
  );
}
