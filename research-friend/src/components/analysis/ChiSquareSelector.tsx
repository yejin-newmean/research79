import { useMemo } from 'react';
import { Check, ChevronRight, Grid3X3, HelpCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { Variable } from '../../types';

interface ChiSquareSelectorProps {
  variables: Variable[];
}

export function ChiSquareSelector({ variables }: ChiSquareSelectorProps) {
  const selectedVariables = useStore((state) => state.selectedVariables);
  const setSelectedVariables = useStore((state) => state.setSelectedVariables);

  // 범주형 변수들 (숫자 변환 안 된 것)
  const categoricalVariables = useMemo(() => {
    return variables.filter((v) => {
      if (v.isMetadata || v.numericValues) return false;
      return v.type === 'categorical';
    }).map((v) => {
      const uniqueValues = Array.from(
        new Set(v.values.filter((val) => val !== null && val !== ''))
      ) as string[];
      return {
        ...v,
        categories: uniqueValues,
        categoryCount: uniqueValues.length,
      };
    });
  }, [variables]);

  // 현재 선택된 첫 번째 변수
  const selectedVar1 = useMemo(() => {
    if (selectedVariables.length === 0) return null;
    return categoricalVariables.find((v) => v.name === selectedVariables[0]);
  }, [categoricalVariables, selectedVariables]);

  // 현재 선택된 두 번째 변수
  const selectedVar2 = useMemo(() => {
    if (selectedVariables.length < 2) return null;
    return categoricalVariables.find((v) => v.name === selectedVariables[1]);
  }, [categoricalVariables, selectedVariables]);

  // 변수 선택 핸들러
  const handleSelectVar1 = (varName: string) => {
    if (selectedVariables[1] === varName) {
      // 이미 변수2로 선택되어 있으면 스왑
      setSelectedVariables([varName, selectedVariables[0]]);
    } else {
      setSelectedVariables([varName, selectedVariables[1]].filter(Boolean) as string[]);
    }
  };

  const handleSelectVar2 = (varName: string) => {
    if (selectedVariables[0] === varName) {
      // 이미 변수1로 선택되어 있으면 스왑
      setSelectedVariables([selectedVariables[1], varName].filter(Boolean) as string[]);
    } else {
      setSelectedVariables([selectedVariables[0], varName].filter(Boolean) as string[]);
    }
  };

  // 단계 상태
  const step1Complete = !!selectedVar1;
  const step2Complete = !!selectedVar2;

  return (
    <div className="space-y-6">
      {/* 안내 헤더 */}
      <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
        <div className="flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium text-purple-900 mb-1">범주 간 관련성 분석이란?</h4>
            <p className="text-sm text-purple-700">
              두 범주형 변수(예: 성별과 선호도) 사이에 관련이 있는지 확인하는 분석이에요.
              예를 들어 "성별에 따라 브랜드 선호가 다른가?"를 알 수 있어요.
            </p>
          </div>
        </div>
      </div>

      {/* Step 1: 첫 번째 변수 선택 */}
      <div className={`rounded-lg border-2 transition-colors ${
        step1Complete ? 'border-green-200 bg-green-50/30' : 'border-purple-200 bg-white'
      }`}>
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              ${step1Complete
                ? 'bg-green-500 text-white'
                : 'bg-purple-500 text-white'
              }
            `}>
              {step1Complete ? <Check className="w-5 h-5" /> : '1'}
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">첫 번째 범주형 변수를 선택하세요</h4>
              <p className="text-sm text-gray-500">예: 성별, 학년, 지역 등</p>
            </div>
            <Grid3X3 className="w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="p-4">
          {categoricalVariables.length === 0 ? (
            <div className="text-center py-6 text-gray-500">
              <Grid3X3 className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p className="text-sm">범주형 변수가 없어요.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {categoricalVariables.map((v) => {
                const isSelected = selectedVar1?.name === v.name;
                const isSelectedAsVar2 = selectedVar2?.name === v.name;
                const displayCategories = v.categories.slice(0, 3);
                const remainingCount = v.categories.length - 3;

                return (
                  <button
                    key={v.name}
                    onClick={() => handleSelectVar1(v.name)}
                    disabled={isSelectedAsVar2}
                    className={`
                      w-full p-3 rounded-lg border-2 text-left transition-all
                      ${isSelected
                        ? 'border-purple-500 bg-purple-50'
                        : isSelectedAsVar2
                          ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                          : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-5 h-5 rounded-full border-2 flex items-center justify-center
                        ${isSelected ? 'border-purple-500 bg-purple-500' : 'border-gray-300'}
                      `}>
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate" title={v.name}>
                          {v.name}
                          {isSelectedAsVar2 && <span className="text-xs text-gray-400 ml-2">(변수2로 선택됨)</span>}
                        </div>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          <span className="text-xs text-purple-600 font-medium bg-purple-100 px-1.5 py-0.5 rounded">
                            {v.categoryCount}개 항목
                          </span>
                          {displayCategories.map((cat, idx) => (
                            <span key={idx} className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                              {cat}
                            </span>
                          ))}
                          {remainingCount > 0 && (
                            <span className="text-xs text-gray-400">+{remainingCount}개</span>
                          )}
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

      {/* Step 2: 두 번째 변수 선택 */}
      <div className={`rounded-lg border-2 transition-all ${
        !step1Complete
          ? 'border-gray-200 bg-gray-50 opacity-60'
          : step2Complete
            ? 'border-green-200 bg-green-50/30'
            : 'border-purple-200 bg-white'
      }`}>
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              ${step2Complete
                ? 'bg-green-500 text-white'
                : step1Complete
                  ? 'bg-purple-500 text-white'
                  : 'bg-gray-300 text-gray-500'
              }
            `}>
              {step2Complete ? <Check className="w-5 h-5" /> : '2'}
            </div>
            <div className="flex-1">
              <h4 className={`font-semibold ${step1Complete ? 'text-gray-900' : 'text-gray-400'}`}>
                {selectedVar1
                  ? `'${selectedVar1.name}'과 관련성을 볼 변수를 선택하세요`
                  : '두 번째 범주형 변수를 선택하세요'
                }
              </h4>
              <p className="text-sm text-gray-500">
                {step1Complete
                  ? '어떤 변수와의 관련성을 확인할까요?'
                  : '먼저 첫 번째 변수를 선택해주세요'
                }
              </p>
            </div>
            <Grid3X3 className="w-5 h-5 text-gray-400" />
          </div>
        </div>

        <div className="p-4">
          {!step1Complete ? (
            <div className="text-center py-6 text-gray-400">
              <p className="text-sm">위에서 첫 번째 변수를 먼저 선택해주세요</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[250px] overflow-y-auto">
              {categoricalVariables.filter(v => v.name !== selectedVar1?.name).map((v) => {
                const isSelected = selectedVar2?.name === v.name;
                const displayCategories = v.categories.slice(0, 3);
                const remainingCount = v.categories.length - 3;

                return (
                  <button
                    key={v.name}
                    onClick={() => handleSelectVar2(v.name)}
                    className={`
                      w-full p-3 rounded-lg border-2 text-left transition-all
                      ${isSelected
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-5 h-5 rounded-full border-2 flex items-center justify-center
                        ${isSelected ? 'border-purple-500 bg-purple-500' : 'border-gray-300'}
                      `}>
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 truncate" title={v.name}>
                          {v.name}
                        </div>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          <span className="text-xs text-purple-600 font-medium bg-purple-100 px-1.5 py-0.5 rounded">
                            {v.categoryCount}개 항목
                          </span>
                          {displayCategories.map((cat, idx) => (
                            <span key={idx} className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                              {cat}
                            </span>
                          ))}
                          {remainingCount > 0 && (
                            <span className="text-xs text-gray-400">+{remainingCount}개</span>
                          )}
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
                '{selectedVar1?.name}'과 '{selectedVar2?.name}' 사이의 관련성을 분석합니다.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
