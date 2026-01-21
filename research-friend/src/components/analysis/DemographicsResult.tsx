import { useMemo } from 'react';
import { Table2, BarChart3, Info, ArrowRight, ChevronRight } from 'lucide-react';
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

// 괄호 안의 쉼표는 무시하고 복수선택 응답을 분리하는 함수
function splitCheckboxChoices(value: string): string[] {
  const placeholders: Record<string, string> = {};
  let counter = 0;

  const temp = value.replace(/\([^)]*\)/g, (match) => {
    const key = `__PAREN_${counter}__`;
    placeholders[key] = match;
    counter++;
    return key;
  });

  // 쉼표, 세미콜론 등으로 분리 (괄호 밖의 구분자만)
  const parts = temp.split(/\s*[,;،、·]\s*/).map((p) => p.trim()).filter((p) => p !== '');

  // 원래 괄호 내용 복원
  return parts.map((part) => {
    let result = part;
    for (const [key, original] of Object.entries(placeholders)) {
      result = result.replace(key, original);
    }
    return result;
  });
}

// 변수별 빈도 계산 함수 (복수선택 지원)
function calculateVariableFrequency(
  rows: Record<string, string | number | null>[],
  variableName: string,
  isCheckbox: boolean = false
): { value: string; count: number; percentage: number; isMultiResponse?: boolean }[] {
  const counts: Record<string, number> = {};
  let totalRespondents = 0;

  rows.forEach((row) => {
    const val = row[variableName];
    if (val !== null && val !== '' && val !== undefined) {
      totalRespondents++;

      if (isCheckbox) {
        // 복수선택: 괄호 안의 쉼표는 무시하고 분리
        const valueStr = String(val);
        const choices = splitCheckboxChoices(valueStr);
        const uniqueChoices = new Set(choices);
        uniqueChoices.forEach((choice) => {
          counts[choice] = (counts[choice] || 0) + 1;
        });
      } else {
        // 단일선택: 그대로 카운트
        const key = String(val);
        counts[key] = (counts[key] || 0) + 1;
      }
    }
  });

  return Object.entries(counts)
    .map(([value, count]) => ({
      value,
      count,
      percentage: totalRespondents > 0 ? (count / totalRespondents) * 100 : 0,
      isMultiResponse: isCheckbox,
    }))
    .sort((a, b) => b.count - a.count);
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

  // 전체 문항 요약 데이터 계산
  const allVariablesSummary = useMemo(() => {
    if (!sampledDataset || pivotRowVar) return null;

    const variables = sampledDataset.variables.filter((v) => !v.isMetadata);

    return variables.map((variable) => {
      // questionType이 'checkbox'이거나 질문에 "(복수선택" 문구가 있으면 복수선택
      const isCheckbox = variable.questionType === 'checkbox' ||
        variable.name.includes('복수선택') ||
        variable.name.includes('복수응답');
      const frequencies = calculateVariableFrequency(sampledDataset.rows, variable.name, isCheckbox);

      // 복수선택이 아닌 경우에만 총 응답 수 계산 (복수선택은 응답자 수 기준)
      const totalRespondents = sampledDataset.rows.filter(
        (row) => row[variable.name] !== null && row[variable.name] !== '' && row[variable.name] !== undefined
      ).length;
      const uniqueValues = frequencies.length;

      // 주관식 여부 판단: 텍스트 타입이거나, 고유값이 10개 초과하면서 응답의 30% 이상이 고유값인 경우
      const isOpenEnded = variable.type === 'text' ||
        (uniqueValues > 10 && totalRespondents > 0 && (uniqueValues / totalRespondents) > 0.3);

      // 주관식이면 상위 5개만, 아니면 전체 표시
      const displayValues = isOpenEnded ? frequencies.slice(0, 5) : frequencies;

      return {
        name: variable.name,
        type: variable.type,
        measurementLevel: variable.measurementLevel,
        totalRespondents,
        uniqueValues,
        displayValues,
        isOpenEnded,
        isCheckbox,
        missingCount: variable.missingCount,
      };
    });
  }, [sampledDataset, pivotRowVar]);

  const setPivotRowVar = useStore((s) => s.setPivotRowVar);

  // 피벗 테이블이 선택되지 않은 경우 전체 문항 요약 표시
  if (!pivotRowVar && allVariablesSummary) {
    const totalRows = sampledDataset?.totalRows || 0;

    return (
      <ResultCard title="응답자 특성 분석" isPreviewMode={isPreviewMode}>
        <div className="space-y-6">
          {/* 전체 요약 정보 */}
          <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex-1">
              <div className="text-sm text-blue-600">전체 응답자</div>
              <div className="text-2xl font-bold text-blue-900">
                {totalRows.toLocaleString()}명
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-blue-600">분석 가능 문항</div>
              <div className="text-2xl font-bold text-blue-900">
                {allVariablesSummary.length}개
              </div>
            </div>
          </div>

          {/* 안내 메시지 */}
          <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg text-sm text-amber-700 border border-amber-200">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              아래 카드를 클릭하면 해당 문항의 상세 빈도 분석을 볼 수 있습니다.
              사이드바에서 행/열 변수를 선택하여 교차표 분석도 가능합니다.
            </div>
          </div>

          {/* 문항별 요약 카드 그리드 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allVariablesSummary.map((variable) => (
              <div
                key={variable.name}
                onClick={() => setPivotRowVar(variable.name)}
                className="p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
              >
                {/* 문항 제목 - 전체 표시 */}
                <div className="flex items-start justify-between mb-3">
                  <h4 className="text-sm font-semibold text-gray-800 flex-1">
                    {variable.name}
                  </h4>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500 flex-shrink-0 ml-2" />
                </div>

                {/* 응답 통계 */}
                <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500 mb-3">
                  <span>응답자: <strong className="text-gray-700">{variable.totalRespondents}</strong></span>
                  <span>•</span>
                  <span>{variable.isCheckbox ? '선택지' : '범주'}: <strong className="text-gray-700">{variable.uniqueValues}</strong></span>
                  {variable.isCheckbox && (
                    <>
                      <span>•</span>
                      <span className="text-blue-600 font-medium">복수선택</span>
                    </>
                  )}
                  {variable.missingCount > 0 && (
                    <>
                      <span>•</span>
                      <span className="text-amber-600">결측: {variable.missingCount}</span>
                    </>
                  )}
                </div>

                {/* 응답 미니 바 차트 - 주관식 아니면 전체, 주관식이면 상위 5개 */}
                <div className="space-y-1.5">
                  {(() => {
                    // 복수선택일 경우 최대값 기준으로 바 너비 계산
                    const maxPercentage = Math.max(...variable.displayValues.map((v) => v.percentage), 100);
                    return variable.displayValues.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="w-24 text-xs text-gray-600 truncate" title={item.value}>
                          {item.value}
                        </div>
                        <div className="flex-1 h-4 bg-gray-100 rounded overflow-hidden">
                          <div
                            className={`h-full rounded transition-all ${variable.isCheckbox ? 'bg-green-400' : 'bg-blue-400'}`}
                            style={{ width: `${(item.percentage / maxPercentage) * 100}%` }}
                          />
                        </div>
                        <div className="w-12 text-xs text-gray-500 text-right">
                          {item.percentage.toFixed(1)}%
                        </div>
                      </div>
                    ));
                  })()}
                  {variable.isOpenEnded && variable.uniqueValues > 5 && (
                    <div className="text-xs text-gray-400 text-center pt-1">
                      +{variable.uniqueValues - 5}개 더보기 (주관식)
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </ResultCard>
    );
  }

  // 데이터가 없는 경우
  if (!pivotRowVar) {
    return (
      <ResultCard title="응답자 특성 분석" isPreviewMode={isPreviewMode}>
        <div className="flex flex-col items-center justify-center py-12 text-gray-500">
          <Table2 className="w-16 h-16 text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-700 mb-2">데이터를 업로드해주세요</h3>
          <p className="text-sm text-center max-w-md mb-4">
            CSV 또는 Excel 파일을 업로드하면 응답자 특성을 분석할 수 있습니다.
          </p>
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
