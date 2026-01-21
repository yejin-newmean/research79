import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface HistogramProps {
  data: number[];
  bins?: number;
  xLabel?: string;
  yLabel?: string;
  color?: string;
  isLikert?: boolean; // 리커트 척도 여부
  likertLabels?: { [point: number]: string }; // 리커트 척도 라벨
}

// 일반 히스토그램 데이터 생성
function createHistogramData(data: number[], bins: number) {
  if (data.length === 0) return [];

  const min = Math.min(...data);
  const max = Math.max(...data);
  const binWidth = (max - min) / bins || 1;

  const histogram: { range: string; count: number; from: number; to: number }[] = [];

  for (let i = 0; i < bins; i++) {
    const from = min + i * binWidth;
    const to = min + (i + 1) * binWidth;
    histogram.push({
      range: `${from.toFixed(1)}-${to.toFixed(1)}`,
      count: 0,
      from,
      to,
    });
  }

  data.forEach((value) => {
    const binIndex = Math.min(
      Math.floor((value - min) / binWidth),
      bins - 1
    );
    if (binIndex >= 0 && binIndex < histogram.length) {
      histogram[binIndex].count++;
    }
  });

  return histogram;
}

// 리커트 척도용 빈도 데이터 생성 (1,2,3,4,5 또는 1~7 등)
function createLikertData(data: number[]) {
  if (data.length === 0) return [];

  const min = Math.min(...data);
  const max = Math.max(...data);

  // 정수 값들의 빈도 계산
  const counts = new Map<number, number>();

  // min부터 max까지 모든 정수에 대해 0으로 초기화
  for (let i = Math.floor(min); i <= Math.ceil(max); i++) {
    counts.set(i, 0);
  }

  // 실제 값 카운트 (반올림하여 정수로)
  data.forEach((value) => {
    const rounded = Math.round(value);
    counts.set(rounded, (counts.get(rounded) || 0) + 1);
  });

  // 배열로 변환하고 정렬
  return Array.from(counts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([value, count]) => ({
      value,
      label: String(value),
      count,
    }));
}

export function Histogram({
  data,
  bins = 10,
  xLabel,
  yLabel = '빈도',
  color = '#2471A3',
  isLikert = false,
  likertLabels,
}: HistogramProps) {
  const histogramData = isLikert ? createLikertData(data) : createHistogramData(data, bins);

  // 라벨 포맷터 (리커트 라벨이 있으면 표시)
  const formatLikertLabel = (value: number | string) => {
    const point = Number(value);
    if (likertLabels && likertLabels[point]) {
      return `${point}: ${likertLabels[point]}`;
    }
    return String(value);
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={histogramData}
        margin={{ top: 20, right: 30, left: 20, bottom: isLikert ? 40 : 60 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
        <XAxis
          dataKey={isLikert ? 'label' : 'range'}
          tick={{ fontSize: isLikert ? 12 : 10, fill: '#6B7280' }}
          angle={isLikert ? 0 : -45}
          textAnchor={isLikert ? 'middle' : 'end'}
          height={isLikert ? 40 : 60}
          label={
            xLabel
              ? { value: xLabel, position: 'bottom', offset: isLikert ? 10 : 40, fill: '#374151', fontSize: 12 }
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
          formatter={(value) => [`${value}명`, '응답 수']}
          labelFormatter={(label) => isLikert ? formatLikertLabel(label) : String(label)}
        />
        <Bar dataKey="count" fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
