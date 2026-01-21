import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';

interface HorizontalBarChartProps {
  data: { name: string; value: number; percentage: number }[];
}

// 기본 막대 색상 (파랑)
const BAR_COLOR = '#2471A3';

export function HorizontalBarChart({
  data,
}: HorizontalBarChartProps) {
  // 데이터 내림차순 정렬
  const sortedData = [...data].sort((a, b) => b.value - a.value);

  // 차트 높이 계산 (항목당 40px, 최소 200px)
  const chartHeight = Math.max(200, sortedData.length * 40 + 60);

  // Y축 라벨 최대 너비 계산
  const maxLabelLength = Math.max(...sortedData.map((d) => d.name.length));
  const leftMargin = Math.min(Math.max(maxLabelLength * 8, 100), 200);

  // 커스텀 라벨 렌더러 - 막대 바깥 오른쪽에 "47 (48%)" 형식으로 표시
  const renderCustomLabel = (props: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    index?: number;
  }) => {
    const { x = 0, y = 0, width = 0, height = 0, index = 0 } = props;

    const item = sortedData[index];
    if (!item) return null;

    // Google Forms 스타일: "47 (48%)"
    const label = `${item.value} (${Math.round(item.percentage)}%)`;

    return (
      <text
        x={x + width + 8}
        y={y + height / 2}
        fill="#374151"
        fontSize={12}
        dominantBaseline="middle"
      >
        {label}
      </text>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <RechartsBarChart
        data={sortedData}
        layout="vertical"
        margin={{ top: 10, right: 100, left: leftMargin, bottom: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fontSize: 12, fill: '#6B7280' }}
          domain={[0, 'auto']}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fontSize: 12, fill: '#374151' }}
          width={leftMargin - 10}
          tickFormatter={(value) => {
            // 긴 텍스트 줄임
            if (value.length > 25) {
              return value.substring(0, 22) + '...';
            }
            return value;
          }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #dadce0',
            borderRadius: '4px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            padding: '10px 14px',
          }}
          formatter={(_, __, props) => {
            const item = props.payload as { value: number; percentage: number };
            return [
              `${item.value}명 (${item.percentage.toFixed(1)}%)`,
              '선택 수',
            ];
          }}
          labelFormatter={(label) => String(label)}
        />
        <Bar
          dataKey="value"
          fill={BAR_COLOR}
          radius={[0, 4, 4, 0]}
          barSize={24}
        >
          <LabelList
            content={(props) => renderCustomLabel(props as Parameters<typeof renderCustomLabel>[0])}
          />
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
