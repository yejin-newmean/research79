import { useMemo } from 'react';
import { Table2, Info } from 'lucide-react';
import { ResultCard } from './ResultCard';
import { useStore } from '../../store/useStore';
import { BarChart, PieChart } from '../charts';

interface CrosstabResultProps {
  isPreviewMode: boolean;
}

export function CrosstabResult({ isPreviewMode }: CrosstabResultProps) {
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
      colVariable: pivotColVar,
      rowValues,
      colValues: colVariable ? colValues : ['total'],
      counts,
      rowTotals,
      colTotals,
      grandTotal,
      totalRows,
    };
  }, [sampledDataset, pivotRowVar, pivotColVar]);

  // 셀 표시 형식
  const formatCell = (count: number, total: number) => {
    if (pivotDisplayMode === 'count') {
      return count.toLocaleString();
    } else if (pivotDisplayMode === 'percentage') {
      return total > 0 ? `${((count / total) * 100).toFixed(1)}%` : '0%';
    } else {
      // both
      return (
        <div className="text-center">
          <div className="font-medium">{count.toLocaleString()}</div>
          <div className="text-xs text-gray-500">
            {total > 0 ? `${((count / total) * 100).toFixed(1)}%` : '0%'}
          </div>
        </div>
      );
    }
  };

  // 교차표가 선택되지 않은 경우 안내 표시
  if (!pivotData) {
    return (
      <div className="space-y-6">
        {/* 안내 메시지 */}
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6 border border-purple-200">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Table2 className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">교차분석이란?</h3>
              <p className="text-sm text-gray-600 leading-relaxed mb-3">
                두 개의 범주형 변수 간의 관계를 분석하는 방법이에요.<br />
                예를 들어 "성별"과 "제품 선호도"의 관계를 알고 싶을 때 사용해요.
              </p>
              <div className="flex items-center gap-2 p-3 bg-white rounded-lg border border-purple-100">
                <Info className="w-4 h-4 text-purple-500 flex-shrink-0" />
                <span className="text-sm text-purple-700">
                  왼쪽에서 행 변수와 열 변수를 선택해주세요.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 예시 */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h4 className="text-sm font-semibold text-gray-700 mb-4">교차표 예시</h4>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-3 py-2 border border-gray-200"></th>
                  <th className="px-3 py-2 border border-gray-200 text-center">제품A</th>
                  <th className="px-3 py-2 border border-gray-200 text-center">제품B</th>
                  <th className="px-3 py-2 border border-gray-200 text-center bg-gray-100">합계</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-3 py-2 border border-gray-200 font-medium bg-gray-50">남성</td>
                  <td className="px-3 py-2 border border-gray-200 text-center">45</td>
                  <td className="px-3 py-2 border border-gray-200 text-center">30</td>
                  <td className="px-3 py-2 border border-gray-200 text-center bg-gray-100">75</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 border border-gray-200 font-medium bg-gray-50">여성</td>
                  <td className="px-3 py-2 border border-gray-200 text-center">25</td>
                  <td className="px-3 py-2 border border-gray-200 text-center">50</td>
                  <td className="px-3 py-2 border border-gray-200 text-center bg-gray-100">75</td>
                </tr>
                <tr className="bg-gray-100">
                  <td className="px-3 py-2 border border-gray-200 font-medium">합계</td>
                  <td className="px-3 py-2 border border-gray-200 text-center">70</td>
                  <td className="px-3 py-2 border border-gray-200 text-center">80</td>
                  <td className="px-3 py-2 border border-gray-200 text-center font-bold">150</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500 mt-3">
            이 예시에서 남성은 제품A를, 여성은 제품B를 더 선호하는 경향을 볼 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  // 결과 표시
  const isCrosstab = pivotData.colVariable !== null;

  // 차트용 데이터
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
          ? `교차표: ${pivotData.rowVariable} × ${pivotData.colVariable}`
          : `빈도표: ${pivotData.rowVariable}`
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
                {/* 첫 번째 행: 열 변수 질문 */}
                <tr className="bg-gray-100">
                  <th
                    colSpan={2}
                    rowSpan={2}
                    className="px-4 py-3 text-sm text-gray-400 border border-gray-200 bg-white"
                  >
                  </th>
                  <th
                    colSpan={pivotData.colValues.length}
                    className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border border-gray-200"
                  >
                    {pivotData.colVariable}
                  </th>
                  <th
                    rowSpan={2}
                    className="px-4 py-3 text-center text-sm font-semibold text-gray-700 border border-gray-200 bg-gray-200"
                  >
                    합계
                  </th>
                </tr>
                {/* 두 번째 행: 열 범주값들 */}
                <tr className="bg-gray-50">
                  {pivotData.colValues.map((cv) => (
                    <th key={cv} className="px-4 py-3 text-center text-sm font-medium text-gray-700 border border-gray-200">
                      {cv}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pivotData.rowValues.map((rv, rowIdx) => (
                  <tr key={rv} className="hover:bg-gray-50">
                    {/* 행 변수 질문 (첫 번째 행에서만 rowSpan으로 병합) */}
                    {rowIdx === 0 && (
                      <td
                        rowSpan={pivotData.rowValues.length}
                        className="px-4 py-3 text-sm font-semibold text-gray-700 border border-gray-200 bg-gray-50 align-middle"
                        style={{ writingMode: 'horizontal-tb', maxWidth: '150px' }}
                      >
                        {pivotData.rowVariable}
                      </td>
                    )}
                    {/* 행 범주값 */}
                    <td className="px-4 py-3 text-sm font-medium text-gray-700 border border-gray-200 bg-gray-50">
                      {rv}
                    </td>
                    {/* 데이터 셀들 */}
                    {pivotData.colValues.map((cv) => (
                      <td key={cv} className="px-4 py-3 text-sm text-gray-800 border border-gray-200 text-center">
                        {formatCell(pivotData.counts[rv][cv], pivotData.grandTotal)}
                      </td>
                    ))}
                    {/* 행 합계 */}
                    <td className="px-4 py-3 text-sm font-medium text-gray-800 border border-gray-200 text-center bg-gray-100">
                      {formatCell(pivotData.rowTotals[rv], pivotData.grandTotal)}
                    </td>
                  </tr>
                ))}
                {/* 열 합계 행 */}
                <tr className="bg-gray-200">
                  <td
                    colSpan={2}
                    className="px-4 py-3 text-sm font-semibold text-gray-700 border border-gray-200"
                  >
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
                      {pivotData.rowVariable}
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
              <h5 className="text-sm font-medium text-gray-700 mb-4">응답 분포</h5>
              {chartData.length <= 6 ? (
                <PieChart
                  data={chartData.map((d) => ({ name: d.name, value: d.value }))}
                />
              ) : (
                <BarChart
                  data={chartData.map((d) => ({ name: d.name, value: d.percentage }))}
                  xLabel={pivotData.rowVariable}
                  yLabel="비율 (%)"
                />
              )}
            </div>
          </div>
        )}

        {/* 안내 */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="text-xs text-gray-500">
            왼쪽 사이드바에서 변수를 변경하거나 표시 형식을 조정할 수 있어요.
          </p>
        </div>
      </div>
    </ResultCard>
  );
}
