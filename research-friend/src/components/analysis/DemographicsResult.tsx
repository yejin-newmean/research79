import { useMemo } from 'react';
import { Table2, BarChart3, Info, ArrowRight } from 'lucide-react';
import type { DemographicsResult as DemographicsResultType } from '../../types';
import { ResultCard } from './ResultCard';
import { useStore } from '../../store/useStore';
import { BarChart, PieChart } from '../charts';

interface DemographicsResultProps {
  result: DemographicsResultType;
  isPreviewMode: boolean;
  availableVariables?: { name: string; shortName: string }[];
  onRefresh?: () => void;
}

// 짧은 이름 생성
function getShortName(name: string): string {
  const withoutNumber = name.replace(/^\d+[\.\)\s]+/, '').trim();
  const koreanKeywords = ['성별', '나이', '연령', '학년', '학력', '직업', '전공', '지역', '흡연', '음주'];
  for (const kw of koreanKeywords) {
    if (withoutNumber.includes(kw)) return kw;
  }
  if (withoutNumber.length <= 15) return withoutNumber;
  return withoutNumber.slice(0, 15) + '...';
}

export function DemographicsResult({
  result,
  isPreviewMode,
}: DemographicsResultProps) {
  const sampledDataset = useStore((s) => s.sampledDataset);
  const pivotRowVar = useStore((s) => s.pivotRowVar);
  const pivotColVar = useStore((s) => s.pivotColVar);
  const pivotDisplayMode = useStore((s) => s.pivotDisplayMode);

  // 피벗 테이블 데이터 계산
  const pivotData = useMemo(() => {
    if (!sampledDataset || !pivotRowVar) return null;

    const rowVariable = sampledDataset.variables.find((v) => v.name === pivotRowVar);
    const colVariable = pivotColVar
      ? sampledDataset.variables.find((v) => v.name === pivotColVar)
      : null;

    if (!rowVariable) return null;

    // 행 값 추출 (고유값)
    const rowValuesSet = new Set<string>();
    rowVariable.values.forEach((v) => {
      if (v !== null && v !== '' && v !== undefined) {
        rowValuesSet.add(String(v));
      }
    });
    const rowValues = Array.from(rowValuesSet).sort();

    // 열 값 추출 (교차표인 경우)
    const colValues: string[] = [];
    if (colVariable) {
      const colValuesSet = new Set<string>();
      colVariable.values.forEach((v) => {
        if (v !== null && v !== '' && v !== undefined) {
          colValuesSet.add(String(v));
        }
      });
      colValues.push(...Array.from(colValuesSet).sort());
    }

    // 빈도 계산
    const totalRows = sampledDataset.rows.length;
    const counts: Record<string, Record<string, number>> = {};
    const rowTotals: Record<string, number> = {};
    const colTotals: Record<string, number> = {};
    let grandTotal = 0;

    // 초기화
    rowValues.forEach((rv) => {
      counts[rv] = {};
      rowTotals[rv] = 0;
      if (colVariable) {
        colValues.forEach((cv) => {
          counts[rv][cv] = 0;
        });
      } else {
        counts[rv]['total'] = 0;
      }
    });
    if (colVariable) {
      colValues.forEach((cv) => {
        colTotals[cv] = 0;
      });
    }

    // 카운트
    sampledDataset.rows.forEach((row) => {
      const rowVal = row[pivotRowVar];
      if (rowVal === null || rowVal === '' || rowVal === undefined) return;

      const rowKey = String(rowVal);
      if (!counts[rowKey]) return;

      if (colVariable && pivotColVar) {
        const colVal = row[pivotColVar];
        if (colVal === null || colVal === '' || colVal === undefined) return;

        const colKey = String(colVal);
        if (counts[rowKey][colKey] !== undefined) {
          counts[rowKey][colKey]++;
          rowTotals[rowKey]++;
          colTotals[colKey]++;
          grandTotal++;
        }
      } else {
        counts[rowKey]['total']++;
        rowTotals[rowKey]++;
        grandTotal++;
      }
    });

    return {
      rowVariable: pivotRowVar,
      rowShortName: getShortName(pivotRowVar),
      colVariable: pivotColVar,
      colShortName: pivotColVar ? getShortName(pivotColVar) : null,
      rowValues,
      colValues: colVariable ? colValues : ['total'],
      counts,
      rowTotals,
      colTotals,
      grandTotal,
      totalRows,
    };
  }, [sampledDataset, pivotRowVar, pivotColVar]);

  // 피벗 테이블이 선택되지 않은 경우 안내 메시지
  if (!pivotRowVar) {
    return (
      <ResultCard title="응답자 특성 분석" isPreviewMode={isPreviewMode}>
        <div className="flex flex-col items-center justify-center py-12 text-gray-500">
          <Table2 className="w-16 h-16 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-700 mb-2">피벗 테이블 분석</h3>
          <p className="text-sm text-center max-w-md mb-4">
            왼쪽 사이드바에서 <strong>행 변수</strong>를 선택하면
            응답자 특성을 분석할 수 있습니다.
          </p>
          <div className="flex items-center gap-2 text-blue-600 text-sm">
            <ArrowRight className="w-4 h-4" />
            <span>열 변수를 추가로 선택하면 교차표 분석이 가능합니다</span>
          </div>
        </div>
      </ResultCard>
    );
  }

  if (!pivotData) {
    return (
      <ResultCard title="응답자 특성 분석" isPreviewMode={isPreviewMode}>
        <div className="text-center py-8 text-gray-500">
          데이터를 불러오는 중...
        </div>
      </ResultCard>
    );
  }

  // 셀 값 포맷팅
  const formatCell = (count: number, total: number) => {
    const percentage = total > 0 ? (count / total) * 100 : 0;

    if (pivotDisplayMode === 'count') {
      return <span className="font-medium">{count}</span>;
    } else if (pivotDisplayMode === 'percentage') {
      return <span className="font-medium">{percentage.toFixed(1)}%</span>;
    } else {
      return (
        <div className="text-center">
          <div className="font-medium">{count}</div>
          <div className="text-xs text-gray-500">({percentage.toFixed(1)}%)</div>
        </div>
      );
    }
  };

  // 교차표가 아닌 경우 (단일 변수 빈도 분석)
  const isCrosstab = !!pivotColVar;

  // 차트 데이터
  const chartData = pivotData.rowValues.map((rv) => ({
    name: rv,
    value: pivotData.rowTotals[rv],
    percentage: pivotData.grandTotal > 0
      ? (pivotData.rowTotals[rv] / pivotData.grandTotal) * 100
      : 0,
  }));

  return (
    <ResultCard
      title={
        isCrosstab
          ? `교차표 분석: ${pivotData.rowShortName} × ${pivotData.colShortName}`
          : `빈도 분석: ${pivotData.rowShortName}`
      }
      isPreviewMode={isPreviewMode}
    >
      <div className="space-y-6">
        {/* 요약 정보 */}
        <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex-1">
            <div className="text-sm text-blue-600">분석 대상</div>
            <div className="text-lg font-bold text-blue-900">
              {pivotData.grandTotal.toLocaleString()}명
              <span className="text-sm font-normal text-blue-600 ml-2">
                (전체 {pivotData.totalRows.toLocaleString()}명 중 {((pivotData.grandTotal / pivotData.totalRows) * 100).toFixed(1)}%)
              </span>
            </div>
          </div>
          {!isCrosstab && (
            <div className="text-right">
              <div className="text-sm text-blue-600">응답 범주</div>
              <div className="text-lg font-bold text-blue-900">{pivotData.rowValues.length}개</div>
            </div>
          )}
        </div>

        {/* 교차표 또는 빈도표 */}
        {isCrosstab ? (
          // 교차표
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border border-gray-200">
                    {pivotData.rowShortName} \ {pivotData.colShortName}
                  </th>
                  {pivotData.colValues.map((cv) => (
                    <th key={cv} className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border border-gray-200">
                      {cv}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border border-gray-200 bg-gray-200">
                    합계
                  </th>
                </tr>
              </thead>
              <tbody>
                {pivotData.rowValues.map((rv) => (
                  <tr key={rv} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-700 border border-gray-200 bg-gray-50">
                      {rv}
                    </td>
                    {pivotData.colValues.map((cv) => (
                      <td key={cv} className="px-4 py-3 text-sm text-gray-800 border border-gray-200 text-center">
                        {formatCell(pivotData.counts[rv][cv], pivotData.grandTotal)}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-sm font-medium text-gray-800 border border-gray-200 text-center bg-gray-100">
                      {formatCell(pivotData.rowTotals[rv], pivotData.grandTotal)}
                    </td>
                  </tr>
                ))}
                {/* 열 합계 행 */}
                <tr className="bg-gray-200">
                  <td className="px-4 py-3 text-sm font-semibold text-gray-700 border border-gray-200">
                    합계
                  </td>
                  {pivotData.colValues.map((cv) => (
                    <td key={cv} className="px-4 py-3 text-sm font-medium text-gray-800 border border-gray-200 text-center">
                      {formatCell(pivotData.colTotals[cv], pivotData.grandTotal)}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-sm font-bold text-gray-900 border border-gray-200 text-center bg-gray-300">
                    {pivotData.grandTotal}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          // 단일 변수 빈도 분석 (테이블 + 차트)
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 빈도표 */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border border-gray-200">
                      {pivotData.rowShortName}
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border border-gray-200">
                      빈도
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700 border border-gray-200">
                      비율
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border border-gray-200 w-32">
                      분포
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pivotData.rowValues.map((rv) => {
                    const count = pivotData.rowTotals[rv];
                    const percentage = pivotData.grandTotal > 0
                      ? (count / pivotData.grandTotal) * 100
                      : 0;

                    return (
                      <tr key={rv} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-700 border border-gray-200">
                          {rv}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-800 border border-gray-200 text-right">
                          {count.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-800 border border-gray-200 text-right">
                          {percentage.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 border border-gray-200">
                          <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {/* 합계 행 */}
                  <tr className="bg-gray-100">
                    <td className="px-4 py-3 text-sm font-semibold text-gray-700 border border-gray-200">
                      합계
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-800 border border-gray-200 text-right">
                      {pivotData.grandTotal.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-800 border border-gray-200 text-right">
                      100.0%
                    </td>
                    <td className="px-4 py-3 border border-gray-200"></td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 차트 */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                분포 차트
              </h4>
              {chartData.length <= 6 ? (
                <PieChart
                  data={chartData}
                />
              ) : (
                <BarChart
                  data={chartData}
                />
              )}
            </div>
          </div>
        )}

        {/* 안내 메시지 */}
        <div className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>
            {isCrosstab ? (
              <>
                교차표는 두 범주형 변수 간의 관계를 보여줍니다.
                각 셀의 빈도/비율로 두 변수의 연관성을 파악할 수 있습니다.
              </>
            ) : (
              <>
                빈도 분석은 각 범주별 응답 수와 비율을 보여줍니다.
                사이드바에서 열 변수를 선택하면 교차표 분석이 가능합니다.
              </>
            )}
          </div>
        </div>
      </div>
    </ResultCard>
  );
}
