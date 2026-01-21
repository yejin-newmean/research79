import {
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ComposedChart,
} from 'recharts';

interface ScatterPlotProps {
  data: { x: number; y: number }[];
  xLabel?: string;
  yLabel?: string;
  color?: string;
  showTrendLine?: boolean;
}

// 선형 회귀선 계산
function calculateTrendLine(data: { x: number; y: number }[]) {
  const n = data.length;
  if (n < 2) return null;

  const sumX = data.reduce((acc, d) => acc + d.x, 0);
  const sumY = data.reduce((acc, d) => acc + d.y, 0);
  const sumXY = data.reduce((acc, d) => acc + d.x * d.y, 0);
  const sumX2 = data.reduce((acc, d) => acc + d.x * d.x, 0);

  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return null;

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  const minX = Math.min(...data.map((d) => d.x));
  const maxX = Math.max(...data.map((d) => d.x));

  return {
    slope,
    intercept,
    lineData: [
      { x: minX, trend: slope * minX + intercept },
      { x: maxX, trend: slope * maxX + intercept },
    ],
  };
}

export function ScatterPlot({
  data,
  xLabel,
  yLabel,
  color = '#2471A3',
  showTrendLine = true,
}: ScatterPlotProps) {
  const trendLine = showTrendLine ? calculateTrendLine(data) : null;

  // 데이터와 트렌드 라인 병합
  const combinedData = data.map((d) => ({
    ...d,
    trend: trendLine ? trendLine.slope * d.x + trendLine.intercept : undefined,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart
        data={combinedData}
        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis
          dataKey="x"
          type="number"
          tick={{ fontSize: 12, fill: '#6B7280' }}
          label={
            xLabel
              ? {
                  value: xLabel,
                  position: 'bottom',
                  offset: 0,
                  fill: '#374151',
                }
              : undefined
          }
        />
        <YAxis
          type="number"
          tick={{ fontSize: 12, fill: '#6B7280' }}
          label={
            yLabel
              ? {
                  value: yLabel,
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#374151',
                }
              : undefined
          }
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
          }}
          formatter={(value, name) => [
            typeof value === 'number' ? value.toFixed(2) : value,
            name === 'x' ? xLabel || 'X' : name === 'y' ? yLabel || 'Y' : '추세선',
          ]}
        />
        <Scatter dataKey="y" fill={color} fillOpacity={0.6} />
        {trendLine && (
          <Line
            type="linear"
            dataKey="trend"
            stroke="#EF4444"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
