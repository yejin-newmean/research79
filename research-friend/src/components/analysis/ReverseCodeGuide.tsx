import { useState } from 'react';
import { HelpCircle, RotateCcw, Check, AlertCircle, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { Variable } from '../../types';

export function ReverseCodeGuide() {
  const dataset = useStore((state) => state.sampledDataset);
  const toggleVariableReverseCoded = useStore((state) => state.toggleVariableReverseCoded);
  const getVariableScaleRange = useStore((state) => state.getVariableScaleRange);

  const [isExpanded, setIsExpanded] = useState(false);
  const [showExample, setShowExample] = useState(false);

  if (!dataset) return null;

  // 리커트 척도 변수만 필터링 (역코딩 대상)
  const likertVariables = dataset.variables.filter(
    (v) => v.questionType === 'likert' && !v.isMetadata
  );

  if (likertVariables.length === 0) return null;

  // 역코딩된 변수 필터링
  const reversedVars = likertVariables.filter((v) => v.isReverseCoded);

  // 척도 범위 계산 함수
  const getScaleRange = (variable: Variable) => {
    const customRange = getVariableScaleRange(variable.name);
    if (customRange) return customRange;

    const numericValues = (variable.numericValues || variable.values)
      .filter((v): v is number => typeof v === 'number' && !isNaN(v));

    if (numericValues.length === 0) return { min: 1, max: 5 };

    return {
      min: Math.min(...numericValues),
      max: Math.max(...numericValues),
    };
  };

  // 역코딩 예시 계산
  const getReversedExample = (original: number, min: number, max: number) => {
    return (min + max) - original;
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      {/* 헤더 - 항상 보이는 부분 */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between bg-gradient-to-r from-purple-50 to-blue-50 hover:from-purple-100 hover:to-blue-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
            <RotateCcw className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-semibold text-gray-800">
              부정 문항 확인하기
            </h3>
            <p className="text-xs text-gray-500">
              {reversedVars.length > 0
                ? `${reversedVars.length}개 문항이 역코딩 설정됨`
                : '설문에 부정적으로 표현된 문항이 있나요?'
              }
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {reversedVars.length > 0 && (
            <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full">
              {reversedVars.length}개
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>
      </button>

      {/* 확장된 내용 */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {/* 친절한 설명 */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
            <div className="flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p className="text-sm text-gray-700 font-medium">
                  역코딩이 뭔가요?
                </p>
                <p className="text-sm text-gray-600 leading-relaxed">
                  설문 문항 중에 <strong>"~하지 않는다"</strong>, <strong>"~이 어렵다"</strong> 같이
                  부정적으로 표현된 문항이 있나요?<br />
                  이런 문항은 점수를 뒤집어야(역코딩) 다른 문항과 합쳐서
                  평균이나 신뢰도를 계산할 수 있어요.
                </p>

                <button
                  onClick={() => setShowExample(!showExample)}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  {showExample ? '예시 숨기기' : '예시로 이해하기'}
                  <ChevronDown className={`w-4 h-4 transition-transform ${showExample ? 'rotate-180' : ''}`} />
                </button>

                {showExample && (
                  <div className="mt-3 p-3 bg-white rounded-lg border border-blue-100">
                    <p className="text-xs text-gray-500 mb-2">예시: "직무 만족도"를 측정하는 5점 척도 설문</p>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center text-xs text-green-700">+</span>
                        <span className="text-gray-700">"나는 현재 업무에 만족한다"</span>
                        <span className="text-gray-400">→ 5점 = 높은 만족</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center text-xs text-red-700">−</span>
                        <span className="text-gray-700">"나는 퇴사를 고려하고 있다"</span>
                        <span className="text-gray-400">→ 5점 = 높은 <strong className="text-red-600">불</strong>만족</span>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-blue-100">
                      <p className="text-xs text-gray-600">
                        두 번째 문항은 5점이 불만족을 의미하므로, 역코딩하면:
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-sm">
                        <span className="px-2 py-1 bg-gray-100 rounded">5</span>
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                        <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded font-medium">1</span>
                        <span className="text-gray-500 text-xs">(5+1-5=1)</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-sm">
                        <span className="px-2 py-1 bg-gray-100 rounded">4</span>
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                        <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded font-medium">2</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-sm">
                        <span className="px-2 py-1 bg-gray-100 rounded">3</span>
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                        <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded font-medium">3</span>
                        <span className="text-gray-500 text-xs">(중간값은 그대로)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 자동 감지 안내 */}
          {reversedVars.length > 0 && (
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-100 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-700">
                문항명에서 부정 표현이 감지되어 자동으로 역코딩 문항으로 표시되었어요.
                확인 후 필요하면 변경해주세요.
              </p>
            </div>
          )}

          {/* 변수 목록 */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700 flex items-center gap-2">
              리커트 척도 문항 ({likertVariables.length}개)
              <span className="text-xs font-normal text-gray-500">
                클릭하여 역코딩 설정
              </span>
            </p>

            <div className="space-y-1 max-h-64 overflow-y-auto">
              {likertVariables.map((variable) => {
                const range = getScaleRange(variable);
                const isReversed = variable.isReverseCoded;

                return (
                  <button
                    key={variable.name}
                    onClick={() => toggleVariableReverseCoded(variable.name)}
                    className={`w-full p-3 rounded-lg border text-left transition-all ${
                      isReversed
                        ? 'bg-purple-50 border-purple-200 hover:bg-purple-100'
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${
                          isReversed ? 'text-purple-800' : 'text-gray-800'
                        }`}>
                          {variable.name}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          척도: {range.min}~{range.max}점
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {isReversed && (
                          <div className="flex items-center gap-1 text-xs">
                            <span className="text-purple-600">
                              {range.max} → {range.min}
                            </span>
                          </div>
                        )}
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                          isReversed
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-200 text-gray-400'
                        }`}>
                          {isReversed ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <RotateCcw className="w-3 h-3" />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 역코딩 미리보기 */}
                    {isReversed && (
                      <div className="mt-2 pt-2 border-t border-purple-100">
                        <div className="flex items-center gap-1 flex-wrap text-xs">
                          <span className="text-purple-600">변환:</span>
                          {Array.from({ length: range.max - range.min + 1 }, (_, i) => {
                            const original = range.min + i;
                            const reversed = getReversedExample(original, range.min, range.max);
                            return (
                              <span key={original} className="flex items-center gap-0.5">
                                <span className="text-gray-500">{original}</span>
                                <span className="text-gray-400">→</span>
                                <span className="text-purple-700 font-medium">{reversed}</span>
                                {i < range.max - range.min && <span className="text-gray-300 mx-0.5">|</span>}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 안내 메시지 */}
          <div className="p-3 bg-gray-50 rounded-lg text-xs text-gray-500">
            <p>
              역코딩이 필요한 문항을 선택하면, 상관분석이나 신뢰도 분석 시
              자동으로 점수가 변환되어 계산됩니다.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
