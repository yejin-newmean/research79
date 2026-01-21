import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

interface BarChartProps {
  data: { name: string; value: number; percentage?: number }[];
  xLabel?: string;
  yLabel?: string;
  color?: string;
  showPercentage?: boolean;
}

// 차트 색상 팔레트 (파랑 #2471A3, 빨강 #EF4444 기준)
const COLORS = [
  '#2471A3', // blue (primary)
  '#EF4444', // red
  '#F59E0B', // amber
  '#10B981', // emerald
  '#8B5CF6', // violet
  '#06B6D4', // cyan
  '#F97316', // orange
  '#84CC16', // lime
  '#EC4899', // pink
  '#6366F1', // indigo
];

export function BarChart({
  data,
  xLabel,
  yLabel = '빈도',
  color,
  showPercentage = true,
}: BarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsBarChart
        data={data}
        margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 12, fill: '#6B7280' }}
          angle={-45}
          textAnchor="end"
          height={60}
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
          }}
          formatter={(value, _name, props) => {
            const percentage = (props.payload as { percentage?: number }).percentage;
            if (showPercentage && percentage !== undefined) {
              return [`${value}명 (${percentage.toFixed(1)}%)`, '빈도'];
            }
            return [value, yLabel || '값'];
          }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={color || COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
