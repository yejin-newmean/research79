import { useCallback, useMemo, useEffect, useRef, useState } from 'react';
import { RefreshCw, AlertCircle, ChevronUp } from 'lucide-react';
import { useStore } from '../../store/useStore';
import {
  calculateDescriptiveStats,
  calculateFrequency,
  calculateCheckboxFrequency,
  calculateTextAnalysis,
  calculateCorrelationMatrix,
  independentTTest,
  oneWayAnova,
  linearRegression,
  chiSquareTest,
} from '../../utils/statistics';
import { DescriptiveResult } from './DescriptiveResult';
import { CorrelationResult } from './CorrelationResult';
import { TTestResult } from './TTestResult';
import { AnovaResult } from './AnovaResult';
import { RegressionResult } from './RegressionResult';
import { DemographicsResult } from './DemographicsResult';
import { ChiSquareResult } from './ChiSquareResult';
import { GroupComparisonOverview } from './GroupComparisonOverview';
import { MultiGroupComparisonOverview } from './MultiGroupComparisonOverview';
import { ChiSquareOverview } from './ChiSquareOverview';
import { DataOverviewResult } from './DataOverviewResult';
import type { DemographicsResult as DemographicsResultType, DataOverviewResult as DataOverviewResultType } from '../../types';

export function AnalysisPanel() {
  const sampledDataset = useStore((state) => state.sampledDataset);
  const currentAnalysis = useStore((state) => state.currentAnalysis);
  const selectedVariables = useStore((state) => state.selectedVariables);
  const isPreviewMode = useStore((state) => state.isPreviewMode);
  const analysisResult = useStore((state) => state.analysisResult);
  const setAnalysisResult = useStore((state) => state.setAnalysisResult);
  const demographicsSelectedVars = useStore((state) => state.demographicsSelectedVars);
  const demographicsSubgroupFilter = useStore((state) => state.demographicsSubgroupFilter);
  const likertSettings = useStore((state) => state.likertSettings);

  // 선택된 변수 객체들
  const selectedVars = useMemo(() => {
    if (!sampledDataset) return [];
    return sampledDataset.variables.filter((v) =>
      selectedVariables.includes(v.name)
    );
  }, [sampledDataset, selectedVariables]);

  // 분석 실행 가능 여부
  const canRunAnalysis = useMemo(() => {
    if (!currentAnalysis) return false;
    // dataOverview와 demographics는 변수 선택 없이도 실행 가능
    if (currentAnalysis === 'dataOverview') return true;
    if (currentAnalysis === 'demographics') return true;
    if (selectedVariables.length === 0) return false;

    // 등간/비율 척도인지 확인 (연속형 분석 가능 변수)
    const isIntervalOrRatio = (v: typeof selectedVars[0]) =>
      v.measurementLevel === 'interval' || v.measurementLevel === 'ratio';

    // 집단변수로 사용 가능한지 확인 (명목 척도 + 숫자 변환 없음)
    const isGroupVariable = (v: typeof selectedVars[0]) =>
      v.type === 'categorical' && !v.numericValues;

    switch (currentAnalysis) {
      case 'descriptive':
        return selectedVars.some((v) => v.type === 'continuous' || v.type === 'categorical' || v.type === 'text');
      case 'correlation':
        // 상관분석: 등간/비율 척도 2개 이상 (문자열 리커트 포함)
        return selectedVars.filter(isIntervalOrRatio).length >= 2;
      case 'ttest': {
        // t-test: 집단변수(명목) 1개 + 검정변수(등간/비율) 1개
        const groupVars = selectedVars.filter(isGroupVariable);
        const testVars = selectedVars.filter(isIntervalOrRatio);
        if (groupVars.length !== 1 || testVars.length !== 1) return false;
        // 범주형 변수가 2개 그룹인지 확인
        const uniqueGroups = new Set(
          groupVars[0].values.filter((v) => v !== null && v !== '')
        );
        return uniqueGroups.size === 2;
      }
      case 'anova': {
        // ANOVA: 집단변수(명목) 1개 + 검정변수(등간/비율) 1개
        const groupVars = selectedVars.filter(isGroupVariable);
        const testVars = selectedVars.filter(isIntervalOrRatio);
        if (groupVars.length !== 1 || testVars.length !== 1) return false;
        // 범주형 변수가 3개 이상 그룹인지 확인
        const uniqueGroups = new Set(
          groupVars[0].values.filter((v) => v !== null && v !== '')
        );
        return uniqueGroups.size >= 3;
      }
      case 'regression':
        // 회귀분석: 등간/비율 척도 2개 이상
        return selectedVars.filter(isIntervalOrRatio).length >= 2;
      case 'chisquare': {
        // 카이제곱: 범주형 변수(숫자 변환 없는 것) 2개
        const catVars = selectedVars.filter((v) => v.type === 'categorical' && !v.numericValues);
        return catVars.length === 2;
      }
      default:
        return false;
    }
  }, [currentAnalysis, selectedVariables, selectedVars]);

  // 응답자 특성 변수 판별을 위한 키워드
  const DEMOGRAPHIC_KEYWORDS = [
    // 기본 인구통계
    /연령/, /나이/, /age/i,
    /성별/, /gender/i, /sex/i,
    /학력/, /education/i,
    /직업/, /occupation/i, /job/i,
    /소득/, /income/i,
    /거주/, /지역/, /region/i, /location/i,
    /결혼/, /혼인/, /marital/i,
    // 흡연/음주/건강 관련
    /흡연/, /담배/, /smoking/i, /tobacco/i, /cigarette/i,
    /음주/, /alcohol/i, /drinking/i,
    /운동/, /exercise/i,
    // 빈도/기간 관련 (how many, how long, how often)
    /how many/i, /how long/i, /how often/i,
    /얼마나/, /몇/, /기간/,
  ];

  // 변수명에서 핵심 키워드 추출
  const getShortName = (name: string): string => {
    // "1. 성별은 무엇입니까" -> "성별"
    // "How long have you been smoking?" -> "Smoking Duration"
    // "What type of tobacco do you use?" -> "Tobacco Type"

    // 1. 번호 제거 ("1. ", "Q1. " 등)
    const cleaned = name.replace(/^[QqAa]?\d+[\.\):\s]+\s*/, '').trim();
    const lowerCleaned = cleaned.toLowerCase();

    // 2. 한글 키워드 추출 시도
    const koreanKeywords = [
      '성별', '연령', '연령대', '나이', '학력', '최종학력', '직업', '직종',
      '소득', '월소득', '연소득', '거주지', '지역', '결혼', '혼인', '혼인상태',
      '자녀', '종교', '국적', '경력', '근무기간', '흡연', '음주', '운동',
    ];

    for (const keyword of koreanKeywords) {
      if (cleaned.includes(keyword)) {
        return keyword;
      }
    }

    // 3. 한글 패턴: 첫 명사 추출 (조사 앞까지)
    const koreanMatch = cleaned.match(/(?:귀하의\s*)?([가-힣]+?)(?:은|는|이|가|을|를|의|에|로|으로|와|과|라고|라면|이라면)?(?:\s|$)/);
    if (koreanMatch && koreanMatch[1] && koreanMatch[1].length >= 2) {
      return koreanMatch[1];
    }

    // 4. 영어: 질문 패턴 기반 추출 (순서 중요 - 구체적인 것부터)

    // 4-1. "How long...smoking" 패턴 -> "Smoking Duration"
    if (/how long.*smoking/i.test(lowerCleaned)) {
      return 'Smoking Duration';
    }

    // 4-2. "What type/kind of X" 패턴 -> "X Type"
    const whatTypeMatch = lowerCleaned.match(/what (?:type|kind) of (\w+)/i);
    if (whatTypeMatch) {
      const noun = whatTypeMatch[1];
      return noun.charAt(0).toUpperCase() + noun.slice(1) + ' Type';
    }

    // 4-3. "How many days/times per week" 패턴 -> "Weekly Frequency"
    if (/how many (?:days|times).*(?:per |a )?week/i.test(lowerCleaned)) {
      return 'Weekly Frequency';
    }

    // 4-4. "How many cigarettes per day" 패턴 -> "Daily Cigarettes"
    if (/how many cigarettes.*(?:per |a )?day/i.test(lowerCleaned)) {
      return 'Daily Cigarettes';
    }

    // 4-5. "How many X per day/week" 패턴
    const howManyPerMatch = lowerCleaned.match(/how many (\w+).*per (day|week)/i);
    if (howManyPerMatch) {
      const noun = howManyPerMatch[1];
      const period = howManyPerMatch[2];
      const periodLabel = period === 'day' ? 'Daily' : 'Weekly';
      return periodLabel + ' ' + noun.charAt(0).toUpperCase() + noun.slice(1);
    }

    // 4-6. "How often" 패턴 -> "Frequency"
    if (/how often/i.test(lowerCleaned)) {
      // 동사 추출 시도
      const verbMatch = lowerCleaned.match(/how often.*?(?:do you |have you )(\w+)/i);
      if (verbMatch && !['do', 'you', 'use', 'choose'].includes(verbMatch[1])) {
        return verbMatch[1].charAt(0).toUpperCase() + verbMatch[1].slice(1) + ' Frequency';
      }
      return 'Frequency';
    }

    // 4-7. "How many X" 일반 패턴
    const howManyMatch = lowerCleaned.match(/how many (\w+)/i);
    if (howManyMatch) {
      const noun = howManyMatch[1];
      return noun.charAt(0).toUpperCase() + noun.slice(1);
    }

    // 4-8. "What is your X" / "tell me your X" 패턴
    const yourMatch = lowerCleaned.match(/(?:what is |what's |tell me |please tell me )?your (\w+)/i);
    if (yourMatch) {
      const noun = yourMatch[1];
      return noun.charAt(0).toUpperCase() + noun.slice(1);
    }

    // 5. 단순 영어 키워드 매칭 (위 패턴에서 못 찾은 경우)
    const englishKeywords = [
      'gender', 'sex', 'age', 'education', 'occupation', 'job', 'income',
      'region', 'location', 'marital', 'marriage', 'children', 'religion',
      'smoking', 'alcohol', 'exercise', 'tobacco', 'cigarette',
    ];

    for (const keyword of englishKeywords) {
      if (lowerCleaned.includes(keyword)) {
        return keyword.charAt(0).toUpperCase() + keyword.slice(1);
      }
    }

    // 6. 폴백: 물음표 전까지, 핵심 단어 추출
    const beforeQuestion = cleaned.split('?')[0].trim();
    // 마지막 명사 추출 시도 (영어)
    const words = beforeQuestion.split(/\s+/).filter(w => w.length > 2);
    if (words.length > 0) {
      // 마지막 의미있는 단어 선택 (전치사, 대명사 제외)
      const skipWords = ['the', 'a', 'an', 'your', 'you', 'do', 'does', 'is', 'are', 'have', 'has', 'been', 'to', 'of', 'in', 'on', 'at', 'for', 'with'];
      for (let i = words.length - 1; i >= 0; i--) {
        const word = words[i].toLowerCase().replace(/[^a-z]/g, '');
        if (!skipWords.includes(word) && word.length > 2) {
          return word.charAt(0).toUpperCase() + word.slice(1);
        }
      }
    }

    // 7. 최종 폴백
    if (beforeQuestion.length > 20) {
      return words.slice(0, 3).join(' ');
    }
    return beforeQuestion;
  };

  // 응답자 특성용 사용 가능한 변수 목록
  const availableDemographicsVars = useMemo(() => {
    if (!sampledDataset) return [];
    return sampledDataset.variables
      .filter((v) => {
        if (v.isMetadata || v.type === 'text') return false;
        return v.type === 'categorical' || v.questionType === 'multiple-choice' || v.questionType === 'dichotomous';
      })
      .map((v) => ({
        name: v.name,
        shortName: getShortName(v.name),
      }));
  }, [sampledDataset]);

  // 분석 실행
  const runAnalysis = useCallback(() => {
    if (!sampledDataset || !canRunAnalysis) return;

    try {
      switch (currentAnalysis) {
        case 'dataOverview': {
          const variables = sampledDataset.variables.filter(v => !v.isMetadata);
          const totalRows = sampledDataset.totalRows;
          const totalCells = totalRows * variables.length;

          // 변수 유형 분포
          const variableTypes = {
            continuous: variables.filter(v => v.type === 'continuous').length,
            categorical: variables.filter(v => v.type === 'categorical').length,
            text: variables.filter(v => v.type === 'text').length,
          };

          // 측정 수준 분포
          const measurementLevels = {
            nominal: variables.filter(v => v.measurementLevel === 'nominal').length,
            ordinal: variables.filter(v => v.measurementLevel === 'ordinal').length,
            interval: variables.filter(v => v.measurementLevel === 'interval').length,
            ratio: variables.filter(v => v.measurementLevel === 'ratio').length,
            text: variables.filter(v => v.measurementLevel === 'text').length,
          };

          // 결측치 분석
          let totalMissingCells = 0;
          const missingByVariable = variables.map(v => {
            totalMissingCells += v.missingCount;
            const missingPercent = (v.missingCount / totalRows) * 100;
            let severity: 'none' | 'low' | 'medium' | 'high' = 'none';
            if (missingPercent >= 20) severity = 'high';
            else if (missingPercent >= 5) severity = 'medium';
            else if (missingPercent > 0) severity = 'low';

            return {
              name: v.name,
              missingCount: v.missingCount,
              missingPercent,
              severity,
            };
          });

          // 이상치 분석
          // continuous 타입이거나, 문자열 리커트(numericValues 있고 등간/비율 척도)인 경우 이상치 분석 대상
          const outlierByVariable: DataOverviewResultType['outlierAnalysis']['byVariable'] = [];
          variables.forEach(v => {
            // 조건: continuous 타입이거나, numericValues가 있고 등간/비율 척도인 경우
            const isAnalyzable = v.type === 'continuous' ||
              (v.numericValues && (v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'));

            if (!isAnalyzable) return;

            const values = (v.numericValues ?? v.values)
              .filter((val): val is number => typeof val === 'number')
              .sort((a, b) => a - b);

            if (values.length < 4) return;

            let lowerBound: number;
            let upperBound: number;
            let outliers: number[];

            // 사용자 정의 척도 범위가 있는지 확인
            const userDefinedRange = likertSettings.variableScaleRanges[v.name];

            if (userDefinedRange) {
              // 사용자가 설정한 범위 사용
              lowerBound = userDefinedRange.min;
              upperBound = userDefinedRange.max;
              outliers = values.filter(val => val < lowerBound || val > upperBound);
            } else if (v.questionType === 'likert' || v.measurementLevel === 'ordinal' || v.measurementLevel === 'interval') {
              // 리커트 척도: 보수적 탐지 (데이터에서 추정)
              const uniqueValues = [...new Set(values)].sort((a, b) => a - b);

              // 대부분의 값이 포함된 범위를 찾음 (예: 1-5, 1-7)
              // 정수값만 있고 범위가 작으면 리커트로 간주
              const allIntegers = values.every(v => Number.isInteger(v));
              const range = Math.max(...values) - Math.min(...values);

              if (allIntegers && range <= 10) {
                // 보수적 탐지: 데이터에 있는 최소/최대값을 정상 범위로 간주
                // (6이 있으면 6점 척도일 수 있으므로 이상치로 처리하지 않음)
                lowerBound = Math.min(...uniqueValues);
                upperBound = Math.max(...uniqueValues);

                // 극단적인 경우만 이상치로 (음수, 100 이상 등)
                outliers = values.filter(val => val < 0 || val > 100);
              } else {
                // 리커트처럼 보이지만 범위가 넓으면 IQR 사용
                const q1Idx = Math.floor(values.length * 0.25);
                const q3Idx = Math.floor(values.length * 0.75);
                const q1 = values[q1Idx];
                const q3 = values[q3Idx];
                const iqr = q3 - q1;
                lowerBound = q1 - 1.5 * iqr;
                upperBound = q3 + 1.5 * iqr;
                outliers = values.filter(val => val < lowerBound || val > upperBound);
              }
            } else {
              // 일반 숫자 변수: IQR 방식
              const q1Idx = Math.floor(values.length * 0.25);
              const q3Idx = Math.floor(values.length * 0.75);
              const q1 = values[q1Idx];
              const q3 = values[q3Idx];
              const iqr = q3 - q1;
              lowerBound = q1 - 1.5 * iqr;
              upperBound = q3 + 1.5 * iqr;
              outliers = values.filter(val => val < lowerBound || val > upperBound);
            }

            if (outliers.length > 0) {
              outlierByVariable.push({
                name: v.name,
                outlierCount: outliers.length,
                outlierPercent: (outliers.length / values.length) * 100,
                outlierValues: outliers.slice(0, 10), // 최대 10개만
                lowerBound,
                upperBound,
              });
            }
          });

          // 정규성 분석
          // continuous 타입이거나, 문자열 리커트(numericValues 있고 등간/비율 척도)인 경우 정규성 분석 대상
          const normalityByVariable: DataOverviewResultType['normalityAnalysis']['byVariable'] = [];
          variables.forEach(v => {
            // 조건: continuous 타입이거나, numericValues가 있고 등간/비율 척도인 경우
            const isAnalyzable = v.type === 'continuous' ||
              (v.numericValues && (v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'));

            if (!isAnalyzable) return;

            const values = (v.numericValues ?? v.values)
              .filter((val): val is number => typeof val === 'number');

            if (values.length < 3) return;

            const n = values.length;
            const mean = values.reduce((a, b) => a + b, 0) / n;
            const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
            const sd = Math.sqrt(variance);

            if (sd === 0) return; // 분산이 0이면 계산 불가

            // 왜도(Skewness) 계산
            const skewness = values.reduce((sum, val) => sum + Math.pow((val - mean) / sd, 3), 0) / n;

            // 첨도(Kurtosis) 계산 - excess kurtosis (정규분포 = 0)
            const kurtosis = values.reduce((sum, val) => sum + Math.pow((val - mean) / sd, 4), 0) / n - 3;

            // 정규성 판단 기준
            // 엄격: |왜도| < 0.5, |첨도| < 0.5 -> normal
            // 완화: |왜도| < 1, |첨도| < 1 -> mild
            // 중간: |왜도| < 2, |첨도| < 2 -> moderate
            // 심각: 그 외 -> severe
            const absSkew = Math.abs(skewness);
            const absKurt = Math.abs(kurtosis);

            let normalityStatus: 'normal' | 'mild' | 'moderate' | 'severe';
            let isNormal: boolean;
            let recommendation: string;

            if (absSkew < 0.5 && absKurt < 1) {
              normalityStatus = 'normal';
              isNormal = true;
              recommendation = '정규분포에 가깝습니다. 모수 검정(t-test, ANOVA, Pearson 상관) 사용 가능합니다.';
            } else if (absSkew < 1 && absKurt < 2) {
              normalityStatus = 'mild';
              isNormal = true;
              recommendation = '약간 치우쳐 있지만, 표본이 크면(n>30) 모수 검정을 사용할 수 있습니다.';
            } else if (absSkew < 2 && absKurt < 4) {
              normalityStatus = 'moderate';
              isNormal = false;
              recommendation = '정규분포에서 벗어나 있습니다. 비모수 검정(Mann-Whitney, Kruskal-Wallis) 권장됩니다.';
            } else {
              normalityStatus = 'severe';
              isNormal = false;
              recommendation = '심하게 치우친 분포입니다. 비모수 검정을 사용하거나 데이터 변환을 고려하세요.';
            }

            normalityByVariable.push({
              name: v.name,
              n,
              skewness: Math.round(skewness * 100) / 100,
              kurtosis: Math.round(kurtosis * 100) / 100,
              isNormal,
              normalityStatus,
              recommendation,
            });
          });

          // 분석 가능성 체크
          const intervalRatioVars = variables.filter(
            v => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
          );
          const categoricalVars = variables.filter(
            v => v.type === 'categorical' && !v.numericValues
          );
          const twoGroupVars = categoricalVars.filter(v => {
            const unique = new Set(v.values.filter(val => val !== null && val !== ''));
            return unique.size === 2;
          });
          const multiGroupVars = categoricalVars.filter(v => {
            const unique = new Set(v.values.filter(val => val !== null && val !== ''));
            return unique.size >= 3;
          });

          const recommendations: string[] = [];
          if (intervalRatioVars.length >= 2) {
            recommendations.push(`수치형 변수가 ${intervalRatioVars.length}개 있어요. 상관분석이나 회귀분석을 해볼 수 있어요.`);
          }
          if (twoGroupVars.length > 0 && intervalRatioVars.length > 0) {
            recommendations.push(`2개 그룹으로 나뉜 변수(${twoGroupVars[0].name} 등)가 있어요. 집단 비교(t-test)를 해보세요.`);
          }
          if (multiGroupVars.length > 0 && intervalRatioVars.length > 0) {
            recommendations.push(`3개 이상 그룹 변수(${multiGroupVars[0].name} 등)가 있어요. 다중 집단 비교(ANOVA)를 해보세요.`);
          }
          if (categoricalVars.length >= 2) {
            recommendations.push(`범주형 변수가 ${categoricalVars.length}개 있어요. 범주 관련성(카이제곱) 분석을 해볼 수 있어요.`);
          }
          if (recommendations.length === 0) {
            recommendations.push('기술통계로 데이터의 분포를 먼저 확인해보세요.');
          }

          const dataOverviewData: DataOverviewResultType = {
            totalRows,
            totalColumns: variables.length,
            variableTypes,
            measurementLevels,
            missingAnalysis: {
              variablesWithMissing: missingByVariable.filter(v => v.missingCount > 0).length,
              totalMissingCells,
              missingPercentage: totalCells > 0 ? (totalMissingCells / totalCells) * 100 : 0,
              byVariable: missingByVariable,
            },
            outlierAnalysis: {
              variablesWithOutliers: outlierByVariable.length,
              byVariable: outlierByVariable,
            },
            normalityAnalysis: {
              variablesWithNonNormal: normalityByVariable.filter(v => !v.isNormal).length,
              byVariable: normalityByVariable,
            },
            analysisReadiness: {
              canDoDescriptive: variables.length > 0,
              canDoCorrelation: intervalRatioVars.length >= 2,
              canDoTTest: twoGroupVars.length > 0 && intervalRatioVars.length > 0,
              canDoAnova: multiGroupVars.length > 0 && intervalRatioVars.length > 0,
              canDoChiSquare: categoricalVars.length >= 2,
              canDoRegression: intervalRatioVars.length >= 2,
              recommendations,
            },
          };

          setAnalysisResult({
            type: 'dataOverview',
            data: dataOverviewData,
          });
          break;
        }

        case 'demographics': {
          // 사용 가능한 범주형 변수 목록 (자동 감지 + 모든 범주형)
          const allCategoricalVars = sampledDataset.variables.filter((v) => {
            if (v.isMetadata || v.type === 'text') return false;
            return v.type === 'categorical' || v.questionType === 'multiple-choice' || v.questionType === 'dichotomous';
          });

          // 하위집단 필터링: 필터 조건에 맞는 행 인덱스 계산
          let filteredRowIndices: number[] | null = null;
          if (demographicsSubgroupFilter) {
            const filterVar = sampledDataset.variables.find(
              (v) => v.name === demographicsSubgroupFilter.variableName
            );
            if (filterVar) {
              filteredRowIndices = [];
              filterVar.values.forEach((val, idx) => {
                if (String(val) === demographicsSubgroupFilter.value) {
                  filteredRowIndices!.push(idx);
                }
              });
            }
          }

          // 필터링된 응답자 수
          const filteredTotalRows = filteredRowIndices
            ? filteredRowIndices.length
            : sampledDataset.totalRows;

          // 키워드 매칭 변수 (자동 감지)
          const autoDetectedVars = allCategoricalVars.filter((v) =>
            DEMOGRAPHIC_KEYWORDS.some((kw) => kw.test(v.name))
          );

          // 사용자 선택이 있으면 그것을 사용, 없으면 자동 감지 또는 첫 5개
          let varsToUse;
          if (demographicsSelectedVars !== null) {
            // 사용자가 직접 선택한 변수들
            varsToUse = allCategoricalVars.filter((v) =>
              demographicsSelectedVars.includes(v.name)
            );
          } else if (autoDetectedVars.length > 0) {
            // 자동 감지된 변수들
            varsToUse = autoDetectedVars;
          } else {
            // 폴백: 첫 5개 범주형 변수
            varsToUse = allCategoricalVars.slice(0, 5);
          }

          const demographicsData: DemographicsResultType = {
            totalRespondents: filteredTotalRows,
            variables: varsToUse.map((v) => {
              const counts = new Map<string, number>();
              let total = 0;

              // 필터가 있으면 필터링된 행만 사용
              if (filteredRowIndices) {
                filteredRowIndices.forEach((idx) => {
                  const val = v.values[idx];
                  if (val !== null && val !== undefined && val !== '') {
                    const key = String(val);
                    counts.set(key, (counts.get(key) || 0) + 1);
                    total++;
                  }
                });
              } else {
                v.values.forEach((val) => {
                  if (val !== null && val !== undefined && val !== '') {
                    const key = String(val);
                    counts.set(key, (counts.get(key) || 0) + 1);
                    total++;
                  }
                });
              }

              const categories = Array.from(counts.entries())
                .map(([value, count]) => ({
                  value,
                  count,
                  percentage: total > 0 ? (count / total) * 100 : 0,
                }))
                .sort((a, b) => b.count - a.count);

              return {
                name: v.name,
                shortName: getShortName(v.name),
                categories,
              };
            }),
            // 필터 정보 추가
            subgroupFilter: demographicsSubgroupFilter || undefined,
          };

          setAnalysisResult({
            type: 'demographics',
            data: demographicsData,
          });
          break;
        }

        case 'descriptive': {
          const contVars = selectedVars.filter((v) => v.type === 'continuous');
          // 범주형 변수 중 체크박스와 일반 범주형 분리
          const checkboxVars = selectedVars.filter((v) => v.questionType === 'checkbox');
          const catVars = selectedVars.filter((v) => v.type === 'categorical' && v.questionType !== 'checkbox');
          // 주관식(텍스트) 변수
          const textVars = selectedVars.filter((v) => v.type === 'text');

          const stats = contVars.map((v) => calculateDescriptiveStats(v));
          const frequencies = catVars.map((v) => calculateFrequency(v));
          const checkboxFreqs = checkboxVars.map((v) => calculateCheckboxFrequency(v));
          const textAnalyses = textVars.map((v) => calculateTextAnalysis(v));

          // 모든 기술통계 결과를 통합하여 저장
          setAnalysisResult({
            type: 'descriptive-combined',
            data: {
              stats,
              frequencies,
              checkboxFrequencies: checkboxFreqs,
              textAnalyses,
            },
          });
          break;
        }

        case 'correlation': {
          // 등간/비율 척도 변수 (연속형 또는 문자열 리커트)
          const analysisVars = selectedVars.filter(
            (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
          );
          const matrix = calculateCorrelationMatrix(analysisVars);
          setAnalysisResult({
            type: 'correlation',
            data: matrix,
          });
          break;
        }

        case 'ttest': {
          // 집단변수: 명목 척도이고 숫자 변환 없는 것
          const catVar = selectedVars.find((v) => v.type === 'categorical' && !v.numericValues)!;
          // 검정변수: 등간/비율 척도 (연속형 또는 문자열 리커트)
          const testVar = selectedVars.find(
            (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
          )!;

          // 그룹별 값 분리 (numericValues 우선 사용)
          const groups = new Map<string, number[]>();
          const testValues = testVar.numericValues ?? testVar.values;
          const minLen = Math.min(catVar.values.length, testValues.length);

          for (let i = 0; i < minLen; i++) {
            const groupKey = String(catVar.values[i]);
            const value = testValues[i];
            if (groupKey && typeof value === 'number') {
              if (!groups.has(groupKey)) groups.set(groupKey, []);
              groups.get(groupKey)!.push(value);
            }
          }

          const groupNames = Array.from(groups.keys());
          const result = independentTTest(
            groups.get(groupNames[0])!,
            groups.get(groupNames[1])!,
            groupNames[0],
            groupNames[1],
            testVar.name,
            catVar.name
          );

          setAnalysisResult({
            type: 'ttest',
            data: result,
          });
          break;
        }

        case 'anova': {
          // 집단변수: 명목 척도이고 숫자 변환 없는 것
          const catVar = selectedVars.find((v) => v.type === 'categorical' && !v.numericValues)!;
          // 검정변수: 등간/비율 척도 (연속형 또는 문자열 리커트)
          const testVar = selectedVars.find(
            (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
          )!;

          // 그룹별 값 분리 (numericValues 우선 사용)
          const groups = new Map<string, number[]>();
          const testValues = testVar.numericValues ?? testVar.values;
          const minLen = Math.min(catVar.values.length, testValues.length);

          for (let i = 0; i < minLen; i++) {
            const groupKey = String(catVar.values[i]);
            const value = testValues[i];
            if (groupKey && typeof value === 'number') {
              if (!groups.has(groupKey)) groups.set(groupKey, []);
              groups.get(groupKey)!.push(value);
            }
          }

          const groupData = Array.from(groups.entries()).map(([name, values]) => ({
            name,
            values,
          }));

          const result = oneWayAnova(groupData, catVar.name, testVar.name);

          setAnalysisResult({
            type: 'anova',
            data: result,
          });
          break;
        }

        case 'regression': {
          // 등간/비율 척도 변수 (연속형 또는 문자열 리커트)
          const analysisVars = selectedVars.filter(
            (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
          );
          // 첫 번째 변수를 종속변수로, 나머지를 독립변수로
          const dependent = analysisVars[0];
          const independents = analysisVars.slice(1);

          const result = linearRegression(dependent, independents);

          setAnalysisResult({
            type: 'regression',
            data: result,
          });
          break;
        }

        case 'chisquare': {
          // 카이제곱: 범주형 변수(숫자 변환 없는 것) 2개
          const catVars = selectedVars.filter((v) => v.type === 'categorical' && !v.numericValues);
          if (catVars.length !== 2) break;

          const result = chiSquareTest(catVars[0], catVars[1]);

          setAnalysisResult({
            type: 'chisquare',
            data: result,
          });
          break;
        }
      }
    } catch (error) {
      console.error('분석 오류:', error);
    }
  }, [sampledDataset, currentAnalysis, selectedVars, canRunAnalysis, setAnalysisResult, demographicsSubgroupFilter, demographicsSelectedVars]);

  // 결과 컨테이너 ref (스크롤용)
  const resultsContainerRef = useRef<HTMLDivElement>(null);
  const prevSelectedCountRef = useRef(selectedVariables.length);
  const [lastAddedVariable, setLastAddedVariable] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // 스크롤 위치 감지
  useEffect(() => {
    const container = resultsContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      setShowScrollTop(container.scrollTop > 200);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // 상단으로 스크롤
  const scrollToTop = () => {
    resultsContainerRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  // 변수 변경 시 자동 분석 실행
  const isFirstRun = useRef(true);
  const prevSelectedVarsRef = useRef<string[]>([]);

  useEffect(() => {
    const prevVars = prevSelectedVarsRef.current;
    const currentVars = selectedVariables;

    if (isFirstRun.current) {
      isFirstRun.current = false;
      // 첫 마운트 시에도 canRunAnalysis가 true면 실행
      if (canRunAnalysis) {
        runAnalysis();
      }
      prevSelectedCountRef.current = currentVars.length;
      prevSelectedVarsRef.current = [...currentVars];
      return;
    }

    // 변수가 추가되었는지 확인
    const wasAdded = currentVars.length > prevVars.length;

    if (wasAdded) {
      // 새로 추가된 변수 찾기
      const newVar = currentVars.find(v => !prevVars.includes(v));
      if (newVar) {
        setLastAddedVariable(newVar);
      }
    }

    prevSelectedCountRef.current = currentVars.length;
    prevSelectedVarsRef.current = [...currentVars];

    // dataOverview와 demographics가 아닌 경우 변수 변경에 따른 처리
    if (currentAnalysis !== 'demographics' && currentAnalysis !== 'dataOverview') {
      if (currentVars.length === 0) {
        // 선택된 변수가 없으면 결과 초기화
        setAnalysisResult(null);
      } else if (canRunAnalysis) {
        // 변수가 추가되거나 제거되면 다시 분석 실행
        runAnalysis();
      }
    } else if (canRunAnalysis) {
      // dataOverview나 demographics인 경우에도 분석 가능하면 실행
      runAnalysis();
    }
  }, [selectedVariables, currentAnalysis, canRunAnalysis, runAnalysis, setAnalysisResult]);

  // demographics 필터/선택 변경 시 재분석
  useEffect(() => {
    if (currentAnalysis === 'demographics' && canRunAnalysis) {
      runAnalysis();
    }
  }, [demographicsSubgroupFilter, demographicsSelectedVars, currentAnalysis, canRunAnalysis, runAnalysis]);

  // 새 결과가 추가되면 상단으로 스크롤 (최근 추가된 변수가 상단에 표시되므로)
  useEffect(() => {
    if (lastAddedVariable && resultsContainerRef.current) {
      // 약간의 딜레이 후 스크롤 (DOM 렌더링 대기)
      setTimeout(() => {
        resultsContainerRef.current?.scrollTo({
          top: 0,
          behavior: 'smooth',
        });
        setLastAddedVariable(null);
      }, 100);
    }
  }, [lastAddedVariable, analysisResult]);

  // 분석 유형 가이드 메시지
  const getAnalysisGuide = () => {
    if (!currentAnalysis) {
      return '왼쪽에서 분석 유형을 선택해주세요.';
    }

    if (analysisResult) {
      return '다른 변수를 선택하면 자동으로 다시 분석됩니다.';
    }

    switch (currentAnalysis) {
      case 'dataOverview':
        return '데이터 품질과 분석 가능성을 확인하세요.';
      case 'demographics':
        return '인구통계학적 변수가 자동으로 감지됩니다.';
      case 'descriptive':
        return '연속형 변수를 선택해주세요.';
      case 'correlation':
        return '연속형 변수 2개 이상을 선택해주세요.';
      case 'ttest':
        return analysisResult
          ? '다른 변수를 선택하면 자동으로 다시 분석됩니다.'
          : '모든 가능한 조합을 자동으로 분석했어요. 상세 분석을 보려면 카드를 클릭하세요.';
      case 'anova':
        return analysisResult
          ? '다른 변수를 선택하면 자동으로 다시 분석됩니다.'
          : '모든 가능한 조합을 자동으로 분석했어요. 상세 분석을 보려면 카드를 클릭하세요.';
      case 'regression':
        return '연속형 변수 2개 이상을 선택해주세요. (첫 번째가 종속변수)';
      case 'chisquare':
        return analysisResult
          ? '다른 변수를 선택하면 자동으로 다시 분석됩니다.'
          : '모든 가능한 조합을 자동으로 분석했어요. 상세 분석을 보려면 카드를 클릭하세요.';
      default:
        return '';
    }
  };

  if (!sampledDataset) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">데이터를 먼저 업로드해주세요.</p>
      </div>
    );
  }

  return (
    <div ref={resultsContainerRef} className="flex-1 overflow-y-auto bg-gray-50 p-6 relative">
      {/* 상단으로 스크롤 플로팅 버튼 */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-50 w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110"
          title="맨 위로 스크롤"
        >
          <ChevronUp className="w-6 h-6" />
        </button>
      )}

      {/* 가이드 & 실행 버튼 - 데이터 탐색/응답자 특성에서는 숨김 */}
      {currentAnalysis !== 'dataOverview' && currentAnalysis !== 'demographics' && (
        <div className="mb-6 flex items-center justify-between">
          <p className="text-gray-600">{getAnalysisGuide()}</p>
          {analysisResult && (
            <button
              onClick={runAnalysis}
              disabled={!canRunAnalysis}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg font-medium
                transition-colors
                ${canRunAnalysis
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }
              `}
            >
              <RefreshCw className="w-4 h-4" />
              다시 분석
            </button>
          )}
        </div>
      )}

      {/* 분석 결과 */}
      {analysisResult ? (
        <div>
          {/* 데이터 탐색 */}
          {analysisResult.type === 'dataOverview' && (
            <DataOverviewResult
              result={analysisResult.data}
            />
          )}

          {/* 인구통계학적 특성 (논문용) */}
          {analysisResult.type === 'demographics' && (
            <DemographicsResult
              result={analysisResult.data}
              isPreviewMode={isPreviewMode}
              availableVariables={availableDemographicsVars}
              onRefresh={runAnalysis}
            />
          )}

          {/* 통합 기술통계 결과 (선택 순서대로 표시) */}
          {analysisResult.type === 'descriptive-combined' && (
            <DescriptiveResult
              stats={analysisResult.data.stats}
              frequencies={analysisResult.data.frequencies}
              checkboxFrequencies={analysisResult.data.checkboxFrequencies}
              textAnalyses={analysisResult.data.textAnalyses}
              selectedVariables={selectedVariables}
              isPreviewMode={isPreviewMode}
            />
          )}

          {/* 하위 호환성을 위한 개별 타입 지원 */}
          {analysisResult.type === 'descriptive' && (
            <DescriptiveResult
              stats={analysisResult.data}
              frequencies={[]}
              checkboxFrequencies={[]}
              textAnalyses={[]}
              selectedVariables={selectedVariables}
              isPreviewMode={isPreviewMode}
            />
          )}

          {analysisResult.type === 'frequency' && (
            <DescriptiveResult
              stats={[]}
              frequencies={analysisResult.data}
              checkboxFrequencies={[]}
              textAnalyses={[]}
              selectedVariables={selectedVariables}
              isPreviewMode={isPreviewMode}
            />
          )}

          {analysisResult.type === 'checkbox' && (
            <DescriptiveResult
              stats={[]}
              frequencies={[]}
              checkboxFrequencies={analysisResult.data}
              textAnalyses={[]}
              selectedVariables={selectedVariables}
              isPreviewMode={isPreviewMode}
            />
          )}

          {analysisResult.type === 'correlation' && (
            <CorrelationResult
              matrix={analysisResult.data}
              variables={selectedVars.filter(
                (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
              )}
              isPreviewMode={isPreviewMode}
            />
          )}

          {analysisResult.type === 'ttest' && (() => {
            // 집단변수: 명목 척도이고 숫자 변환 없는 것
            const catVar = selectedVars.find((v) => v.type === 'categorical' && !v.numericValues);
            // 검정변수: 등간/비율 척도 (연속형 또는 문자열 리커트)
            const testVar = selectedVars.find(
              (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
            );
            if (!catVar || !testVar) return null;

            const groups = new Map<string, number[]>();
            const testValues = testVar.numericValues ?? testVar.values;
            const minLen = Math.min(catVar.values.length, testValues.length);
            for (let i = 0; i < minLen; i++) {
              const groupKey = String(catVar.values[i]);
              const value = testValues[i];
              if (groupKey && typeof value === 'number') {
                if (!groups.has(groupKey)) groups.set(groupKey, []);
                groups.get(groupKey)!.push(value);
              }
            }
            const groupNames = Array.from(groups.keys());

            return (
              <TTestResult
                result={analysisResult.data}
                group1Values={groups.get(groupNames[0]) || []}
                group2Values={groups.get(groupNames[1]) || []}
                isPreviewMode={isPreviewMode}
              />
            );
          })()}

          {analysisResult.type === 'anova' && (() => {
            // 집단변수: 명목 척도이고 숫자 변환 없는 것
            const catVar = selectedVars.find((v) => v.type === 'categorical' && !v.numericValues);
            // 검정변수: 등간/비율 척도 (연속형 또는 문자열 리커트)
            const testVar = selectedVars.find(
              (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
            );
            if (!catVar || !testVar) return null;

            const groups = new Map<string, number[]>();
            const testValues = testVar.numericValues ?? testVar.values;
            const minLen = Math.min(catVar.values.length, testValues.length);
            for (let i = 0; i < minLen; i++) {
              const groupKey = String(catVar.values[i]);
              const value = testValues[i];
              if (groupKey && typeof value === 'number') {
                if (!groups.has(groupKey)) groups.set(groupKey, []);
                groups.get(groupKey)!.push(value);
              }
            }

            const groupValues = Array.from(groups.entries()).map(([name, values]) => ({
              name,
              values,
            }));

            return (
              <AnovaResult
                result={analysisResult.data}
                groupValues={groupValues}
                isPreviewMode={isPreviewMode}
              />
            );
          })()}

          {analysisResult.type === 'regression' && (() => {
            // 등간/비율 척도 변수 (연속형 또는 문자열 리커트)
            const analysisVars = selectedVars.filter(
              (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
            );
            if (analysisVars.length < 2) return null;

            // 단순 회귀일 때 산점도 데이터 (numericValues 우선 사용)
            let scatterData: { x: number; y: number }[] | undefined;
            if (analysisVars.length === 2) {
              scatterData = [];
              const yValues = analysisVars[0].numericValues ?? analysisVars[0].values;
              const xValues = analysisVars[1].numericValues ?? analysisVars[1].values;
              const minLen = Math.min(yValues.length, xValues.length);
              for (let i = 0; i < minLen; i++) {
                const y = yValues[i];
                const x = xValues[i];
                if (typeof x === 'number' && typeof y === 'number') {
                  scatterData.push({ x, y });
                }
              }
            }

            return (
              <RegressionResult
                result={analysisResult.data}
                scatterData={scatterData}
                isPreviewMode={isPreviewMode}
              />
            );
          })()}

          {analysisResult.type === 'chisquare' && (
            <ChiSquareResult
              result={analysisResult.data}
              isPreviewMode={isPreviewMode}
            />
          )}
        </div>
      ) : (
        // 결과가 없을 때 - t-test/ANOVA/카이제곱은 자동 탐색 결과 표시
        currentAnalysis === 'ttest' ? (
          <GroupComparisonOverview />
        ) : currentAnalysis === 'anova' ? (
          <MultiGroupComparisonOverview />
        ) : currentAnalysis === 'chisquare' ? (
          <ChiSquareOverview />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <AlertCircle className="w-12 h-12 mb-4" />
            <p>분석 결과가 여기에 표시됩니다.</p>
            <p className="text-sm mt-1">변수를 선택하고 분석을 실행해주세요.</p>
          </div>
        )
      )}
    </div>
  );
}
