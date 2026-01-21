import { useRef, useMemo } from 'react';
import type { CorrelationMatrix } from '../../types';
import { CopyButton } from '../common/CopyButton';

interface HeatmapProps {
  data: CorrelationMatrix;
}

// 상관계수에 따른 색상
// 진한 파랑: #2471A3, 연한 파랑: #BCD4E3
// 진한 빨강: #EF4444, 연한 빨강: #EBC3BF
function getColor(value: number): string {
  const intensity = Math.min(Math.abs(value), 1);

  if (value >= 0) {
    // 양의 상관: 흰색(0) → 연한 빨강(0.5) → 진한 빨강(1)
    // 진한 빨강 #EF4444: rgb(239, 68, 68)
    // 연한 빨강 #EBC3BF: rgb(235, 195, 191)
    if (intensity <= 0.5) {
      // 0 ~ 0.5: 흰색 → 연한 빨강
      const t = intensity * 2;
      const r = Math.round(255 + (235 - 255) * t);
      const g = Math.round(255 + (195 - 255) * t);
      const b = Math.round(255 + (191 - 255) * t);
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      // 0.5 ~ 1: 연한 빨강 → 진한 빨강
      const t = (intensity - 0.5) * 2;
      const r = Math.round(235 + (239 - 235) * t);
      const g = Math.round(195 + (68 - 195) * t);
      const b = Math.round(191 + (68 - 191) * t);
      return `rgb(${r}, ${g}, ${b})`;
    }
  } else {
    // 음의 상관: 흰색(0) → 연한 파랑(-0.5) → 진한 파랑(-1)
    // 진한 파랑 #2471A3: rgb(36, 113, 163)
    // 연한 파랑 #BCD4E3: rgb(188, 212, 227)
    if (intensity <= 0.5) {
      // 0 ~ -0.5: 흰색 → 연한 파랑
      const t = intensity * 2;
      const r = Math.round(255 + (188 - 255) * t);
      const g = Math.round(255 + (212 - 255) * t);
      const b = Math.round(255 + (227 - 255) * t);
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      // -0.5 ~ -1: 연한 파랑 → 진한 파랑
      const t = (intensity - 0.5) * 2;
      const r = Math.round(188 + (36 - 188) * t);
      const g = Math.round(212 + (113 - 212) * t);
      const b = Math.round(227 + (163 - 227) * t);
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
}

// p-value 유의성 표시
function getSignificance(p: number): string {
  if (p < 0.001) return '***';
  if (p < 0.01) return '**';
  if (p < 0.05) return '*';
  return '';
}

export function Heatmap({ data }: HeatmapProps) {
  const { variables, matrix, pValues } = data;
  const heatmapRef = useRef<HTMLDivElement>(null);

  // 표 복사용 데이터 생성
  const tableData = useMemo(() => {
    const headers = ['', ...variables];
    const rows = variables.map((rowVar, i) => {
      const rowData: (string | number)[] = [rowVar];
      variables.forEach((_, j) => {
        if (i === j) {
          rowData.push('-');
        } else {
          const value = matrix[i][j];
          const pValue = pValues[i][j];
          const sig = pValue < 0.001 ? '***' : pValue < 0.01 ? '**' : pValue < 0.05 ? '*' : '';
          rowData.push(`${value.toFixed(3)}${sig}`);
        }
      });
      return rowData;
    });
    return { headers, rows };
  }, [variables, matrix, pValues]);

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        {/* 복사 버튼 */}
        <div className="flex items-center justify-end gap-2 mb-4">
          <CopyButton type="chart" targetRef={heatmapRef} />
          <CopyButton type="table" targetRef={heatmapRef} tableData={tableData} />
        </div>

        {/* 범례 */}
        <div className="flex items-center justify-center gap-4 mb-4 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#2471A3' }} />
            <span>-1 (음의 상관)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-white border border-gray-200" />
            <span>0</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#EF4444' }} />
            <span>+1 (양의 상관)</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mb-4 text-xs text-gray-500">
          <span>* p &lt; .05</span>
          <span>** p &lt; .01</span>
          <span>*** p &lt; .001</span>
        </div>

        {/* 히트맵 테이블 */}
        <div ref={heatmapRef} className="bg-white p-2">
        <table className="border-collapse w-full border border-gray-300">
          <thead>
            <tr>
              <th className="p-2 min-w-[200px] border border-gray-300 bg-gray-50" />
              {variables.map((v) => (
                <th
                  key={v}
                  className="p-2 text-xs font-medium text-gray-700 align-bottom border border-gray-300 bg-gray-50"
                >
                  <div className="min-w-[60px] max-w-[150px] break-words leading-tight text-center">
                    {v}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variables.map((rowVar, i) => (
              <tr key={rowVar}>
                <th className="p-2 text-xs font-medium text-gray-700 text-left align-middle border border-gray-300 bg-gray-50">
                  <div className="min-w-[200px] max-w-[300px] break-words leading-tight">
                    {rowVar}
                  </div>
                </th>
                {variables.map((colVar, j) => {
                  const value = matrix[i][j];
                  const pValue = pValues[i][j];
                  const sig = getSignificance(pValue);
                  const isDiagonal = i === j;

                  return (
                    <td
                      key={colVar}
                      className="p-1 text-center border border-gray-300"
                      title={isDiagonal ? `${rowVar} (자기 자신과의 상관)` : `${rowVar} × ${colVar}: r = ${value.toFixed(3)}, p = ${pValue.toFixed(4)}`}
                      style={{ backgroundColor: isDiagonal ? '#ffffff' : getColor(value) }}
                    >
                      <span className={`text-xs font-medium ${
                        isDiagonal
                          ? 'text-gray-400'
                          : (value > 0.5 || value < -0.5)
                            ? 'text-white'
                            : 'text-gray-800'
                      }`}>
                        {isDiagonal ? '-' : value.toFixed(3)}
                      </span>
                      {!isDiagonal && sig && (
                        <span className={`text-xs ml-0.5 ${value > 0.5 || value < -0.5 ? 'text-white/80' : 'text-gray-600'}`}>
                          {sig}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
