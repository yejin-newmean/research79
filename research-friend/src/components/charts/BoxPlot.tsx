interface BoxPlotData {
  name: string;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  mean: number;
}

interface BoxPlotProps {
  data: BoxPlotData[];
  yLabel?: string;
}

// 분위수 계산
export function calculateBoxPlotData(name: string, values: number[]): BoxPlotData {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;

  const q1Index = Math.floor(n * 0.25);
  const medianIndex = Math.floor(n * 0.5);
  const q3Index = Math.floor(n * 0.75);

  return {
    name,
    min: sorted[0],
    q1: sorted[q1Index],
    median: sorted[medianIndex],
    q3: sorted[q3Index],
    max: sorted[n - 1],
    mean: values.reduce((a, b) => a + b, 0) / n,
  };
}

const COLORS = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981'];

export function BoxPlot({ data, yLabel }: BoxPlotProps) {
  if (data.length === 0) return null;

  // 전체 데이터 범위 계산
  const allMin = Math.min(...data.map((d) => d.min));
  const allMax = Math.max(...data.map((d) => d.max));
  const range = allMax - allMin || 1;
  const padding = range * 0.1;
  const chartMin = allMin - padding;
  const chartMax = allMax + padding;
  const chartRange = chartMax - chartMin;

  // Y 좌표 계산 함수
  const getY = (value: number) => {
    return 280 - ((value - chartMin) / chartRange) * 240;
  };

  const boxWidth = Math.min(60, 300 / data.length);
  const gap = (300 - boxWidth * data.length) / (data.length + 1);

  return (
    <div className="w-full">
      <svg viewBox="0 0 400 320" className="w-full h-auto">
        {/* Y축 */}
        <line x1="50" y1="40" x2="50" y2="280" stroke="#E5E7EB" strokeWidth="1" />

        {/* Y축 눈금 */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const value = chartMin + chartRange * ratio;
          const y = 280 - ratio * 240;
          return (
            <g key={ratio}>
              <line x1="45" y1={y} x2="50" y2={y} stroke="#9CA3AF" strokeWidth="1" />
              <text x="40" y={y + 4} textAnchor="end" className="text-xs fill-gray-500">
                {value.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Y축 레이블 */}
        {yLabel && (
          <text
            x="15"
            y="160"
            textAnchor="middle"
            transform="rotate(-90, 15, 160)"
            className="text-xs fill-gray-600"
          >
            {yLabel}
          </text>
        )}

        {/* 박스플롯 */}
        {data.map((d, i) => {
          const x = 50 + gap + i * (boxWidth + gap) + boxWidth / 2;
          const color = COLORS[i % COLORS.length];

          return (
            <g key={d.name}>
              {/* 수염 (Whiskers) */}
              <line
                x1={x}
                y1={getY(d.min)}
                x2={x}
                y2={getY(d.q1)}
                stroke={color}
                strokeWidth="2"
              />
              <line
                x1={x}
                y1={getY(d.q3)}
                x2={x}
                y2={getY(d.max)}
                stroke={color}
                strokeWidth="2"
              />

              {/* 최소/최대 가로선 */}
              <line
                x1={x - boxWidth / 4}
                y1={getY(d.min)}
                x2={x + boxWidth / 4}
                y2={getY(d.min)}
                stroke={color}
                strokeWidth="2"
              />
              <line
                x1={x - boxWidth / 4}
                y1={getY(d.max)}
                x2={x + boxWidth / 4}
                y2={getY(d.max)}
                stroke={color}
                strokeWidth="2"
              />

              {/* 박스 */}
              <rect
                x={x - boxWidth / 2}
                y={getY(d.q3)}
                width={boxWidth}
                height={getY(d.q1) - getY(d.q3)}
                fill={color}
                fillOpacity="0.3"
                stroke={color}
                strokeWidth="2"
              />

              {/* 중앙값 */}
              <line
                x1={x - boxWidth / 2}
                y1={getY(d.median)}
                x2={x + boxWidth / 2}
                y2={getY(d.median)}
                stroke={color}
                strokeWidth="3"
              />

              {/* 평균 (다이아몬드) */}
              <polygon
                points={`${x},${getY(d.mean) - 5} ${x + 5},${getY(d.mean)} ${x},${getY(d.mean) + 5} ${x - 5},${getY(d.mean)}`}
                fill="white"
                stroke={color}
                strokeWidth="2"
              />

              {/* 그룹명 */}
              <text
                x={x}
                y="300"
                textAnchor="middle"
                className="text-xs fill-gray-700"
              >
                {d.name.length > 8 ? d.name.slice(0, 8) + '..' : d.name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* 범례 */}
      <div className="flex items-center justify-center gap-6 mt-2 text-xs text-gray-600">
        <div className="flex items-center gap-1">
          <div className="w-4 h-0.5 bg-blue-500" />
          <span>중앙값</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 border-2 border-blue-500 rotate-45" />
          <span>평균</span>
        </div>
      </div>
    </div>
  );
}
