import { useState, useMemo } from 'react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface DataItem {
  name: string;
  value: number;
  percentage?: number;
}

interface PieChartProps {
  data: DataItem[];
  othersThreshold?: number; // 기타로 묶을 기준 퍼센트 (기본 1%)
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

// 기타 항목 전용 색상 (회색)
const OTHERS_COLOR = '#9E9E9E';

// 색상을 연하게 만드는 함수
const getLighterColor = (color: string, opacity: number = 0.4) => {
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

// 퍼센트 라벨 렌더링
const renderLabel = (props: {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
}) => {
  const { cx = 0, cy = 0, midAngle = 0, innerRadius = 0, outerRadius = 0, percent = 0 } = props;

  // 5% 미만이면 라벨 표시 안함
  if (percent < 0.05) return null;

  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={12}
      fontWeight={500}
    >
      {`${(percent * 100).toFixed(1)}%`}
    </text>
  );
};

interface ProcessedDataItem extends DataItem {
  displayPercent: number;
  color: string;
  isOthers?: boolean;
  othersDetails?: { name: string; value: number; percent: number }[];
  [key: string]: unknown; // Recharts 호환성을 위한 인덱스 시그니처
}

export function PieChart({ data, othersThreshold = 1 }: PieChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showOthersDetail, setShowOthersDetail] = useState(false);

  // 총합 계산
  const total = data.reduce((sum, d) => sum + d.value, 0);

  // 데이터 처리: 1% 이하 항목을 "기타"로 묶기
  const { processedData, othersItems } = useMemo(() => {
    const withPercent = data.map((item) => ({
      ...item,
      displayPercent: total > 0 ? (item.value / total) * 100 : 0,
    }));

    // 기준 이상과 미만으로 분리
    const mainItems = withPercent.filter((item) => item.displayPercent >= othersThreshold);
    const smallItems = withPercent.filter((item) => item.displayPercent < othersThreshold);

    // 기타 항목 합계
    const othersValue = smallItems.reduce((sum, item) => sum + item.value, 0);
    const othersPercent = total > 0 ? (othersValue / total) * 100 : 0;

    // 색상 할당 및 정렬
    let colorIndex = 0;
    const processed: ProcessedDataItem[] = mainItems
      .sort((a, b) => b.value - a.value)
      .map((item) => ({
        ...item,
        color: COLORS[colorIndex++ % COLORS.length],
        isOthers: false,
      }));

    // 기타 항목이 있으면 추가
    if (smallItems.length > 0 && othersValue > 0) {
      processed.push({
        name: '기타',
        value: othersValue,
        displayPercent: othersPercent,
        color: OTHERS_COLOR,
        isOthers: true,
        othersDetails: smallItems.map((item) => ({
          name: item.name,
          value: item.value,
          percent: item.displayPercent,
        })),
      });
    }

    return {
      processedData: processed,
      othersItems: smallItems.map((item) => ({
        name: item.name,
        value: item.value,
        percent: item.displayPercent,
      })),
    };
  }, [data, total, othersThreshold]);

  // Pie 클릭 핸들러
  const handlePieClick = (entry: ProcessedDataItem) => {
    if (entry.isOthers) {
      setShowOthersDetail(true);
    }
  };

  // 커스텀 Legend 렌더링
  const renderLegend = () => {
    const itemHeight = 24;
    const maxVisibleItems = 12;
    const needsScroll = processedData.length > maxVisibleItems;

    return (
      <div style={{
        position: 'relative',
        paddingLeft: '16px',
      }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          maxHeight: `${maxVisibleItems * itemHeight}px`,
          overflowY: needsScroll ? 'auto' : 'visible',
          paddingRight: needsScroll ? '8px' : '0',
        }}>
          {processedData.map((item, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                height: `${itemHeight}px`,
                flexShrink: 0,
                cursor: item.isOthers ? 'pointer' : 'default',
              }}
              onClick={() => {
                if (item.isOthers) {
                  setShowOthersDetail(true);
                }
              }}
            >
              <div style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: item.color,
                flexShrink: 0,
              }} />
              <span style={{
                color: item.isOthers ? '#666' : '#333',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '160px',
                fontStyle: item.isOthers ? 'italic' : 'normal',
              }}>
                {item.name} ({item.value}, {item.displayPercent.toFixed(1)}%)
                {item.isOthers && ' ▸'}
              </span>
            </div>
          ))}
        </div>
        {needsScroll && (
          <div style={{
            position: 'absolute',
            bottom: '0',
            left: '16px',
            right: '0',
            height: '24px',
            background: 'linear-gradient(transparent, rgba(255,255,255,0.9))',
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            paddingBottom: '2px',
          }}>
            <span style={{ fontSize: '10px', color: '#888' }}>▼ 스크롤</span>
          </div>
        )}
      </div>
    );
  };

  // 차트 높이 계산
  const minHeight = 260;
  const legendHeight = Math.min(processedData.length, 12) * 28;
  const chartHeight = Math.max(minHeight, legendHeight + 40);

  return (
    <div style={{ position: 'relative' }}>
      <ResponsiveContainer width="100%" height={chartHeight}>
        <RechartsPieChart>
          {/* 호버 효과용 외곽선 Pie */}
          {activeIndex !== null && (
            <Pie
              data={processedData}
              cx="35%"
              cy="50%"
              innerRadius={103}
              outerRadius={112}
              dataKey="value"
              isAnimationActive={false}
            >
              {processedData.map((entry, index) => (
                <Cell
                  key={`outline-${index}`}
                  fill={index === activeIndex ? getLighterColor(entry.color, 0.5) : 'transparent'}
                />
              ))}
            </Pie>
          )}
          {/* 메인 Pie */}
          <Pie
            data={processedData}
            cx="35%"
            cy="50%"
            labelLine={false}
            label={renderLabel}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
            stroke="white"
            strokeWidth={2}
            onMouseEnter={(_, index) => setActiveIndex(index)}
            onMouseLeave={() => setActiveIndex(null)}
            onClick={(data) => handlePieClick(data as ProcessedDataItem)}
            style={{ cursor: 'pointer' }}
          >
            {processedData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color}
                style={{ cursor: entry.isOthers ? 'pointer' : 'default' }}
              />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload as ProcessedDataItem;
                const percent = item.displayPercent?.toFixed(1) ?? '0.0';
                return (
                  <div style={{
                    position: 'relative',
                    backgroundColor: 'white',
                    color: '#333',
                    padding: '10px 14px',
                    borderRadius: '4px',
                    fontSize: '13px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    border: '1px solid #dadce0',
                  }}>
                    <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                      {item.name}
                      {item.isOthers && <span style={{ fontWeight: 400, color: '#666' }}> (클릭하여 상세보기)</span>}
                    </div>
                    <div style={{ color: '#5f6368' }}>{item.value} ({percent}%)</div>
                    {item.isOthers && item.othersDetails && (
                      <div style={{ marginTop: '6px', fontSize: '11px', color: '#888' }}>
                        {item.othersDetails.length}개 항목 포함
                      </div>
                    )}
                    <div style={{
                      position: 'absolute',
                      bottom: '-8px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 0,
                      height: 0,
                      borderLeft: '8px solid transparent',
                      borderRight: '8px solid transparent',
                      borderTop: '8px solid white',
                      filter: 'drop-shadow(0 2px 1px rgba(0,0,0,0.1))',
                    }} />
                  </div>
                );
              }
              return null;
            }}
            position={{ y: -10 }}
          />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            content={renderLegend}
          />
        </RechartsPieChart>
      </ResponsiveContainer>

      {/* 기타 상세 모달 */}
      {showOthersDetail && othersItems.length > 0 && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setShowOthersDetail(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '400px',
              width: '90%',
              maxHeight: '80vh',
              overflow: 'auto',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
            }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#333' }}>
                기타 항목 ({othersItems.length}개)
              </h3>
              <button
                onClick={() => setShowOthersDetail(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#666',
                  padding: '0 4px',
                }}
              >
                ×
              </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#666' }}>
              1% 미만의 응답 항목입니다.
            </p>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e0e0e0' }}>
                  <th style={{ textAlign: 'left', padding: '8px 4px', color: '#666' }}>항목</th>
                  <th style={{ textAlign: 'right', padding: '8px 4px', color: '#666' }}>빈도</th>
                  <th style={{ textAlign: 'right', padding: '8px 4px', color: '#666' }}>비율</th>
                </tr>
              </thead>
              <tbody>
                {othersItems
                  .sort((a, b) => b.value - a.value)
                  .map((item, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '10px 4px', color: '#333' }}>{item.name}</td>
                      <td style={{ textAlign: 'right', padding: '10px 4px', color: '#333' }}>{item.value}</td>
                      <td style={{ textAlign: 'right', padding: '10px 4px', color: '#666' }}>
                        {item.percent.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid #e0e0e0', fontWeight: 600 }}>
                  <td style={{ padding: '10px 4px', color: '#333' }}>합계</td>
                  <td style={{ textAlign: 'right', padding: '10px 4px', color: '#333' }}>
                    {othersItems.reduce((sum, item) => sum + item.value, 0)}
                  </td>
                  <td style={{ textAlign: 'right', padding: '10px 4px', color: '#666' }}>
                    {othersItems.reduce((sum, item) => sum + item.percent, 0).toFixed(2)}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
