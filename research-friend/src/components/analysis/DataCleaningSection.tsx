import { useState, useMemo } from 'react';
import {
  Wrench, AlertTriangle, CheckCircle2, Trash2,
  ChevronDown, ChevronUp, Info, Sparkles, Filter, UserX, Users
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { Variable } from '../../types';

interface SuspiciousValue {
  variableName: string;
  value: string | number;
  count: number;
  reason: string;
  severity: 'warning' | 'error';
}

interface DataCleaningSectionProps {
  variables: Variable[];
  totalRows: number;
}

export function DataCleaningSection({ variables, totalRows }: DataCleaningSectionProps) {
  const [expandedVars, setExpandedVars] = useState<Set<string>>(new Set());
  const [selectedValues, setSelectedValues] = useState<Map<string, Set<string>>>(new Map());
  const [showChecklist, setShowChecklist] = useState(true);
  const [showRowFilter, setShowRowFilter] = useState(false);
  const [filterVariable, setFilterVariable] = useState<string>('');
  const [filterValues, setFilterValues] = useState<Set<string>>(new Set());
  const [lastFilterResult, setLastFilterResult] = useState<{ count: number; message: string } | null>(null);
  const convertValuesToMissing = useStore((state) => state.convertValuesToMissing);
  const filterRowsByCondition = useStore((state) => state.filterRowsByCondition);

  // 의심스러운 값 탐지
  const suspiciousValues = useMemo(() => {
    const suspicious: SuspiciousValue[] = [];

    variables.forEach((variable) => {
      if (variable.isMetadata) return;

      const values = variable.values.filter((v) => v !== null && v !== '');

      if (variable.type === 'continuous') {
        // 숫자형 변수: 극단적 이상치 탐지
        const numericValues = values
          .map((v) => (typeof v === 'number' ? v : parseFloat(String(v))))
          .filter((v) => !isNaN(v));

        if (numericValues.length < 4) return;

        // 기본 통계
        const sorted = [...numericValues].sort((a, b) => a - b);
        const q1 = sorted[Math.floor(sorted.length * 0.25)];
        const q3 = sorted[Math.floor(sorted.length * 0.75)];
        const iqr = q3 - q1;
        const mean = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;

        // 극단적 이상치 (3 * IQR)
        const extremeLower = q1 - 3 * iqr;
        const extremeUpper = q3 + 3 * iqr;

        // 값 빈도 계산
        const valueCounts = new Map<number, number>();
        numericValues.forEach((v) => {
          valueCounts.set(v, (valueCounts.get(v) || 0) + 1);
        });

        // 극단적 이상치 찾기
        valueCounts.forEach((count, value) => {
          // 리커트 척도로 보이는 경우 (1-5, 1-7 등) 범위 외 값 탐지
          const min = Math.min(...numericValues);
          const max = Math.max(...numericValues);
          const range = max - min;

          // 리커트 척도 패턴 (작은 범위, 정수값)
          const looksLikeLikert = range <= 10 && numericValues.every(v => Number.isInteger(v));

          if (looksLikeLikert) {
            // 리커트 척도에서 범위 외 값
            const typicalMin = Math.max(1, Math.floor(q1));
            const typicalMax = Math.ceil(q3);
            if (value < typicalMin - 2 || value > typicalMax + 2) {
              suspicious.push({
                variableName: variable.name,
                value,
                count,
                reason: `일반적인 응답 범위(${typicalMin}~${typicalMax}) 밖의 값`,
                severity: 'warning',
              });
            }
          } else {
            // 일반 숫자에서 극단적 이상치
            if (value < extremeLower || value > extremeUpper) {
              // 매우 극단적인 값 (평균에서 10배 이상 차이)
              const isExtreme = Math.abs(value - mean) > Math.abs(mean) * 10;
              suspicious.push({
                variableName: variable.name,
                value,
                count,
                reason: value < extremeLower
                  ? `극단적으로 낮은 값 (하한: ${extremeLower.toFixed(1)})`
                  : `극단적으로 높은 값 (상한: ${extremeUpper.toFixed(1)})`,
                severity: isExtreme ? 'error' : 'warning',
              });
            }

            // 음수가 나올 수 없는 변수에서 음수 (나이, 점수 등)
            const namePatterns = ['나이', '연령', 'age', '점수', 'score', '횟수', '개수', '금액'];
            const nameLower = variable.name.toLowerCase();
            if (namePatterns.some(p => nameLower.includes(p)) && value < 0) {
              suspicious.push({
                variableName: variable.name,
                value,
                count,
                reason: '음수 값 (해당 변수에서 불가능)',
                severity: 'error',
              });
            }

            // 나이 변수에서 불가능한 값
            if ((nameLower.includes('나이') || nameLower.includes('연령') || nameLower.includes('age'))) {
              if (value < 0 || value > 150) {
                suspicious.push({
                  variableName: variable.name,
                  value,
                  count,
                  reason: value < 0 ? '음수 나이 (불가능)' : '150세 이상 (입력 오류 의심)',
                  severity: 'error',
                });
              }
            }
          }
        });
      }

      // 범주형 변수: 빈도가 매우 낮은 이상한 값 탐지
      if (variable.type === 'categorical') {
        const valueCounts = new Map<string, number>();
        values.forEach((v) => {
          const strVal = String(v);
          valueCounts.set(strVal, (valueCounts.get(strVal) || 0) + 1);
        });

        // 전체의 0.5% 미만이면서 1-2개만 있는 값 (오타 의심)
        const threshold = Math.max(2, totalRows * 0.005);
        valueCounts.forEach((count, value) => {
          if (count <= 2 && count < threshold && valueCounts.size > 3) {
            // 숫자로만 이루어진 이상한 값 (선택형인데 숫자)
            if (/^\d+$/.test(value) && parseFloat(value) > 100) {
              suspicious.push({
                variableName: variable.name,
                value,
                count,
                reason: '선택형 문항에 숫자값 (입력 오류 의심)',
                severity: 'warning',
              });
            }
          }
        });
      }
    });

    // 중복 제거 및 정렬
    const uniqueSuspicious = suspicious.filter((item, index, self) =>
      index === self.findIndex((t) => t.variableName === item.variableName && t.value === item.value)
    );

    return uniqueSuspicious.sort((a, b) => {
      if (a.severity !== b.severity) return a.severity === 'error' ? -1 : 1;
      return a.variableName.localeCompare(b.variableName);
    });
  }, [variables, totalRows]);

  // 변수별로 그룹화
  const groupedSuspicious = useMemo(() => {
    const grouped = new Map<string, SuspiciousValue[]>();
    suspiciousValues.forEach((item) => {
      const existing = grouped.get(item.variableName) || [];
      existing.push(item);
      grouped.set(item.variableName, existing);
    });
    return grouped;
  }, [suspiciousValues]);

  // 토글 함수들
  const toggleExpand = (varName: string) => {
    const newExpanded = new Set(expandedVars);
    if (newExpanded.has(varName)) {
      newExpanded.delete(varName);
    } else {
      newExpanded.add(varName);
    }
    setExpandedVars(newExpanded);
  };

  const toggleSelectValue = (varName: string, value: string) => {
    const newSelected = new Map(selectedValues);
    const varSet = newSelected.get(varName) || new Set();
    if (varSet.has(value)) {
      varSet.delete(value);
    } else {
      varSet.add(value);
    }
    newSelected.set(varName, varSet);
    setSelectedValues(newSelected);
  };

  const selectAllForVar = (varName: string, values: SuspiciousValue[]) => {
    const newSelected = new Map(selectedValues);
    const varSet = new Set(values.map((v) => String(v.value)));
    newSelected.set(varName, varSet);
    setSelectedValues(newSelected);
  };

  const clearAllForVar = (varName: string) => {
    const newSelected = new Map(selectedValues);
    newSelected.delete(varName);
    setSelectedValues(newSelected);
  };

  // 결측 처리 실행
  const handleConvertToMissing = (varName: string) => {
    const valuesToConvert = selectedValues.get(varName);
    if (!valuesToConvert || valuesToConvert.size === 0) return;

    const valuesArray = Array.from(valuesToConvert).map((v) => {
      const num = parseFloat(v);
      return isNaN(num) ? v : num;
    });

    convertValuesToMissing(varName, valuesArray);

    // 선택 초기화
    clearAllForVar(varName);
  };

  // 체크리스트 항목
  const checklistItems = [
    {
      title: '결측치 확인',
      description: '빈 칸이 너무 많은 변수는 분석에서 제외하거나, 결측 처리 방법을 고려하세요.',
      done: variables.every((v) => (v.missingCount / totalRows) < 0.2),
    },
    {
      title: '이상한 값 처리',
      description: '입력 오류로 보이는 값(나이 200세 등)은 결측으로 변환하세요.',
      done: suspiciousValues.filter((s) => s.severity === 'error').length === 0,
    },
    {
      title: '변수 유형 확인',
      description: '숫자로 입력된 범주형 변수가 있다면 유형을 변경하세요.',
      done: true, // 추후 확인 로직 추가 가능
    },
  ];

  const completedCount = checklistItems.filter((item) => item.done).length;

  // 범주형 변수 (행 필터링용)
  const categoricalVariables = useMemo(() => {
    return variables.filter((v) => v.type === 'categorical' || v.questionType === 'multiple-choice' || v.questionType === 'dichotomous');
  }, [variables]);

  // 선택된 변수의 고유값 목록
  const selectedVariableValues = useMemo(() => {
    if (!filterVariable) return [];
    const variable = variables.find((v) => v.name === filterVariable);
    if (!variable) return [];

    const valueCounts = new Map<string, number>();
    variable.values.forEach((v) => {
      if (v !== null && v !== '') {
        const strVal = String(v);
        valueCounts.set(strVal, (valueCounts.get(strVal) || 0) + 1);
      }
    });

    return Array.from(valueCounts.entries())
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count);
  }, [filterVariable, variables]);

  // 행 필터링 실행
  const handleFilterRows = (exclude: boolean) => {
    if (!filterVariable || filterValues.size === 0) return;

    const valuesToFilter = Array.from(filterValues);
    const filteredCount = filterRowsByCondition(filterVariable, valuesToFilter, exclude);

    setLastFilterResult({
      count: filteredCount,
      message: exclude
        ? `'${valuesToFilter.join(', ')}'을(를) 선택한 ${filteredCount}건의 응답이 제외되었습니다.`
        : `'${valuesToFilter.join(', ')}'을(를) 선택한 응답만 유지되었습니다. (${filteredCount}건 제외)`,
    });

    // 상태 초기화
    setFilterVariable('');
    setFilterValues(new Set());
  };

  // 필터 값 토글
  const toggleFilterValue = (value: string) => {
    const newValues = new Set(filterValues);
    if (newValues.has(value)) {
      newValues.delete(value);
    } else {
      newValues.add(value);
    }
    setFilterValues(newValues);
  };

  return (
    <div className="space-y-6">
      {/* 분석 전 체크리스트 */}
      <div className="bg-white rounded-xl p-6 border shadow-sm">
        <div
          className="flex items-center justify-between cursor-pointer"
          onClick={() => setShowChecklist(!showChecklist)}
        >
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            분석 전 체크리스트
            <span className={`text-sm font-normal px-2 py-0.5 rounded ${
              completedCount === checklistItems.length
                ? 'bg-green-100 text-green-700'
                : 'bg-amber-100 text-amber-700'
            }`}>
              {completedCount}/{checklistItems.length} 완료
            </span>
          </h3>
          {showChecklist ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>

        {showChecklist && (
          <div className="mt-4 space-y-3">
            {checklistItems.map((item, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 p-3 rounded-lg ${
                  item.done ? 'bg-green-50' : 'bg-amber-50'
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <div className={`font-medium ${item.done ? 'text-green-800' : 'text-amber-800'}`}>
                    {item.title}
                  </div>
                  <div className={`text-sm ${item.done ? 'text-green-600' : 'text-amber-600'}`}>
                    {item.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 이상한 값 탐지 및 클리닝 */}
      <div className="bg-white rounded-xl p-6 border shadow-sm">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-2">
          <Wrench className="w-5 h-5 text-orange-500" />
          데이터 클리닝
          {suspiciousValues.length > 0 ? (
            <span className="text-sm font-normal text-orange-600 bg-orange-50 px-2 py-0.5 rounded">
              {suspiciousValues.length}개 의심 값 발견
            </span>
          ) : (
            <span className="text-sm font-normal text-green-600 bg-green-50 px-2 py-0.5 rounded">
              이상한 값 없음
            </span>
          )}
        </h3>

        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <strong>데이터 클리닝이란?</strong> 분석 전에 입력 오류나 이상한 값을 정리하는 작업이에요.
              아래에서 의심스러운 값을 선택하고 결측으로 변환할 수 있어요.
            </div>
          </div>
        </div>

        {suspiciousValues.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-green-400" />
            <p>데이터에서 명확한 입력 오류를 발견하지 못했어요.</p>
            <p className="text-sm mt-1">분석을 진행해도 좋아요!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {Array.from(groupedSuspicious.entries()).map(([varName, items]) => {
              const isExpanded = expandedVars.has(varName);
              const selectedForVar = selectedValues.get(varName) || new Set();
              const hasError = items.some((i) => i.severity === 'error');

              return (
                <div
                  key={varName}
                  className={`border rounded-lg overflow-hidden ${
                    hasError ? 'border-red-200' : 'border-amber-200'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between p-3 cursor-pointer ${
                      hasError ? 'bg-red-50 hover:bg-red-100' : 'bg-amber-50 hover:bg-amber-100'
                    }`}
                    onClick={() => toggleExpand(varName)}
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className={`w-4 h-4 ${hasError ? 'text-red-500' : 'text-amber-500'}`} />
                      <span className="font-medium text-gray-900">{varName}</span>
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        hasError ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {items.length}개 의심 값
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    )}
                  </div>

                  {isExpanded && (
                    <div className="p-3 bg-white">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => selectAllForVar(varName, items)}
                            className="text-xs text-blue-600 hover:text-blue-800"
                          >
                            전체 선택
                          </button>
                          <button
                            onClick={() => clearAllForVar(varName)}
                            className="text-xs text-gray-500 hover:text-gray-700"
                          >
                            선택 해제
                          </button>
                        </div>
                        {selectedForVar.size > 0 && (
                          <button
                            onClick={() => handleConvertToMissing(varName)}
                            className="flex items-center gap-1 px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                          >
                            <Trash2 className="w-3 h-3" />
                            선택한 값 결측 처리 ({selectedForVar.size}개)
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        {items.map((item, idx) => {
                          const valueStr = String(item.value);
                          const isSelected = selectedForVar.has(valueStr);

                          return (
                            <label
                              key={idx}
                              className={`flex items-center gap-3 p-2 rounded cursor-pointer ${
                                isSelected ? 'bg-red-50 border border-red-200' : 'bg-gray-50 hover:bg-gray-100'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectValue(varName, valueStr)}
                                className="w-4 h-4 text-red-600 rounded"
                              />
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className={`font-mono font-bold ${
                                    item.severity === 'error' ? 'text-red-700' : 'text-amber-700'
                                  }`}>
                                    {item.value}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    ({item.count}건)
                                  </span>
                                </div>
                                <div className="text-xs text-gray-600 mt-0.5">
                                  {item.reason}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 응답자 필터링 (행 제외) */}
      <div className="bg-white rounded-xl p-6 border shadow-sm">
        <div
          className="flex items-center justify-between cursor-pointer"
          onClick={() => setShowRowFilter(!showRowFilter)}
        >
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Filter className="w-5 h-5 text-purple-500" />
            응답자 필터링
            <span className="text-sm font-normal text-gray-500">
              (특정 응답 제외)
            </span>
          </h3>
          {showRowFilter ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>

        {showRowFilter && (
          <div className="mt-4 space-y-4">
            {/* 안내 */}
            <div className="p-3 bg-purple-50 rounded-lg border border-purple-100">
              <div className="flex items-start gap-2">
                <Info className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-purple-800">
                  <strong>언제 사용하나요?</strong>
                  <ul className="mt-1 space-y-1 list-disc list-inside text-purple-700">
                    <li><strong>연구 동의</strong>: "아니오"라고 답한 응답자 전체 제외</li>
                    <li><strong>특정 그룹 제외</strong>: 특정 성별, 연령대 등의 응답 제외</li>
                    <li><strong>불성실 응답 제외</strong>: 주의 확인 문항에 잘못 답한 응답 제외</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* 마지막 필터링 결과 */}
            {lastFilterResult && (
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-green-800">{lastFilterResult.message}</span>
                  <button
                    onClick={() => setLastFilterResult(null)}
                    className="ml-auto text-xs text-green-600 hover:text-green-800"
                  >
                    닫기
                  </button>
                </div>
              </div>
            )}

            {/* 변수 선택 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                1. 필터링할 변수 선택
              </label>
              <select
                value={filterVariable}
                onChange={(e) => {
                  setFilterVariable(e.target.value);
                  setFilterValues(new Set());
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">변수를 선택하세요</option>
                {categoricalVariables.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 값 선택 */}
            {filterVariable && selectedVariableValues.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  2. 제외하거나 유지할 값 선택
                </label>
                <div className="max-h-[200px] overflow-y-auto border rounded-lg p-2 space-y-1">
                  {selectedVariableValues.map(({ value, count }) => {
                    const isSelected = filterValues.has(value);
                    return (
                      <label
                        key={value}
                        className={`flex items-center gap-3 p-2 rounded cursor-pointer ${
                          isSelected ? 'bg-purple-50 border border-purple-200' : 'hover:bg-gray-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleFilterValue(value)}
                          className="w-4 h-4 text-purple-600 rounded"
                        />
                        <span className="flex-1 text-sm text-gray-900">{value}</span>
                        <span className="text-xs text-gray-500">{count}건</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 필터링 버튼 */}
            {filterVariable && filterValues.size > 0 && (
              <div className="flex gap-3">
                <button
                  onClick={() => handleFilterRows(true)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <UserX className="w-4 h-4" />
                  <div className="text-left">
                    <div className="font-medium">선택한 응답 제외</div>
                    <div className="text-xs text-red-200">
                      '{Array.from(filterValues).join(', ')}' 선택한 응답자 제외
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => handleFilterRows(false)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Users className="w-4 h-4" />
                  <div className="text-left">
                    <div className="font-medium">선택한 응답만 유지</div>
                    <div className="text-xs text-blue-200">
                      '{Array.from(filterValues).join(', ')}' 선택한 응답자만 남김
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* 현재 데이터 상태 */}
            <div className="p-3 bg-gray-50 rounded-lg border">
              <div className="text-sm text-gray-600">
                현재 데이터: <strong className="text-gray-900">{totalRows.toLocaleString()}건</strong>의 응답
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
