import { useMemo, useState } from 'react';
import { Table2, Info, ChevronDown, ChevronUp } from 'lucide-react';
import type { DemographicsResult as DemographicsResultType } from '../../types';
import { ResultCard } from './ResultCard';
import { useStore } from '../../store/useStore';
import type { GroupedBarChartData } from '../charts';

interface DemographicsResultProps {
  result?: DemographicsResultType;
  isPreviewMode: boolean;
  availableVariables?: { name: string }[];
  onRefresh?: () => void;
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

// 리커트 척도 여부 판단 (모든 값이 숫자이거나 숫자 문자열인 경우)
function isLikertScale(values: string[]): boolean {
  if (values.length === 0) return false;
  return values.every((v) => {
    const num = parseFloat(v);
    return !isNaN(num) && isFinite(num);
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

  const result = Object.entries(counts)
    .map(([value, count]) => ({
      value,
      count,
      percentage: totalRespondents > 0 ? (count / totalRespondents) * 100 : 0,
      isMultiResponse: isCheckbox,
    }));

  // 리커트 척도인 경우 숫자 오름차순, 아니면 빈도순
  const allValues = result.map((r) => r.value);
  if (isLikertScale(allValues)) {
    return result.sort((a, b) => parseFloat(a.value) - parseFloat(b.value));
  }
  return result.sort((a, b) => b.count - a.count);
}

// 세그먼트별 빈도 계산 함수
function calculateSegmentedFrequency(
  rows: Record<string, string | number | null>[],
  variableName: string,
  segmentVariable: string,
  visibleSegments: string[],
  isCheckbox: boolean = false
): { data: GroupedBarChartData[]; segments: string[] } {
  // 세그먼트별 + 응답값별 카운트
  const segmentCounts: Record<string, Record<string, number>> = {};
  const segmentTotals: Record<string, number> = {};

  // 초기화
  visibleSegments.forEach((seg) => {
    segmentCounts[seg] = {};
    segmentTotals[seg] = 0;
  });

  rows.forEach((row) => {
    const segmentVal = row[segmentVariable];
    const responseVal = row[variableName];

    if (segmentVal === null || segmentVal === '' || segmentVal === undefined) return;
    const segmentKey = String(segmentVal);
    if (!visibleSegments.includes(segmentKey)) return;

    if (responseVal === null || responseVal === '' || responseVal === undefined) return;

    segmentTotals[segmentKey]++;

    if (isCheckbox) {
      const choices = splitCheckboxChoices(String(responseVal));
      const uniqueChoices = new Set(choices);
      uniqueChoices.forEach((choice) => {
        segmentCounts[segmentKey][choice] = (segmentCounts[segmentKey][choice] || 0) + 1;
      });
    } else {
      const key = String(responseVal);
      segmentCounts[segmentKey][key] = (segmentCounts[segmentKey][key] || 0) + 1;
    }
  });

  // 모든 응답값 수집
  const allResponses = new Set<string>();
  Object.values(segmentCounts).forEach((counts) => {
    Object.keys(counts).forEach((key) => allResponses.add(key));
  });

  // GroupedBarChartData 형태로 변환
  const data: GroupedBarChartData[] = Array.from(allResponses).map((response) => {
    const item: GroupedBarChartData = { name: response };
    visibleSegments.forEach((seg) => {
      const count = segmentCounts[seg][response] || 0;
      const total = segmentTotals[seg];
      item[seg] = total > 0 ? (count / total) * 100 : 0;
    });
    return item;
  });

  // 리커트 척도인 경우 숫자 오름차순, 아니면 첫 번째 세그먼트 기준 빈도순
  const allNames = data.map((d) => d.name);
  if (isLikertScale(allNames)) {
    data.sort((a, b) => parseFloat(a.name) - parseFloat(b.name));
  } else {
    data.sort((a, b) => {
      const aVal = (a[visibleSegments[0]] as number) || 0;
      const bVal = (b[visibleSegments[0]] as number) || 0;
      return bVal - aVal;
    });
  }

  return { data, segments: visibleSegments };
}


export function DemographicsResult({
  isPreviewMode,
}: DemographicsResultProps) {
  const sampledDataset = useStore((s) => s.sampledDataset);

  // 더보기 확장 상태 관리
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const toggleExpand = (name: string) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  // 세그먼트 분석 상태 (사이드바에서 설정됨)
  const segmentVariable = useStore((s) => s.segmentVariable);
  const segmentVisibleCategories = useStore((s) => s.segmentVisibleCategories);

  // 전체 문항 요약 데이터 계산
  const allVariablesSummary = useMemo(() => {
    if (!sampledDataset) return null;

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

      return {
        name: variable.name,
        type: variable.type,
        measurementLevel: variable.measurementLevel,
        totalRespondents,
        uniqueValues,
        allValues: frequencies,
        isOpenEnded,
        isCheckbox,
        missingCount: variable.missingCount,
      };
    });
  }, [sampledDataset]);

  // 전체 문항 요약 표시
  if (allVariablesSummary) {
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

          {/* 세그먼트 분석 중인 경우 안내 */}
          {segmentVariable && segmentVisibleCategories.length > 0 && (
            <div className="flex items-start gap-2 p-3 bg-purple-50 rounded-lg text-sm text-purple-700 border border-purple-200">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <strong>{segmentVariable}</strong> 기준으로 세그먼트 분석 중입니다.
                ({segmentVisibleCategories.join(', ')})
              </div>
            </div>
          )}

          {/* 문항별 요약 카드 그리드 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allVariablesSummary
              .filter((variable) => variable.name !== segmentVariable) // 세그먼트 변수 자체는 제외
              .map((variable) => {
                // 세그먼트 분석 모드일 때 데이터 계산
                const showSegmented = segmentVariable && segmentVisibleCategories.length > 0;
                const segmentedData = showSegmented && sampledDataset
                  ? calculateSegmentedFrequency(
                      sampledDataset.rows,
                      variable.name,
                      segmentVariable,
                      segmentVisibleCategories,
                      variable.isCheckbox
                    )
                  : null;

                return (
                  <div
                    key={variable.name}
                    className="p-4 bg-white border border-gray-200 rounded-lg"
                  >
                    {/* 문항 제목 - 전체 표시 */}
                    <div className="mb-3">
                      <h4 className="text-sm font-semibold text-gray-800">
                        {variable.name}
                      </h4>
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

                    {/* 세그먼트 모드: 미니 바 차트 스타일 유지하며 세그먼트별 표시 */}
                    {showSegmented && segmentedData && segmentedData.data.length > 0 ? (
                      (() => {
                        const segKey = `seg_${variable.name}`;
                        const isExpanded = expandedCards.has(segKey);
                        const hasMore = segmentedData.data.length > 8;
                        const displayData = hasMore && !isExpanded
                          ? segmentedData.data.slice(0, 8)
                          : segmentedData.data;

                        // 모든 세그먼트에서 최대값 찾기
                        const allValues = segmentedData.data.flatMap((d) =>
                          segmentedData.segments.map((seg) => (d[seg] as number) || 0)
                        );
                        const maxPercentage = Math.max(...allValues, 100);

                        return (
                          <div>
                            <div className={`space-y-2 ${isExpanded ? 'max-h-64 overflow-y-auto pr-1' : ''}`}>
                              {displayData.map((item, idx) => (
                                <div key={idx} className="space-y-0.5">
                                  {/* 응답값 레이블 */}
                                  <div className="text-xs font-medium text-gray-700 truncate" title={item.name}>
                                    {item.name}
                                  </div>
                                  {/* 세그먼트별 바 */}
                                  {segmentedData.segments.map((seg, segIdx) => {
                                    const value = (item[seg] as number) || 0;
                                    const segmentColors = ['#2471A3', '#E74C3C', '#27AE60', '#F39C12', '#9B59B6', '#1ABC9C'];
                                    const color = segmentColors[segIdx % segmentColors.length];
                                    return (
                                      <div key={seg} className="flex items-center gap-2 pl-2">
                                        <div className="w-16 text-[10px] text-gray-500 truncate" title={seg}>
                                          {seg}
                                        </div>
                                        <div className="flex-1 h-3 bg-gray-100 rounded overflow-hidden">
                                          <div
                                            className="h-full rounded transition-all"
                                            style={{
                                              width: `${(value / maxPercentage) * 100}%`,
                                              backgroundColor: color,
                                            }}
                                          />
                                        </div>
                                        <div className="w-10 text-[10px] text-gray-500 text-right">
                                          {value.toFixed(1)}%
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                            {hasMore && (
                              <button
                                onClick={() => toggleExpand(segKey)}
                                className="w-full flex items-center justify-center gap-1 text-xs text-blue-500 hover:text-blue-700 pt-2 cursor-pointer"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="w-3 h-3" />
                                    접기
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3 h-3" />
                                    +{segmentedData.data.length - 8}개 더보기
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      /* 기본 모드: 미니 바 차트 */
                      (() => {
                        const isExpanded = expandedCards.has(variable.name);
                        const hasMore = variable.isOpenEnded && variable.uniqueValues > 5;
                        const displayValues = hasMore && !isExpanded
                          ? variable.allValues.slice(0, 5)
                          : variable.allValues;
                        const maxPercentage = Math.max(...displayValues.map((v) => v.percentage), 100);

                        return (
                          <div>
                            <div
                              className={`space-y-1.5 ${isExpanded ? 'max-h-64 overflow-y-auto pr-1' : ''}`}
                            >
                              {displayValues.map((item, idx) => (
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
                              ))}
                            </div>
                            {hasMore && (
                              <button
                                onClick={() => toggleExpand(variable.name)}
                                className="w-full flex items-center justify-center gap-1 text-xs text-blue-500 hover:text-blue-700 pt-2 cursor-pointer"
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="w-3 h-3" />
                                    접기
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3 h-3" />
                                    +{variable.uniqueValues - 5}개 더보기 (주관식)
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })()
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      </ResultCard>
    );
  }

  // 데이터가 없는 경우
  return (
    <ResultCard title="빈도분석" isPreviewMode={isPreviewMode}>
      <div className="flex flex-col items-center justify-center py-12 text-gray-500">
        <Table2 className="w-16 h-16 text-gray-300 mb-4" />
        <h3 className="text-lg font-medium text-gray-700 mb-2">데이터를 업로드해주세요</h3>
        <p className="text-sm text-center max-w-md">
          CSV 또는 Excel 파일을 업로드하면 문항별 응답 분포를 분석할 수 있습니다.
        </p>
      </div>
    </ResultCard>
  );
}
