import { useState, useRef, useCallback, useEffect } from 'react';
import { Check, Info, Settings } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { QuestionType, MeasurementLevel } from '../../types';
import { QUESTION_TYPE_LABELS, MEASUREMENT_LEVEL_LABELS, ALLOWED_ANALYSES } from '../../types';
import { LikertLabelEditor } from '../common/LikertLabelEditor';
import { GroupComparisonSelector } from './GroupComparisonSelector';
import { MultiGroupComparisonSelector } from './MultiGroupComparisonSelector';
import { ChiSquareSelector } from './ChiSquareSelector';
import { PivotTableSelector } from './PivotTableSelector';
import { SegmentSelector } from './SegmentSelector';

// 사이드바 크기 상수
const MIN_WIDTH = 280;
const MAX_WIDTH = 600;
const DEFAULT_WIDTH = 380;

const QUESTION_TYPE_COLORS: Record<QuestionType, string> = {
  'open-ended': 'bg-gray-100 text-gray-600',
  'multiple-choice': 'bg-green-100 text-green-700',
  'dichotomous': 'bg-amber-100 text-amber-700',
  'likert': 'bg-blue-100 text-blue-700',
  'semantic': 'bg-indigo-100 text-indigo-700',
  'checkbox': 'bg-orange-100 text-orange-700',
  'grid': 'bg-pink-100 text-pink-700',
  'unknown': 'bg-gray-100 text-gray-500',
};

const MEASUREMENT_LEVEL_COLORS: Record<MeasurementLevel, string> = {
  nominal: 'bg-rose-100 text-rose-700',
  ordinal: 'bg-amber-100 text-amber-700',
  interval: 'bg-emerald-100 text-emerald-700',
  ratio: 'bg-sky-100 text-sky-700',
  text: 'bg-gray-100 text-gray-500',
};

// 리커트 척도 크기 계산 (숫자 값 기준)
function getLikertScaleSize(variable: { values: (string | number | null)[]; numericValues?: (number | null)[] }): number | null {
  const values = variable.numericValues ?? variable.values;
  const numericVals = values.filter((v): v is number => typeof v === 'number');
  if (numericVals.length === 0) return null;

  const min = Math.min(...numericVals);
  const max = Math.max(...numericVals);

  // 일반적인 리커트 척도 (1-5, 1-7 등)
  if (min >= 0 && max <= 10 && Number.isInteger(min) && Number.isInteger(max)) {
    return max - min + 1;
  }
  return null;
}

// 문항 유형 라벨 생성 (리커트는 척도 크기 포함)
function getQuestionTypeLabel(variable: { questionType: QuestionType; values: (string | number | null)[]; numericValues?: (number | null)[] }): string {
  if (variable.questionType === 'likert') {
    const scaleSize = getLikertScaleSize(variable);
    if (scaleSize) {
      return `${scaleSize}점`;
    }
  }
  return QUESTION_TYPE_LABELS[variable.questionType];
}

export function Sidebar() {
  const sampledDataset = useStore((state) => state.sampledDataset);
  const currentAnalysis = useStore((state) => state.currentAnalysis);

  // 리사이즈 상태
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // 전역 리커트 라벨 설정 모달
  const [likertSettingsOpen, setLikertSettingsOpen] = useState(false);
  const [likertScaleSize, setLikertScaleSize] = useState(5);

  // 리사이즈 핸들러
  const startResizing = useCallback(() => {
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback(
    (e: MouseEvent) => {
      if (isResizing && sidebarRef.current) {
        const newWidth = e.clientX - sidebarRef.current.getBoundingClientRect().left;
        if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
          setWidth(newWidth);
        }
      }
    },
    [isResizing]
  );

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', resize);
      window.addEventListener('mouseup', stopResizing);
    }

    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing, resize, stopResizing]);
  const selectedVariables = useStore((state) => state.selectedVariables);
  const setSelectedVariables = useStore((state) => state.setSelectedVariables);
  const toggleVariable = useStore((state) => state.toggleVariable);

  if (!sampledDataset) return null;

  // 변수가 현재 분석에 사용 가능한지 확인 (측정 수준 기반)
  const isVariableUsable = (variable: { type: string; measurementLevel: MeasurementLevel }) => {
    if (!currentAnalysis) return true;

    const allowed = ALLOWED_ANALYSES[variable.measurementLevel];

    switch (currentAnalysis) {
      case 'descriptive':
        // 기술통계: 모두 가능 (주관식 텍스트 포함)
        return true;
      case 'correlation':
        // 상관분석: 등간/비율만 (명명/서열은 Spearman 필요)
        return allowed.correlation;
      case 'regression':
        // 회귀분석: 등간/비율만
        return allowed.regression;
      case 'ttest':
        // t-test: 집단변수(명명) + 검정변수(등간/비율)
        // 명명도 집단변수로 사용 가능하도록
        return variable.type === 'categorical' ||
          (variable.measurementLevel === 'interval' || variable.measurementLevel === 'ratio');
      case 'anova':
        // ANOVA: 집단변수(명명) + 검정변수(등간/비율)
        return variable.type === 'categorical' ||
          (variable.measurementLevel === 'interval' || variable.measurementLevel === 'ratio');
      case 'chisquare':
        // 카이제곱: 범주형 변수 2개 (명명 척도)
        return variable.type === 'categorical' && variable.measurementLevel === 'nominal';
      default:
        return true;
    }
  };

  // 모든 변수 표시 (메타데이터 포함, 주관식 텍스트도 포함)
  const filteredVariables = sampledDataset.variables;

  // 분석별 선택 유효성 체크 (측정 수준 포함)
  const getSelectionGuide = () => {
    if (!currentAnalysis) return null;

    if (currentAnalysis === 'correlation') {
      if (selectedVariables.length < 2) {
        return '등간/비율 척도 변수 2개 이상을 선택해주세요.';
      }
      // 선택된 변수 중 명명/서열 척도가 있는지 확인
      const invalidVars = selectedVariables.filter((name) => {
        const v = sampledDataset.variables.find((v) => v.name === name);
        return v && (v.measurementLevel === 'nominal' || v.measurementLevel === 'ordinal');
      });
      if (invalidVars.length > 0) {
        return `'${invalidVars[0]}' 변수는 ${MEASUREMENT_LEVEL_LABELS[sampledDataset.variables.find(v => v.name === invalidVars[0])?.measurementLevel || 'nominal']} 척도예요. Pearson 상관에는 등간/비율 척도가 필요해요.`;
      }
    }

    if (currentAnalysis === 'ttest') {
      const selectedCategorical = selectedVariables.filter((name) => {
        const v = sampledDataset.variables.find((v) => v.name === name);
        return v?.type === 'categorical';
      });
      const selectedInterval = selectedVariables.filter((name) => {
        const v = sampledDataset.variables.find((v) => v.name === name);
        return v && (v.measurementLevel === 'interval' || v.measurementLevel === 'ratio');
      });

      if (selectedCategorical.length === 0 && selectedInterval.length === 0) {
        return '집단변수(명명 척도) 1개와 검정변수(등간/비율 척도) 1개를 선택해주세요.';
      }
      if (selectedCategorical.length === 0) {
        return '그룹을 나눌 집단변수(명명 척도)를 선택해주세요.';
      }
      if (selectedInterval.length === 0) {
        return '비교할 검정변수(등간/비율 척도)를 선택해주세요.';
      }

      // 범주형 변수의 그룹 수 체크
      const catVar = sampledDataset.variables.find(
        (v) => v.name === selectedCategorical[0]
      );
      if (catVar) {
        const uniqueGroups = new Set(
          catVar.values.filter((v) => v !== null && v !== '')
        );
        if (uniqueGroups.size !== 2) {
          return `선택한 '${catVar.name}' 변수는 ${uniqueGroups.size}개 그룹이 있어요. t-test는 2개 그룹만 비교할 수 있어요. ANOVA를 사용해보세요.`;
        }
      }
    }

    if (currentAnalysis === 'anova') {
      const selectedCategorical = selectedVariables.filter((name) => {
        const v = sampledDataset.variables.find((v) => v.name === name);
        return v?.type === 'categorical';
      });
      const selectedInterval = selectedVariables.filter((name) => {
        const v = sampledDataset.variables.find((v) => v.name === name);
        return v && (v.measurementLevel === 'interval' || v.measurementLevel === 'ratio');
      });

      if (selectedCategorical.length === 0 && selectedInterval.length === 0) {
        return '집단변수(명명 척도) 1개와 검정변수(등간/비율 척도) 1개를 선택해주세요.';
      }

      if (selectedCategorical.length > 0) {
        const catVar = sampledDataset.variables.find(
          (v) => v.name === selectedCategorical[0]
        );
        if (catVar) {
          const uniqueGroups = new Set(
            catVar.values.filter((v) => v !== null && v !== '')
          );
          if (uniqueGroups.size < 3) {
            return `선택한 '${catVar.name}' 변수는 ${uniqueGroups.size}개 그룹이 있어요. ANOVA는 3개 이상 그룹이 필요해요. t-test를 사용해보세요.`;
          }
        }
      }
    }

    if (currentAnalysis === 'regression') {
      if (selectedVariables.length < 2) {
        return '종속변수(결과) 1개와 독립변수(원인) 1개 이상을 선택해주세요. (등간/비율 척도만 가능)';
      }
      // 선택된 변수 중 등간/비율이 아닌 게 있는지 확인
      const invalidVars = selectedVariables.filter((name) => {
        const v = sampledDataset.variables.find((v) => v.name === name);
        return v && v.measurementLevel !== 'interval' && v.measurementLevel !== 'ratio';
      });
      if (invalidVars.length > 0) {
        return `'${invalidVars[0]}' 변수는 회귀분석에 사용할 수 없어요. 등간/비율 척도만 가능해요.`;
      }
    }

    return null;
  };

  const guide = getSelectionGuide();

  return (
    <div
      ref={sidebarRef}
      className="relative bg-white border-r border-gray-200 h-full flex"
      style={{ width }}
    >
      {/* 메인 콘텐츠 영역 */}
      <div className="flex-1 overflow-y-auto flex flex-col">
        {/* 전역 리커트 라벨 설정 모달 */}
        <LikertLabelEditor
          isOpen={likertSettingsOpen}
          onClose={() => setLikertSettingsOpen(false)}
          scaleSize={likertScaleSize}
        />

        {/* 변수 목록 또는 단계별 가이드 */}
        <div className="p-5 flex-1 overflow-y-auto">
          {/* 분석 유형별 UI 표시 */}
          {currentAnalysis === 'demographics' ? (
            <SegmentSelector />
          ) : currentAnalysis === 'crosstab' ? (
            <PivotTableSelector />
          ) : currentAnalysis === 'ttest' ? (
            <GroupComparisonSelector variables={filteredVariables} />
          ) : currentAnalysis === 'anova' ? (
            <MultiGroupComparisonSelector variables={filteredVariables} />
          ) : currentAnalysis === 'chisquare' ? (
            <ChiSquareSelector variables={filteredVariables} />
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">변수 목록</h3>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      const usableVariables = filteredVariables
                        .filter((v) => isVariableUsable(v) && !v.isMetadata)
                        .map((v) => v.name);
                      setSelectedVariables(usableVariables);
                    }}
                    className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  >
                    전체 선택
                  </button>
                  <button
                    onClick={() => setSelectedVariables([])}
                    className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded transition-colors"
                  >
                    전체 해제
                  </button>
                </div>
              </div>
              {/* 전역 리커트 라벨 설정 */}
              <div className="flex items-center gap-2 mb-3">
                <button
                  onClick={() => {
                    setLikertScaleSize(5);
                    setLikertSettingsOpen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-2 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                  title="5점 리커트 척도 기본 라벨 설정"
                >
                  <Settings className="w-3.5 h-3.5" />
                  5점 척도
                </button>
                <button
                  onClick={() => {
                    setLikertScaleSize(7);
                    setLikertSettingsOpen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-2 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                  title="7점 리커트 척도 기본 라벨 설정"
                >
                  <Settings className="w-3.5 h-3.5" />
                  7점 척도
                </button>
              </div>
              <div className="space-y-1">
                {filteredVariables.map((variable) => {
                  const isSelected = selectedVariables.includes(variable.name);
                  const isUsable = isVariableUsable(variable) && !variable.isMetadata;

                  return (
                    <button
                      key={variable.name}
                      onClick={() => isUsable && toggleVariable(variable.name)}
                      disabled={!isUsable}
                      className={`
                        w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-sm
                        transition-colors
                        ${variable.isMetadata
                          ? 'opacity-50 cursor-not-allowed bg-gray-100'
                          : !isUsable
                            ? 'opacity-40 cursor-not-allowed'
                            : isSelected
                              ? 'bg-blue-50 text-blue-700'
                              : 'hover:bg-gray-50 text-gray-700'
                        }
                      `}
                    >
                      {/* 컬럼 레터 */}
                      <span className="text-xs font-mono text-gray-400 w-6 flex-shrink-0">
                        {variable.columnLetter}열
                      </span>
                      {/* 체크박스 (메타데이터가 아닌 경우에만) */}
                      {!variable.isMetadata && (
                        <div
                          className={`
                            w-4 h-4 rounded border flex items-center justify-center flex-shrink-0
                            ${isSelected
                              ? 'bg-blue-600 border-blue-600'
                              : 'border-gray-300'
                            }
                          `}
                        >
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                      )}
                      {/* 메타데이터 표시 */}
                      {variable.isMetadata && (
                        <span className="text-xs px-2 py-0.5 rounded-md bg-gray-200 text-gray-500 flex-shrink-0">
                          제외
                        </span>
                      )}
                      <span className="truncate flex-1" title={variable.name}>{variable.name}</span>
                      {/* 문항유형 & 측정수준 (메타데이터가 아닌 경우에만) */}
                      {!variable.isMetadata && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded ${QUESTION_TYPE_COLORS[variable.questionType]}`}
                            title={`문항유형: ${QUESTION_TYPE_LABELS[variable.questionType]}${variable.questionType === 'likert' ? ` (${getLikertScaleSize(variable) || '?'}점 척도)` : ''}`}
                          >
                            {getQuestionTypeLabel(variable)}
                          </span>
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded ${MEASUREMENT_LEVEL_COLORS[variable.measurementLevel]}`}
                            title={`측정수준: ${MEASUREMENT_LEVEL_LABELS[variable.measurementLevel]}`}
                          >
                            {MEASUREMENT_LEVEL_LABELS[variable.measurementLevel]}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {guide && (
                <div className="mt-3 p-4 bg-amber-50 rounded-xl border border-amber-200">
                  <div className="flex gap-2">
                    <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800">{guide}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 리사이즈 핸들 */}
      <div
        className={`
          absolute top-0 right-0 w-2 h-full cursor-col-resize
          flex items-center justify-center
          hover:bg-blue-100 transition-colors
          ${isResizing ? 'bg-blue-200' : ''}
        `}
        onMouseDown={startResizing}
      >
        <div className="w-0.5 h-8 bg-gray-300 rounded-full" />
      </div>
    </div>
  );
}
