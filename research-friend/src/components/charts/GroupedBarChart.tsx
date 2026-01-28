import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

// 세그먼트별 색상 팔레트
const SEGMENT_COLORS = [
  '#2471A3', // blue
  '#E74C3C', // red
  '#27AE60', // green
  '#F39C12', // orange
  '#9B59B6', // purple
  '#1ABC9C', // teal
  '#E91E63', // pink
  '#3F51B5', // indigo
];

export interface GroupedBarChartData {
  name: string; // 응답 옵션 (예: "매우 그렇다")
  [segmentKey: string]: string | number; // 세그먼트별 값 (예: { "여성": 45, "남성": 32 })
}

interface GroupedBarChartProps {
  data: GroupedBarChartData[];
  segments: string[]; // 세그먼트 목록 (예: ["여성", "남성"])
  xLabel?: string;
  yLabel?: string;
  showPercentage?: boolean;
  height?: number;
}

export function GroupedBarChart({
  data,
  segments,
  xLabel,
  yLabel = '비율 (%)',
  height = 300,
}: GroupedBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart
        data={data}
        margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#6B7280' }}
          angle={-45}
          textAnchor="end"
          height={60}
          interval={0}
          label={
            xLabel
              ? { value: xLabel, position: 'bottom', offset: 40, fill: '#374151' }
              : undefined
          }
        />
        <YAxis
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
            fontSize: '12px',
          }}
          formatter={(value, name) => {
            const numValue = typeof value === 'number' ? value : 0;
            return [`${numValue.toFixed(1)}%`, name];
          }}
        />
        <Legend
          wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }}
        />
        {segments.map((segment, index) => (
          <Bar
            key={segment}
            dataKey={segment}
            name={segment}
            fill={SEGMENT_COLORS[index % SEGMENT_COLORS.length]}
            radius={[2, 2, 0, 0]}
          />
        ))}
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

// 연속형 변수용 평균 비교 차트
export interface SegmentMeanData {
  segment: string;
  mean: number;
  sd: number;
  n: number;
}

interface SegmentMeanChartProps {
  data: SegmentMeanData[];
  variableName?: string;
  height?: number;
}

export function SegmentMeanChart({
  data,
  variableName,
  height = 200,
}: SegmentMeanChartProps) {
  const chartData = data.map((d) => ({
    name: d.segment,
    평균: d.mean,
    n: d.n,
    sd: d.sd,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 10, right: 60, left: 80, bottom: 10 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis
          type="number"
          tick={{ fontSize: 11, fill: '#6B7280' }}
          label={
            variableName
              ? { value: '평균', position: 'bottom', offset: -5, fill: '#374151', fontSize: 11 }
              : undefined
          }
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fontSize: 12, fill: '#6B7280' }}
          width={75}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            fontSize: '12px',
          }}
          formatter={(value, _name, props) => {
            const numValue = typeof value === 'number' ? value : 0;
            const payload = props?.payload as { sd?: number; n?: number } | undefined;
            const sd = payload?.sd ?? 0;
            const n = payload?.n ?? 0;
            return [`M=${numValue.toFixed(2)}, SD=${sd.toFixed(2)} (n=${n})`, ''];
          }}
        />
        <Bar
          dataKey="평균"
          radius={[0, 4, 4, 0]}
        >
          {chartData.map((_, index) => (
            <rect
              key={`cell-${index}`}
              fill={SEGMENT_COLORS[index % SEGMENT_COLORS.length]}
            />
          ))}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
