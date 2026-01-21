import { useMemo } from 'react';
import { Check, ChevronRight, Users, BarChart3, HelpCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { Variable } from '../../types';

interface GroupComparisonSelectorProps {
  variables: Variable[];
}

export function GroupComparisonSelector({ variables }: GroupComparisonSelectorProps) {
  const selectedVariables = useStore((state) => state.selectedVariables);
  const setSelectedVariables = useStore((state) => state.setSelectedVariables);

  // 집단 변수로 사용 가능한 변수들 (2개 그룹인 범주형)
  const groupVariables = useMemo(() => {
    return variables.filter((v) => {
      if (v.isMetadata || v.type !== 'categorical' || v.numericValues) return false;
      const uniqueGroups = new Set(
        v.values.filter((val) => val !== null && val !== '')
      );
      return uniqueGroups.size === 2;
    }).map((v) => {
      const uniqueGroups = Array.from(
        new Set(v.values.filter((val) => val !== null && val !== ''))
      );
      return {
        ...v,
        groups: uniqueGroups as string[],
      };
    });
  }, [variables]);

  // 비교할 값으로 사용 가능한 변수들 (등간/비율 척도)
  const compareVariables = useMemo(() => {
    return variables.filter((v) => {
      if (v.isMetadata) return false;
      return v.measurementLevel === 'interval' || v.measurementLevel === 'ratio';
    });
  }, [variables]);

  // 현재 선택된 집단 변수
  const selectedGroupVar = useMemo(() => {
    return groupVariables.find((v) => selectedVariables.includes(v.name));
  }, [groupVariables, selectedVariables]);

  // 현재 선택된 비교 변수
  const selectedCompareVar = useMemo(() => {
    return compareVariables.find((v) => selectedVariables.includes(v.name));
  }, [compareVariables, selectedVariables]);

  // 집단 변수 선택 핸들러
  const handleSelectGroupVar = (varName: string) => {
    const newSelection = selectedVariables.filter(
      (name) => !groupVariables.some((v) => v.name === name)
    );
    setSelectedVariables([...newSelection, varName]);
  };

  // 비교 변수 선택 핸들러
  const handleSelectCompareVar = (varName: string) => {
    const newSelection = selectedVariables.filter(
      (name) => !compareVariables.some((v) => v.name === name)
    );
    setSelectedVariables([...newSelection, varName]);
  };

  // 단계 상태
  const step1Complete = !!selectedGroupVar;
  const step2Complete = !!selectedCompareVar;

  return (
    <div className="space-y-6">
      {/* 안내 헤더 */}
      <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
        <div className="flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-900 mb-1">집단 간 차이 비교란?</h4>
            <p className="text-sm text-blue-700">
              두 집단(예: 남성/여성, 흡연자/비흡연자) 사이에 특정 값(예: 점수, 만족도)의
              차이가 있는지 통계적으로 확인하는 분석이에요.
            </p>
          </div>
        </div>
      </div>

      {/* Step 1: 집단 선택 */}
      <div className={`rounded-lg border-2 transition-colors ${
        step1Complete ? 'border-green-200 bg-green-50/30' : 'border-blue-200 bg-white'
      }`}>
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              ${step1Complete
                ? 'bg-green-500 text-white'
                : 'bg-blue-500 text-white'
              }
            `}>
              {step1Complete ? <Check className="w-5 h-5" /> : '1'}
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">어떤 기준으로 집단을 나눌까요?</h4>
              <p className="text-sm text-gray-500">비교하고 싶은 두 집단이 구분되는 변수를 선택하세요</p>
            </div>
            <Users className="w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="p-4">
          {groupVariables.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              <Users className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">2개 그룹으로 나뉜 변수가 없어요.</p>
              <p className="text-xs text-gray-400 mt-1">
                예: 성별(남/여), 흡연 여부(예/아니오)
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {groupVariables.map((v) => {
                const isSelected = selectedGroupVar?.name === v.name;
                return (
                  <button
                    key={v.name}
                    onClick={() => handleSelectGroupVar(v.name)}
                    className={`
                      w-full p-3 rounded-lg border-2 text-left transition-all
                      ${isSelected
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-5 h-5 rounded-full border-2 flex items-center justify-center
                        ${isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-300'}
                      `}>
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate" title={v.name}>
                          {v.name}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-xs text-gray-600">
                            <span className="font-medium">{v.groups[0]}</span>
                          </span>
                          <span className="text-gray-400">vs</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-xs text-gray-600">
                            <span className="font-medium">{v.groups[1]}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 화살표 연결 */}
      {step1Complete && (
        <div className="flex justify-center">
          <ChevronRight className="w-6 h-6 text-gray-300 rotate-90" />
        </div>
      )}

      {/* Step 2: 비교할 값 선택 */}
      <div className={`rounded-lg border-2 transition-all ${
        !step1Complete
          ? 'border-gray-200 bg-gray-50 opacity-60'
          : step2Complete
            ? 'border-green-200 bg-green-50/30'
            : 'border-blue-200 bg-white'
      }`}>
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              ${step2Complete
                ? 'bg-green-500 text-white'
                : step1Complete
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-300 text-gray-500'
              }
            `}>
              {step2Complete ? <Check className="w-5 h-5" /> : '2'}
            </div>
            <div className="flex-1">
              <h4 className={`font-semibold ${step1Complete ? 'text-gray-900' : 'text-gray-400'}`}>
                {selectedGroupVar
                  ? `'${selectedGroupVar.groups[0]}'과 '${selectedGroupVar.groups[1]}' 사이에 어떤 차이를 볼까요?`
                  : '두 집단 간에 어떤 차이를 비교할까요?'
                }
              </h4>
              <p className="text-sm text-gray-500">
                {step1Complete
                  ? '비교하고 싶은 점수나 수치를 선택하세요'
                  : '먼저 집단을 선택해주세요'
                }
              </p>
            </div>
            <BarChart3 className="w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="p-4">
          {!step1Complete ? (
            <div className="text-center py-6 text-gray-400">
              <p className="text-sm">위에서 집단 변수를 먼저 선택해주세요</p>
            </div>
          ) : compareVariables.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">비교할 수 있는 수치 변수가 없어요.</p>
              <p className="text-xs text-gray-400 mt-1">
                예: 만족도 점수, 시험 점수, 측정값
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {compareVariables.map((v) => {
                const isSelected = selectedCompareVar?.name === v.name;
                return (
                  <button
                    key={v.name}
                    onClick={() => handleSelectCompareVar(v.name)}
                    className={`
                      w-full p-3 rounded-lg border-2 text-left transition-all
                      ${isSelected
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-5 h-5 rounded-full border-2 flex items-center justify-center
                        ${isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-300'}
                      `}>
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate" title={v.name}>
                          {v.name}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {v.questionType === 'likert' && '리커트 척도'}
                          {v.type === 'continuous' && v.questionType !== 'likert' && '연속형 수치'}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 완료 상태 표시 */}
      {step1Complete && step2Complete && (
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <div className="flex items-center gap-3">
            <Check className="w-5 h-5 text-green-600" />
            <div>
              <p className="font-medium text-green-900">
                분석 준비 완료!
              </p>
              <p className="text-sm text-green-700">
                '{selectedGroupVar?.groups[0]}' vs '{selectedGroupVar?.groups[1]}' 집단 간
                '{selectedCompareVar?.name}' 차이를 분석합니다.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
