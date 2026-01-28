import { useMemo, useState } from 'react';
import {
  Database, BarChart3, AlertTriangle, CheckCircle,
  HelpCircle, Lightbulb, ArrowRight,
  Hash, Type, List, AlertCircle, Settings, X, Users
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { DataOverviewResult as DataOverviewResultType, AnalysisType, MeasurementLevel } from '../../types';
import { QUESTION_TYPE_LABELS } from '../../types';
import { DataCleaningSection } from './DataCleaningSection';
import { ReverseCodeGuide } from './ReverseCodeGuide';
import { LikertLabelEditor } from '../common/LikertLabelEditor';
import { detectCarelessResponses } from '../../utils/statistics';

interface DataOverviewResultProps {
  result: DataOverviewResultType;
}

// 측정 수준 라벨 (사용자 친화적)
const SCALE_LABELS: Record<MeasurementLevel, { name: string; description: string }> = {
  nominal: { name: '명명', description: '범주 분류 목적으로 숫자를 부여 (성별, 지역)' },
  ordinal: { name: '서열', description: '순서 있는 범주 (학년, 만족도)' },
  interval: { name: '등간', description: '단위 크기가 동일하나, 다른 척도와 직접 비교 불가' },
  ratio: { name: '비율', description: '절대 0점 존재 (나이, 점수)' },
  text: { name: '텍스트', description: '주관식 응답' },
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
function getQuestionTypeLabelWithScale(variable: { questionType: string; values: (string | number | null)[]; numericValues?: (number | null)[] }): string {
  if (variable.questionType === 'likert') {
    const scaleSize = getLikertScaleSize(variable);
    if (scaleSize) {
      return `${scaleSize}점`;
    }
  }
  return QUESTION_TYPE_LABELS[variable.questionType as keyof typeof QUESTION_TYPE_LABELS] || variable.questionType;
}

export function DataOverviewResult({ result }: DataOverviewResultProps) {
  const setCurrentAnalysis = useStore((state) => state.setCurrentAnalysis);
  const sampledDataset = useStore((state) => state.sampledDataset);
  const likertSettings = useStore((state) => state.likertSettings);
  const updateMeasurementLevel = useStore((state) => state.updateMeasurementLevel);

  // Likert 에디터 상태
  const [likertEditorOpen, setLikertEditorOpen] = useState(false);
  const [selectedVarForLikert, setSelectedVarForLikert] = useState<{ name: string; scaleSize: number } | null>(null);

  // 측정 수준 편집 상태
  const [editingMeasurementVar, setEditingMeasurementVar] = useState<string | null>(null);

  // 설명 팝업 상태들
  const [showNormalityPopup, setShowNormalityPopup] = useState(false);
  const [showVariableNamePopup, setShowVariableNamePopup] = useState(false);
  const [showQuestionTypePopup, setShowQuestionTypePopup] = useState(false);
  const [showScalePopup, setShowScalePopup] = useState(false);
  const [showSettingsPopup, setShowSettingsPopup] = useState(false);
  const [showMissingPopup, setShowMissingPopup] = useState(false);
  const [showOutlierPopup, setShowOutlierPopup] = useState(false);

  // 변수 목록 (결측치/이상치 표시용)
  const variables = sampledDataset?.variables.filter(v => !v.isMetadata) || [];

  // 이상치 정보 맵 생성 (빠른 조회용)
  const outlierMap = useMemo(() => {
    const map = new Map<string, { count: number; percent: number }>();
    result.outlierAnalysis.byVariable.forEach(v => {
      map.set(v.name, { count: v.outlierCount, percent: v.outlierPercent });
    });
    return map;
  }, [result.outlierAnalysis.byVariable]);

  // 정규성 정보 맵 생성 (빠른 조회용)
  const normalityMap = useMemo(() => {
    const map = new Map<string, {
      skewness: number;
      kurtosis: number;
      isNormal: boolean;
      normalityStatus: 'normal' | 'mild' | 'moderate' | 'severe';
    }>();
    if (result.normalityAnalysis) {
      result.normalityAnalysis.byVariable.forEach(v => {
        map.set(v.name, {
          skewness: v.skewness,
          kurtosis: v.kurtosis,
          isNormal: v.isNormal,
          normalityStatus: v.normalityStatus,
        });
      });
    }
    return map;
  }, [result.normalityAnalysis]);

  // 불성실 응답 탐지
  const carelessResponses = useMemo(() => {
    if (!sampledDataset) return null;
    const likertVariables = variables.filter(v => v.questionType === 'likert');
    if (likertVariables.length < 3) return null;
    return detectCarelessResponses(sampledDataset.rows, likertVariables);
  }, [sampledDataset, variables]);

  // 리커트 스케일 사이즈 계산
  const getLikertScaleSize = (variable: typeof variables[0]): number | null => {
    if (variable.questionType !== 'likert') return null;

    // 텍스트 값 리커트의 경우 numericValues 필드 활용
    if (variable.numericValues && variable.numericValues.length > 0) {
      const validNumeric = variable.numericValues.filter(
        (v): v is number => v !== null && v !== undefined
      );
      if (validNumeric.length > 0) {
        const max = Math.max(...validNumeric);
        const min = Math.min(...validNumeric);
        return max - min + 1;
      }
    }

    // 기존 방식: 숫자로 코딩된 데이터
    const values = variable.values.filter(v => v !== null && v !== '');
    const numericValues = values
      .map(v => typeof v === 'number' ? v : parseInt(String(v)))
      .filter(v => !isNaN(v));
    if (numericValues.length === 0) return null;
    const max = Math.max(...numericValues);
    const min = Math.min(...numericValues);
    return max - min + 1;
  };

  // 리커트 에디터 열기
  const openLikertEditor = (varName: string, scaleSize: number) => {
    setSelectedVarForLikert({ name: varName, scaleSize });
    setLikertEditorOpen(true);
  };

  // 데이터 품질 점수 계산
  const dataQualityScore = useMemo(() => {
    const missingPenalty = Math.min(result.missingAnalysis.missingPercentage * 2, 30);
    const outlierPenalty = Math.min(
      (result.outlierAnalysis.variablesWithOutliers / Math.max(result.variableTypes.continuous, 1)) * 20,
      20
    );
    return Math.max(0, Math.round(100 - missingPenalty - outlierPenalty));
  }, [result]);

  // 품질 등급
  const getQualityGrade = (score: number) => {
    if (score >= 90) return { label: '우수', color: 'text-green-600 bg-green-50', icon: CheckCircle };
    if (score >= 70) return { label: '양호', color: 'text-blue-600 bg-blue-50', icon: CheckCircle };
    if (score >= 50) return { label: '보통', color: 'text-yellow-600 bg-yellow-50', icon: AlertCircle };
    return { label: '주의 필요', color: 'text-red-600 bg-red-50', icon: AlertTriangle };
  };

  const quality = getQualityGrade(dataQualityScore);
  const QualityIcon = quality.icon;

  // 분석으로 이동
  const goToAnalysis = (type: AnalysisType) => {
    setCurrentAnalysis(type);
  };

  return (
    <div className="space-y-6">
      {/* 헤더 - 데이터 요약 */}
      <div className="bg-gradient-to-r from-slate-50 to-blue-50 rounded-xl p-6 border border-slate-200">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Database className="w-7 h-7 text-blue-600" />
              데이터 탐색
            </h2>
            <p className="text-gray-600 mt-1">
              데이터를 이해하고 분석 방향을 잡는 첫 단계예요
            </p>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${quality.color}`}>
            <QualityIcon className="w-5 h-5" />
            <div>
              <div className="text-sm font-medium">데이터 품질</div>
              <div className="text-lg font-bold">{quality.label} ({dataQualityScore}점)</div>
            </div>
          </div>
        </div>

        {/* 기본 통계 카드 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg p-4 shadow-sm border">
            <div className="text-gray-500 text-sm mb-1">전체 응답</div>
            <div className="text-2xl font-bold text-gray-900">{result.totalRows.toLocaleString()}건</div>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border">
            <div className="text-gray-500 text-sm mb-1">변수(문항) 수</div>
            <div className="text-2xl font-bold text-gray-900">{result.totalColumns}개</div>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border">
            <div className="text-gray-500 text-sm mb-1">결측치</div>
            <div className="text-2xl font-bold text-gray-900">
              {result.missingAnalysis.missingPercentage.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-400">
              {result.missingAnalysis.totalMissingCells.toLocaleString()}개 셀
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border">
            <div className="text-gray-500 text-sm mb-1">이상치 변수</div>
            <div className="text-2xl font-bold text-gray-900">
              {result.outlierAnalysis.variablesWithOutliers}개
            </div>
            <div className="text-xs text-gray-400">
              수치형 {result.variableTypes.continuous}개 중
            </div>
          </div>
        </div>

        {/* 샘플 크기 경고 */}
        {result.totalRows < 30 && (
          <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-amber-800">표본 크기 주의</div>
                <p className="text-sm text-amber-700 mt-1">
                  응답 수가 {result.totalRows}건으로 적습니다.
                  {result.totalRows < 10 && ' 통계 분석의 신뢰도가 매우 낮을 수 있습니다.'}
                  {result.totalRows >= 10 && result.totalRows < 30 && ' t-test, 상관분석 등의 결과 해석에 주의가 필요합니다.'}
                </p>
                <p className="text-xs text-amber-600 mt-1">
                  일반적으로 30건 이상의 표본이 권장됩니다. (중심극한정리)
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 불성실 응답 경고 */}
        {carelessResponses && carelessResponses.suspiciousRows.length > 0 && (
          <div className="mt-4 p-3 rounded-lg bg-orange-50 border border-orange-200">
            <div className="flex items-start gap-2">
              <Users className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-orange-800">불성실 응답 의심</div>
                <p className="text-sm text-orange-700 mt-1">
                  {carelessResponses.suspiciousRows.length}건 ({carelessResponses.summary.suspiciousPercentage.toFixed(1)}%)의 응답이 불성실 응답으로 의심됩니다.
                </p>
                <div className="text-xs text-orange-600 mt-1 space-y-0.5">
                  {carelessResponses.summary.straightliningCount > 0 && (
                    <p>• 동일 응답 패턴: {carelessResponses.summary.straightliningCount}건 (모든 문항에 같은 값 응답)</p>
                  )}
                  {carelessResponses.summary.extremeCount > 0 && (
                    <p>• 극단값 응답: {carelessResponses.summary.extremeCount}건 (최솟값 또는 최댓값만 선택)</p>
                  )}
                </div>
                <p className="text-xs text-orange-500 mt-2">
                  의심 행 번호: {carelessResponses.suspiciousRows.slice(0, 10).map(r => r.rowIndex).join(', ')}
                  {carelessResponses.suspiciousRows.length > 10 && ` 외 ${carelessResponses.suspiciousRows.length - 10}건`}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 데이터 구성 - 인라인 표시 */}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span className="font-medium text-gray-600">데이터 구성:</span>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 rounded-lg border border-blue-100">
          <Hash className="w-4 h-4 text-blue-600" />
          <span className="font-medium text-blue-700">숫자형 {result.variableTypes.continuous}개</span>
          <span className="text-blue-500 text-xs">(평균, 상관, 회귀)</span>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 rounded-lg border border-purple-100">
          <List className="w-4 h-4 text-purple-600" />
          <span className="font-medium text-purple-700">선택형 {result.variableTypes.categorical}개</span>
          <span className="text-purple-500 text-xs">(빈도, 집단비교)</span>
        </div>
        {result.variableTypes.text > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
            <Type className="w-4 h-4 text-gray-600" />
            <span className="font-medium text-gray-700">주관식 {result.variableTypes.text}개</span>
          </div>
        )}
      </div>

      {/* 전체 변수 목록 */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <List className="w-5 h-5 text-blue-500" />
            전체 변수 목록
            <span className="text-sm font-normal text-gray-500">({variables.length}개)</span>
            {result.missingAnalysis.variablesWithMissing > 0 && (
              <span className="text-sm font-normal text-amber-600 bg-amber-50 px-2 py-0.5 rounded ml-2">
                {result.missingAnalysis.variablesWithMissing}개 변수에 결측 있음
              </span>
            )}
          </h3>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <HelpCircle className="w-3 h-3" />
            <span>컬럼 헤더 클릭 시 상세 설명</span>
          </div>
        </div>

        <div className="max-h-[500px] overflow-y-auto border rounded-lg">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th className="px-2 py-2 text-left text-gray-600 font-medium w-12">열</th>
                <th className="px-2 py-2 text-left text-gray-600 font-medium">
                  <button
                    onClick={() => setShowVariableNamePopup(true)}
                    className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline cursor-pointer"
                    title="변수란? 클릭하여 자세히 알아보기"
                  >
                    변수명
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-2 py-2 text-center text-gray-600 font-medium w-20">
                  <button
                    onClick={() => setShowQuestionTypePopup(true)}
                    className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline cursor-pointer"
                    title="문항 유형이란? 클릭하여 자세히 알아보기"
                  >
                    유형
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-2 py-2 text-center text-gray-600 font-medium w-16">
                  <button
                    onClick={() => setShowScalePopup(true)}
                    className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline cursor-pointer"
                    title="측정 척도란? 클릭하여 자세히 알아보기"
                  >
                    척도
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-2 py-2 text-center text-gray-600 font-medium w-12">
                  <button
                    onClick={() => setShowSettingsPopup(true)}
                    className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline cursor-pointer"
                    title="설정이란? 클릭하여 자세히 알아보기"
                  >
                    설정
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-2 py-2 text-right text-gray-600 font-medium w-24">
                  <button
                    onClick={() => setShowMissingPopup(true)}
                    className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline cursor-pointer justify-end w-full"
                    title="결측치란? 클릭하여 자세히 알아보기"
                  >
                    결측
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-2 py-2 text-right text-gray-600 font-medium w-24">
                  <button
                    onClick={() => setShowOutlierPopup(true)}
                    className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline cursor-pointer justify-end w-full"
                    title="이상치란? 클릭하여 자세히 알아보기"
                  >
                    이상치
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-2 py-2 text-center text-gray-600 font-medium w-20">
                  <button
                    onClick={() => setShowNormalityPopup(true)}
                    className="inline-flex items-center gap-1 hover:text-blue-600 hover:underline cursor-pointer"
                    title="정규분포란? 클릭하여 자세히 알아보기"
                  >
                    정규성
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {variables.map((v) => {
                const missingPercent = (v.missingCount / result.totalRows) * 100;
                const missingColor = missingPercent >= 20 ? 'text-red-600 bg-red-50' :
                                    missingPercent >= 5 ? 'text-amber-600 bg-amber-50' :
                                    missingPercent > 0 ? 'text-blue-600' : 'text-green-600';
                const scaleInfo = SCALE_LABELS[v.measurementLevel];
                const likertScaleSize = getLikertScaleSize(v);
                const hasCustomLikertLabel = likertSettings.variableLabels[v.name] !== undefined;
                const hasCustomScaleRange = likertSettings.variableScaleRanges[v.name] !== undefined;
                const outlierInfo = outlierMap.get(v.name);

                // 문항 유형별 스타일
                const getQuestionTypeStyle = (questionType: typeof v.questionType) => {
                  switch (questionType) {
                    case 'likert':
                      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
                    case 'multiple-choice':
                      return 'bg-purple-50 text-purple-700 border-purple-200';
                    case 'checkbox':
                      return 'bg-pink-50 text-pink-700 border-pink-200';
                    case 'dichotomous':
                      return 'bg-cyan-50 text-cyan-700 border-cyan-200';
                    case 'open-ended':
                      return 'bg-gray-50 text-gray-700 border-gray-200';
                    case 'semantic':
                      return 'bg-teal-50 text-teal-700 border-teal-200';
                    case 'grid':
                      return 'bg-amber-50 text-amber-700 border-amber-200';
                    default:
                      return 'bg-gray-50 text-gray-600 border-gray-200';
                  }
                };

                return (
                  <tr key={v.name} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-2 py-2 text-gray-400 font-mono text-xs">{v.columnLetter}</td>
                    <td className="px-2 py-2 text-gray-900 max-w-[280px]">
                      <div className="flex items-center gap-1">
                        <span
                          className="truncate block"
                          title={v.name}
                        >
                          {v.name}
                        </span>
                        {/* 역코딩 문항 표시 */}
                        {v.isReverseCoded && (
                          <span
                            className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200 font-medium"
                            title="역코딩 문항으로 설정됨. 상관분석 시 점수가 자동 변환됩니다."
                          >
                            역코딩
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <span
                        className={`text-xs px-2 py-1 rounded border ${getQuestionTypeStyle(v.questionType)}`}
                        title={v.questionType === 'likert' ? `${getLikertScaleSize(v) || '?'}점 리커트 척도` : QUESTION_TYPE_LABELS[v.questionType]}
                      >
                        {getQuestionTypeLabelWithScale(v)}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center relative">
                      {editingMeasurementVar === v.name ? (
                        <select
                          className="text-xs px-1.5 py-0.5 rounded border border-blue-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                          value={v.measurementLevel}
                          onChange={(e) => {
                            updateMeasurementLevel(v.name, e.target.value as MeasurementLevel);
                            setEditingMeasurementVar(null);
                          }}
                          onBlur={() => setEditingMeasurementVar(null)}
                          autoFocus
                        >
                          <option value="nominal">명명</option>
                          <option value="ordinal">서열</option>
                          <option value="interval">등간</option>
                          <option value="ratio">비율</option>
                          <option value="text">텍스트</option>
                        </select>
                      ) : (
                        <button
                          onClick={() => setEditingMeasurementVar(v.name)}
                          className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-700 cursor-pointer transition-colors"
                          title={`${scaleInfo.description}\n클릭하여 변경`}
                        >
                          {scaleInfo.name}
                        </button>
                      )}
                    </td>
                    <td className="px-2 py-2 text-center">
                      {(v.questionType === 'likert' || v.measurementLevel === 'ordinal' || v.measurementLevel === 'interval') && likertScaleSize ? (
                        <button
                          onClick={() => openLikertEditor(v.name, likertScaleSize)}
                          className={`p-1 rounded hover:bg-gray-200 transition-colors ${
                            hasCustomLikertLabel || hasCustomScaleRange ? 'text-indigo-600' : 'text-gray-400'
                          }`}
                          title={hasCustomLikertLabel || hasCustomScaleRange ? '커스텀 설정됨' : '라벨/범위 설정'}
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {v.missingCount > 0 ? (
                        <span className={`text-xs px-1.5 py-0.5 rounded ${missingColor}`}>
                          {v.missingCount} ({missingPercent.toFixed(1)}%)
                        </span>
                      ) : (
                        <span className="text-xs text-green-600">-</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {outlierInfo ? (
                        <span className="text-xs px-1.5 py-0.5 rounded text-orange-600 bg-orange-50">
                          {outlierInfo.count} ({outlierInfo.percent.toFixed(1)}%)
                        </span>
                      ) : v.type === 'continuous' ? (
                        <span className="text-xs text-green-600">-</span>
                      ) : (
                        <span className="text-xs text-gray-300">-</span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-center">
                      {(() => {
                        const normalityInfo = normalityMap.get(v.name);
                        if (!normalityInfo) {
                          return v.type === 'continuous' ? (
                            <span className="text-xs text-gray-400">-</span>
                          ) : (
                            <span className="text-xs text-gray-300">-</span>
                          );
                        }
                        const statusStyles = {
                          normal: 'text-green-700 bg-green-100',
                          mild: 'text-blue-700 bg-blue-100',
                          moderate: 'text-amber-700 bg-amber-100',
                          severe: 'text-red-700 bg-red-100',
                        };
                        const statusLabels = {
                          normal: '정규',
                          mild: '약간↗',
                          moderate: '비정규',
                          severe: '심한↗',
                        };
                        return (
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded cursor-help ${statusStyles[normalityInfo.normalityStatus]}`}
                            title={`왜도: ${normalityInfo.skewness}, 첨도: ${normalityInfo.kurtosis}`}
                          >
                            {statusLabels[normalityInfo.normalityStatus]}
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 범례 */}
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-gray-500">
          <div className="flex items-center gap-3">
            <span className="font-medium text-gray-600">유형:</span>
            <span className="px-1.5 py-0.5 rounded border bg-indigo-50 text-indigo-700 border-indigo-200">리커트</span>
            <span className="px-1.5 py-0.5 rounded border bg-purple-50 text-purple-700 border-purple-200">객관식</span>
            <span className="px-1.5 py-0.5 rounded border bg-pink-50 text-pink-700 border-pink-200">복수선택</span>
            <span className="px-1.5 py-0.5 rounded border bg-cyan-50 text-cyan-700 border-cyan-200">이분형</span>
            <span className="px-1.5 py-0.5 rounded border bg-gray-50 text-gray-700 border-gray-200">주관식</span>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-gray-500">
          <div className="flex items-center gap-3">
            <span className="font-medium text-gray-600">정규성:</span>
            <span className="px-1.5 py-0.5 rounded bg-green-100 text-green-700">정규</span>
            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">약간↗</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">비정규</span>
            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700">심한↗</span>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-gray-500">
          <div className="flex items-center gap-3">
            <span className="font-medium text-gray-600">결측/이상치:</span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500"></span> 없음
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> 5~20%
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500"></span> 20%+
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span> 이상치 있음
            </span>
          </div>
        </div>
      </div>

      {/* 리커트 라벨 에디터 모달 */}
      {selectedVarForLikert && (
        <LikertLabelEditor
          isOpen={likertEditorOpen}
          onClose={() => {
            setLikertEditorOpen(false);
            setSelectedVarForLikert(null);
          }}
          variableName={selectedVarForLikert.name}
          scaleSize={selectedVarForLikert.scaleSize}
        />
      )}

      {/* 데이터 클리닝 섹션 */}
      <DataCleaningSection variables={variables} totalRows={result.totalRows} />

      {/* 역코딩 가이드 */}
      <ReverseCodeGuide />

      {/* 분석 추천 */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-indigo-500" />
          이 데이터로 할 수 있는 분석
        </h3>

        {result.analysisReadiness.recommendations.length > 0 && (
          <div className="mb-4 p-4 bg-white rounded-lg border">
            <div className="text-sm text-gray-700 space-y-2">
              {result.analysisReadiness.recommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <ArrowRight className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {result.analysisReadiness.canDoDescriptive && (
            <button
              onClick={() => goToAnalysis('descriptive')}
              className="flex items-center gap-2 p-3 bg-white rounded-lg border-2 border-transparent hover:border-indigo-300 transition-colors text-left"
            >
              <BarChart3 className="w-5 h-5 text-indigo-500" />
              <div>
                <div className="font-medium text-gray-900">기술통계</div>
                <div className="text-xs text-gray-500">평균, 분포 확인</div>
              </div>
            </button>
          )}

          {result.analysisReadiness.canDoTTest && (
            <button
              onClick={() => goToAnalysis('ttest')}
              className="flex items-center gap-2 p-3 bg-white rounded-lg border-2 border-transparent hover:border-indigo-300 transition-colors text-left"
            >
              <CheckCircle className="w-5 h-5 text-blue-500" />
              <div>
                <div className="font-medium text-gray-900">집단 비교</div>
                <div className="text-xs text-gray-500">2개 집단 차이</div>
              </div>
            </button>
          )}

          {result.analysisReadiness.canDoAnova && (
            <button
              onClick={() => goToAnalysis('anova')}
              className="flex items-center gap-2 p-3 bg-white rounded-lg border-2 border-transparent hover:border-indigo-300 transition-colors text-left"
            >
              <CheckCircle className="w-5 h-5 text-purple-500" />
              <div>
                <div className="font-medium text-gray-900">다중 집단 비교</div>
                <div className="text-xs text-gray-500">3개+ 집단 차이</div>
              </div>
            </button>
          )}

          {result.analysisReadiness.canDoCorrelation && (
            <button
              onClick={() => goToAnalysis('correlation')}
              className="flex items-center gap-2 p-3 bg-white rounded-lg border-2 border-transparent hover:border-indigo-300 transition-colors text-left"
            >
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <div className="font-medium text-gray-900">상관분석</div>
                <div className="text-xs text-gray-500">변수 간 관계</div>
              </div>
            </button>
          )}

          {result.analysisReadiness.canDoChiSquare && (
            <button
              onClick={() => goToAnalysis('chisquare')}
              className="flex items-center gap-2 p-3 bg-white rounded-lg border-2 border-transparent hover:border-indigo-300 transition-colors text-left"
            >
              <CheckCircle className="w-5 h-5 text-pink-500" />
              <div>
                <div className="font-medium text-gray-900">범주 관련성</div>
                <div className="text-xs text-gray-500">범주형 변수 관계</div>
              </div>
            </button>
          )}

          {result.analysisReadiness.canDoRegression && (
            <button
              onClick={() => goToAnalysis('regression')}
              className="flex items-center gap-2 p-3 bg-white rounded-lg border-2 border-transparent hover:border-indigo-300 transition-colors text-left"
            >
              <CheckCircle className="w-5 h-5 text-orange-500" />
              <div>
                <div className="font-medium text-gray-900">회귀분석</div>
                <div className="text-xs text-gray-500">예측 모델</div>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* 변수명 설명 팝업 */}
      {showVariableNamePopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-800">변수(Variable)란?</h3>
              <button onClick={() => setShowVariableNamePopup(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">📊 변수(Variable)란?</h4>
                <p className="text-sm text-gray-600">
                  변수는 연구에서 <strong>측정하거나 관찰하는 특성</strong>을 말해요.
                  설문조사에서는 각 문항이 하나의 변수가 됩니다.
                </p>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">🔍 변수의 종류</h4>
                <div className="space-y-2 text-sm text-blue-800">
                  <div><strong>독립변수(Independent Variable)</strong>: 원인이 되는 변수. 연구자가 조작하거나 분류 기준으로 사용</div>
                  <div><strong>종속변수(Dependent Variable)</strong>: 결과가 되는 변수. 독립변수의 영향을 받는 변수</div>
                  <div><strong>통제변수(Control Variable)</strong>: 영향을 통제하기 위해 고정시키는 변수</div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">📝 예시</h4>
                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                  <p className="mb-2">"<strong>성별</strong>에 따라 <strong>수학 성적</strong>에 차이가 있는가?"</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li><strong>독립변수</strong>: 성별 (남/여)</li>
                    <li><strong>종속변수</strong>: 수학 성적</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 bg-gray-100 rounded-lg text-xs text-gray-600">
                <strong>📚 참고문헌</strong><br />
                Kerlinger, F. N., & Lee, H. B. (2000). <em>Foundations of Behavioral Research</em> (4th ed.). Harcourt College Publishers.
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowVariableNamePopup(false)} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 유형(문항 유형) 설명 팝업 */}
      {showQuestionTypePopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-800">문항 유형이란?</h3>
              <button onClick={() => setShowQuestionTypePopup(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">📋 문항 유형이란?</h4>
                <p className="text-sm text-gray-600">
                  설문조사에서 응답자가 답변하는 <strong>형식</strong>을 말해요.
                  문항 유형에 따라 적절한 분석 방법이 달라집니다.
                </p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">🔢 주요 문항 유형</h4>
                <div className="space-y-2">
                  <div className="p-2 bg-indigo-50 rounded-lg border border-indigo-200">
                    <span className="text-xs px-2 py-1 rounded bg-indigo-100 text-indigo-700 font-medium">리커트</span>
                    <p className="text-sm text-gray-700 mt-1">"매우 그렇지 않다(1) ~ 매우 그렇다(5)" 처럼 동의 정도를 숫자로 표시. 평균, 상관분석 가능</p>
                  </div>
                  <div className="p-2 bg-purple-50 rounded-lg border border-purple-200">
                    <span className="text-xs px-2 py-1 rounded bg-purple-100 text-purple-700 font-medium">객관식</span>
                    <p className="text-sm text-gray-700 mt-1">여러 보기 중 하나만 선택. 빈도분석, 카이제곱 검정에 사용</p>
                  </div>
                  <div className="p-2 bg-pink-50 rounded-lg border border-pink-200">
                    <span className="text-xs px-2 py-1 rounded bg-pink-100 text-pink-700 font-medium">복수선택</span>
                    <p className="text-sm text-gray-700 mt-1">여러 보기 중 복수 선택 가능. 다중응답 빈도분석 필요</p>
                  </div>
                  <div className="p-2 bg-cyan-50 rounded-lg border border-cyan-200">
                    <span className="text-xs px-2 py-1 rounded bg-cyan-100 text-cyan-700 font-medium">이분형</span>
                    <p className="text-sm text-gray-700 mt-1">"예/아니오" 처럼 두 가지 중 선택. 빈도분석, 로지스틱 회귀에 사용</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg border border-gray-200">
                    <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-700 font-medium">주관식</span>
                    <p className="text-sm text-gray-700 mt-1">자유롭게 텍스트 입력. 내용분석, 키워드 분석에 사용</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gray-100 rounded-lg text-xs text-gray-600">
                <strong>📚 참고문헌</strong><br />
                Dillman, D. A., Smyth, J. D., & Christian, L. M. (2014). <em>Internet, Phone, Mail, and Mixed-Mode Surveys: The Tailored Design Method</em> (4th ed.). Wiley.
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowQuestionTypePopup(false)} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 척도(측정 수준) 설명 팝업 */}
      {showScalePopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-800">측정 척도(Scale of Measurement)란?</h3>
              <button onClick={() => setShowScalePopup(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">📏 측정 척도란?</h4>
                <p className="text-sm text-gray-600">
                  데이터가 가지는 <strong>수학적 속성의 수준</strong>을 말해요.
                  Stevens(1946)가 제안한 4가지 척도가 가장 널리 사용됩니다.
                </p>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">🔍 왜 척도가 중요한가요?</h4>
                <p className="text-sm text-blue-800">
                  척도 수준에 따라 <strong>사용할 수 있는 통계 기법이 달라져요</strong>.
                  예를 들어 명명척도는 평균을 구할 수 없고, 등간/비율척도만 회귀분석이 가능해요.
                </p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">📊 4가지 측정 척도</h4>
                <div className="space-y-2">
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-medium">명명</span>
                      <span className="text-sm font-medium text-gray-900">Nominal Scale</span>
                    </div>
                    <p className="text-sm text-gray-600">관찰 대상을 범주로 분류하기 위한 목적으로 숫자를 부여 (예: 성별 - 남=1, 여=2)</p>
                    <p className="text-xs text-gray-500 mt-1">가능한 분석: 빈도, 최빈값, 카이제곱</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-medium">서열</span>
                      <span className="text-sm font-medium text-gray-900">Ordinal Scale</span>
                    </div>
                    <p className="text-sm text-gray-600">순서가 있지만 간격이 동일하지 않음 (예: 1등, 2등, 3등)</p>
                    <p className="text-xs text-gray-500 mt-1">가능한 분석: 중앙값, 백분위, Spearman 상관</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-medium">등간</span>
                      <span className="text-sm font-medium text-gray-900">Interval Scale</span>
                    </div>
                    <p className="text-sm text-gray-600">문항 간 단위 크기가 동일하지만, 절대 영점(0이 '없음')의 개념이 희박하여 서로 다른 등간 척도로 측정된 값끼리 그대로 비교할 수 없음</p>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      예: "향후 3년 간 한국 경제 전망은?" — ①매우 어둡다 ②어둡다 ③잘 모르겠다 ④밝다 ⑤매우 밝다
                    </p>
                    <p className="text-xs text-gray-500 mt-1">가능한 분석: 평균, 표준편차, t-test, ANOVA</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-medium">비율</span>
                      <span className="text-sm font-medium text-gray-900">Ratio Scale</span>
                    </div>
                    <p className="text-sm text-gray-600">절대 영점 존재 — 0이 진짜 '없음'을 의미하여 비율 계산 가능 (예: 나이, 소득, 점수)</p>
                    <p className="text-xs text-gray-500 mt-1">가능한 분석: 모든 통계 기법 사용 가능</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gray-100 rounded-lg text-xs text-gray-600">
                <strong>📚 참고문헌</strong><br />
                Stevens, S. S. (1946). On the theory of scales of measurement. <em>Science, 103</em>(2684), 677-680.<br />
                이은영 (2019). <em>의류학연구방법론</em>. 교문사.
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowScalePopup(false)} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 설정 설명 팝업 */}
      {showSettingsPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-800">설정이란?</h3>
              <button onClick={() => setShowSettingsPopup(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">⚙️ 설정이란?</h4>
                <p className="text-sm text-gray-600">
                  리커트 척도나 서열/등간 척도 변수에 대해 <strong>라벨과 유효 범위</strong>를 설정하는 기능이에요.
                </p>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">📝 설정할 수 있는 항목</h4>
                <div className="space-y-2 text-sm text-blue-800">
                  <div>
                    <strong>1. 척도 라벨</strong><br />
                    숫자에 의미를 부여해요. 예: 1="매우 그렇지 않다", 5="매우 그렇다"
                  </div>
                  <div>
                    <strong>2. 유효 범위</strong><br />
                    이상치 탐지에 사용돼요. 예: 5점 척도면 최소=1, 최대=5로 설정하면 이 범위를 벗어난 값을 이상치로 판단
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">🔧 설정 방법</h4>
                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                  <ol className="list-decimal list-inside space-y-1">
                    <li>설정 컬럼에서 <Settings className="w-3 h-3 inline" /> 아이콘 클릭</li>
                    <li>라벨 설정: 각 숫자에 해당하는 의미 입력</li>
                    <li>유효 범위 설정: 최소값과 최대값 지정</li>
                    <li>저장하면 기술통계, 이상치 탐지에 반영됨</li>
                  </ol>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                <h4 className="font-medium text-amber-900 mb-2">💡 팁</h4>
                <p className="text-sm text-amber-800">
                  라벨을 설정하면 분석 결과와 보고서에서 숫자 대신 의미 있는 텍스트가 표시되어 해석이 더 쉬워져요!
                </p>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowSettingsPopup(false)} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 결측 설명 팝업 */}
      {showMissingPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-800">결측치(Missing Data)란?</h3>
              <button onClick={() => setShowMissingPopup(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">❓ 결측치(Missing Data)란?</h4>
                <p className="text-sm text-gray-600">
                  응답자가 특정 문항에 <strong>답하지 않아서 비어있는 데이터</strong>를 말해요.
                  설문조사에서는 "무응답", "결측값", "NA" 등으로 표현합니다.
                </p>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">🔍 결측치가 생기는 이유</h4>
                <div className="space-y-1 text-sm text-blue-800">
                  <div>• 응답자가 문항을 건너뜀</div>
                  <div>• 질문을 이해하지 못함</div>
                  <div>• 민감한 질문에 답변을 거부</div>
                  <div>• 기술적 오류로 데이터 손실</div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">⚠️ 결측치 수준별 해석</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-2 bg-green-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-green-100 text-green-700 text-xs font-medium">0%</span>
                    <span className="text-sm text-gray-700">완벽! 모든 응답이 있음</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-blue-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs font-medium">&lt;5%</span>
                    <span className="text-sm text-gray-700">양호. 대부분의 분석에 문제없음</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-amber-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-amber-100 text-amber-700 text-xs font-medium">5~20%</span>
                    <span className="text-sm text-gray-700">주의. 결측 패턴 확인 필요</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-red-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-red-100 text-red-700 text-xs font-medium">&gt;20%</span>
                    <span className="text-sm text-gray-700">심각. 결과 해석에 주의, 대체 방법 고려</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                <h4 className="font-medium text-amber-900 mb-2">💡 결측치 처리 방법</h4>
                <div className="text-sm text-amber-800 space-y-1">
                  <div><strong>목록별 삭제(Listwise)</strong>: 결측이 있는 행 전체 제외</div>
                  <div><strong>쌍별 삭제(Pairwise)</strong>: 각 분석에서 필요한 변수만 고려</div>
                  <div><strong>평균 대체</strong>: 해당 변수의 평균값으로 대체</div>
                  <div><strong>다중 대체(MI)</strong>: 통계적 방법으로 여러 값 추정 (권장)</div>
                </div>
              </div>

              <div className="p-4 bg-gray-100 rounded-lg text-xs text-gray-600">
                <strong>📚 참고문헌</strong><br />
                Little, R. J. A., & Rubin, D. B. (2019). <em>Statistical Analysis with Missing Data</em> (3rd ed.). Wiley.<br />
                Schafer, J. L., & Graham, J. W. (2002). Missing data: Our view of the state of the art. <em>Psychological Methods, 7</em>(2), 147-177.
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowMissingPopup(false)} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 이상치 설명 팝업 */}
      {showOutlierPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-800">이상치(Outlier)란?</h3>
              <button onClick={() => setShowOutlierPopup(false)} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">📊 이상치(Outlier)란?</h4>
                <p className="text-sm text-gray-600">
                  다른 데이터와 <strong>동떨어진 극단적인 값</strong>을 말해요.
                  평균이나 분석 결과에 큰 영향을 미칠 수 있어서 확인이 필요합니다.
                </p>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">🔍 이상치가 생기는 이유</h4>
                <div className="space-y-1 text-sm text-blue-800">
                  <div>• <strong>입력 오류</strong>: 잘못된 데이터 입력 (예: 나이에 999 입력)</div>
                  <div>• <strong>측정 오류</strong>: 측정 도구나 방법의 문제</div>
                  <div>• <strong>진짜 극단값</strong>: 실제로 극단적인 응답 (빌 게이츠의 재산)</div>
                  <div>• <strong>불성실 응답</strong>: 무작위로 응답한 경우</div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">📏 이상치 탐지 방법 (IQR 방법)</h4>
                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                  <p className="mb-2">
                    Tukey(1977)가 제안한 <strong>IQR(사분위수 범위) 방법</strong>을 사용해요:
                  </p>
                  <div className="space-y-1 font-mono text-xs bg-white p-2 rounded border">
                    <div>IQR = Q3(75%) - Q1(25%)</div>
                    <div>하한 = Q1 - 1.5 × IQR</div>
                    <div>상한 = Q3 + 1.5 × IQR</div>
                  </div>
                  <p className="mt-2">이 범위를 벗어난 값을 이상치로 판단합니다.</p>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                <h4 className="font-medium text-amber-900 mb-2">💡 이상치 처리 방법</h4>
                <div className="text-sm text-amber-800 space-y-1">
                  <div><strong>1. 확인</strong>: 먼저 이상치가 오류인지 진짜 값인지 확인</div>
                  <div><strong>2. 제거</strong>: 명백한 오류면 제거 또는 결측 처리</div>
                  <div><strong>3. 변환</strong>: 로그 변환 등으로 영향 줄이기</div>
                  <div><strong>4. Winsorizing</strong>: 극단값을 특정 백분위수 값으로 대체</div>
                  <div><strong>5. 그대로 유지</strong>: 진짜 극단값이면 분석에 포함</div>
                </div>
              </div>

              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <h4 className="font-medium text-red-900 mb-2">⚠️ 주의사항</h4>
                <p className="text-sm text-red-800">
                  이상치를 무조건 제거하면 안 돼요! 왜 이상치가 발생했는지 원인을 파악하고,
                  제거 여부와 이유를 논문에 보고해야 합니다.
                </p>
              </div>

              <div className="p-4 bg-gray-100 rounded-lg text-xs text-gray-600">
                <strong>📚 참고문헌</strong><br />
                Tukey, J. W. (1977). <em>Exploratory Data Analysis</em>. Addison-Wesley.<br />
                Aguinis, H., Gottfredson, R. K., & Joo, H. (2013). Best-practice recommendations for defining, identifying, and handling outliers. <em>Organizational Research Methods, 16</em>(2), 270-301.
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowOutlierPopup(false)} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* 정규분포 설명 팝업 */}
      {showNormalityPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            {/* 헤더 */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-gray-800">
                정규분포란?
              </h3>
              <button
                onClick={() => setShowNormalityPopup(false)}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* 내용 */}
            <div className="px-6 py-4 space-y-4">
              {/* 정규분포 설명 */}
              <div>
                <h4 className="font-medium text-gray-900 mb-2">📊 정규분포(Normal Distribution)란?</h4>
                <p className="text-sm text-gray-600">
                  데이터가 평균을 중심으로 좌우 대칭인 종 모양(bell curve)으로 분포하는 것을 말해요.
                  자연계와 사회 현상의 많은 데이터가 정규분포를 따르는 경향이 있어요.
                </p>
              </div>

              {/* 왜 중요한가 */}
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">🔍 왜 정규분포가 중요한가요?</h4>
                <p className="text-sm text-blue-800">
                  <strong>t-test, ANOVA, Pearson 상관분석, 회귀분석</strong> 등 많이 사용하는 통계 기법들은
                  데이터가 정규분포를 따른다고 가정해요. 이 가정이 심하게 위반되면 분석 결과를 신뢰하기 어려워요.
                </p>
              </div>

              {/* 판단 기준 */}
              <div>
                <h4 className="font-medium text-gray-900 mb-2">📏 정규성 판단 지표</h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex gap-2">
                    <span className="font-medium text-gray-700 w-20">왜도(Skewness)</span>
                    <span>분포가 좌우로 치우친 정도. 0이면 완벽한 대칭</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-medium text-gray-700 w-20">첨도(Kurtosis)</span>
                    <span>분포가 뾰족하거나 납작한 정도. 0이면 정규분포와 같음</span>
                  </div>
                </div>
              </div>

              {/* 상태별 설명 */}
              <div>
                <h4 className="font-medium text-gray-900 mb-2">🚦 정규성 상태별 의미</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-2 bg-green-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-green-100 text-green-700 text-xs font-medium">정규</span>
                    <span className="text-sm text-gray-700">정규분포에 가까움. 모수 검정(t-test, ANOVA) 사용 가능</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-blue-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs font-medium">약간↗</span>
                    <span className="text-sm text-gray-700">약간 치우침. 표본이 크면(n&gt;30) 모수 검정 가능</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-amber-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-amber-100 text-amber-700 text-xs font-medium">비정규</span>
                    <span className="text-sm text-gray-700">정규분포에서 벗어남. 비모수 검정 권장</span>
                  </div>
                  <div className="flex items-center gap-3 p-2 bg-red-50 rounded-lg">
                    <span className="px-2 py-1 rounded bg-red-100 text-red-700 text-xs font-medium">심한↗</span>
                    <span className="text-sm text-gray-700">심하게 치우침. 비모수 검정 또는 데이터 변환 필요</span>
                  </div>
                </div>
              </div>

              {/* 두 집단 비교시 검정 선택 가이드 */}
              <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                <h4 className="font-medium text-indigo-900 mb-2">🔀 두 집단 비교시 검정 선택</h4>
                <div className="text-sm text-indigo-800 space-y-2">
                  <p className="mb-2">정규성 검정 결과와 표본 크기에 따라 적절한 검정 방법이 달라요:</p>
                  <div className="bg-white p-3 rounded border border-indigo-200">
                    <div className="space-y-2">
                      <div className="flex items-start gap-2">
                        <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-xs font-medium shrink-0">비정규</span>
                        <span>→ <strong>Mann-Whitney U 검정</strong> (비모수 검정)</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="px-2 py-0.5 rounded bg-green-100 text-green-700 text-xs font-medium shrink-0">정규 + n≥30</span>
                        <span>→ <strong>z-test</strong> (중심극한정리 적용)</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs font-medium shrink-0">정규 + n&lt;30</span>
                        <span>→ <strong>t-test</strong> (소표본)</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-indigo-600 mt-2">
                    ※ 연구친구는 이 기준을 자동으로 적용하여 적절한 검정을 수행합니다.
                  </p>
                </div>
              </div>

              {/* 대안 검정 */}
              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                <h4 className="font-medium text-amber-900 mb-2">💡 정규분포가 아닐 때는?</h4>
                <p className="text-sm text-amber-800 mb-2">
                  비모수 검정(Non-parametric test)을 사용하면 정규성 가정 없이 분석할 수 있어요:
                </p>
                <ul className="text-sm text-amber-700 list-disc list-inside space-y-1">
                  <li>t-test 대신 → <strong>Mann-Whitney U 검정</strong></li>
                  <li>ANOVA 대신 → <strong>Kruskal-Wallis 검정</strong></li>
                  <li>Pearson 상관 대신 → <strong>Spearman 상관</strong></li>
                </ul>
              </div>

              <div className="p-4 bg-gray-100 rounded-lg text-xs text-gray-600">
                <strong>📚 참고문헌</strong><br />
                Tabachnick, B. G., & Fidell, L. S. (2019). <em>Using Multivariate Statistics</em> (7th ed.). Pearson.<br />
                Field, A. (2018). <em>Discovering Statistics Using IBM SPSS Statistics</em> (5th ed.). SAGE.<br />
                Mann, H. B., & Whitney, D. R. (1947). On a test of whether one of two random variables is stochastically larger than the other. <em>The Annals of Mathematical Statistics, 18</em>(1), 50-60.
              </div>
            </div>

            {/* 푸터 */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button
                onClick={() => setShowNormalityPopup(false)}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
