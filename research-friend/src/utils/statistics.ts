import jStat from 'jstat';

// jStat 확장 타입 (분포 함수 접근용)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const jStatExt = jStat as any;
import type {
  DescriptiveStats,
  CategoryFrequency,
  CheckboxFrequency,
  TextAnalysis,
  CorrelationMatrix,
  RegressionResult,
  TTestResult,
  TwoGroupTestMethod,
  AnovaResult,
  ChiSquareResult,
  Variable,
} from '../types';

// 숫자 배열에서 null/undefined 제거
function cleanNumbers(arr: (number | string | null)[]): number[] {
  return arr
    .filter((v): v is number => typeof v === 'number' && !isNaN(v));
}

// 역코딩 값 계산 (reversed = min + max - original)
export function getReverseCodedValues(
  values: (number | null)[],
  scaleMin?: number,
  scaleMax?: number
): (number | null)[] {
  // 유효한 숫자 값만 필터링
  const numericValues = values.filter((v): v is number => typeof v === 'number' && !isNaN(v));

  if (numericValues.length === 0) return values;

  // min/max가 제공되지 않으면 데이터에서 계산
  const min = scaleMin ?? Math.min(...numericValues);
  const max = scaleMax ?? Math.max(...numericValues);

  return values.map(v => {
    if (v === null || typeof v !== 'number' || isNaN(v)) return null;
    return min + max - v;
  });
}

// 변수에서 분석용 숫자 값 가져오기 (역코딩 적용)
export function getAnalysisValues(
  variable: Variable,
  scaleRange?: { min: number; max: number } | null
): (number | null)[] {
  // numericValues가 있으면 사용, 없으면 values에서 숫자만 추출
  const baseValues = variable.numericValues ??
    variable.values.map(v => typeof v === 'number' ? v : null);

  // 역코딩 문항이면 값 변환
  if (variable.isReverseCoded) {
    return getReverseCodedValues(
      baseValues as (number | null)[],
      scaleRange?.min,
      scaleRange?.max
    );
  }

  return baseValues as (number | null)[];
}

// 표준정규분포 CDF (오차함수 기반 근사)
function normalCDF(x: number): number {
  // 오차함수를 사용한 표준정규분포 CDF 근사
  const a1 =  0.254829592;
  const a2 = -0.284496736;
  const a3 =  1.421413741;
  const a4 = -1.453152027;
  const a5 =  1.061405429;
  const p  =  0.3275911;

  const sign = x < 0 ? -1 : 1;
  const absX = Math.abs(x) / Math.sqrt(2);

  const t = 1.0 / (1.0 + p * absX);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);

  return 0.5 * (1.0 + sign * y);
}

// 평균
export function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

// 중앙값
export function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

// 최빈값
export function mode(arr: number[]): number | null {
  if (arr.length === 0) return null;
  const counts = new Map<number, number>();
  arr.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  let maxCount = 0;
  let modeValue: number | null = null;
  counts.forEach((count, value) => {
    if (count > maxCount) {
      maxCount = count;
      modeValue = value;
    }
  });
  return maxCount > 1 ? modeValue : null;
}

// 표준편차 (표본)
export function standardDeviation(arr: number[]): number {
  if (arr.length <= 1) return 0;
  const m = mean(arr);
  const squaredDiffs = arr.map((v) => Math.pow(v - m, 2));
  return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / (arr.length - 1));
}

// 분산
export function variance(arr: number[]): number {
  const sd = standardDeviation(arr);
  return sd * sd;
}

// 왜도
export function skewness(arr: number[]): number {
  if (arr.length < 3) return 0;
  const n = arr.length;
  const m = mean(arr);
  const sd = standardDeviation(arr);
  if (sd === 0) return 0;
  const sum = arr.reduce((acc, v) => acc + Math.pow((v - m) / sd, 3), 0);
  return (n / ((n - 1) * (n - 2))) * sum;
}

// 첨도
export function kurtosis(arr: number[]): number {
  if (arr.length < 4) return 0;
  const n = arr.length;
  const m = mean(arr);
  const sd = standardDeviation(arr);
  if (sd === 0) return 0;
  const sum = arr.reduce((acc, v) => acc + Math.pow((v - m) / sd, 4), 0);
  const excess =
    ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * sum -
    (3 * Math.pow(n - 1, 2)) / ((n - 2) * (n - 3));
  return excess;
}

// 95% 신뢰구간
export function confidenceInterval95(arr: number[]): [number, number] {
  const n = arr.length;
  if (n === 0) return [0, 0];
  const m = mean(arr);
  const sd = standardDeviation(arr);
  const se = sd / Math.sqrt(n);
  const tValue = jStat.studentt.inv(0.975, n - 1);
  return [m - tValue * se, m + tValue * se];
}

// 기술통계 계산
export function calculateDescriptiveStats(
  variable: Variable
): DescriptiveStats {
  // 문자열 리커트는 numericValues 사용, 그 외는 기존 values 사용
  const rawValues = variable.numericValues ?? variable.values;
  const values = cleanNumbers(rawValues);
  const [ci95Lower, ci95Upper] = confidenceInterval95(values);

  return {
    variable: variable.name,
    n: values.length,
    mean: mean(values),
    median: median(values),
    mode: mode(values),
    sd: standardDeviation(values),
    variance: variance(values),
    min: Math.min(...values),
    max: Math.max(...values),
    skewness: skewness(values),
    kurtosis: kurtosis(values),
    ci95Lower,
    ci95Upper,
    // 히스토그램용 추가 정보
    values,
    questionType: variable.questionType,
    measurementLevel: variable.measurementLevel,
  };
}

// 범주형 변수 빈도 계산
export function calculateFrequency(variable: Variable): CategoryFrequency {
  const counts = new Map<string, number>();
  let total = 0;

  variable.values.forEach((v) => {
    if (v !== null && v !== undefined && v !== '') {
      const key = String(v);
      counts.set(key, (counts.get(key) || 0) + 1);
      total++;
    }
  });

  const categories = Array.from(counts.entries())
    .map(([value, count]) => ({
      value,
      count,
      percentage: (count / total) * 100,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    variable: variable.name,
    categories,
  };
}

// 괄호 안의 쉼표는 무시하고 복수선택 응답을 분리하는 함수
function splitCheckboxChoices(value: string): string[] {
  // 괄호 안의 내용을 임시로 치환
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

// 복수선택(체크박스) 변수 빈도 계산
export function calculateCheckboxFrequency(variable: Variable): CheckboxFrequency {
  const choiceCounts = new Map<string, number>();
  let totalRespondents = 0;

  variable.values.forEach((v) => {
    if (v !== null && v !== undefined && v !== '') {
      totalRespondents++;

      const valueStr = String(v);
      // 괄호 안의 쉼표는 무시하고 분리
      const choices = splitCheckboxChoices(valueStr);

      // 각 선택지 카운트 (중복 선택 방지 - 같은 응답에서 같은 선택지 여러 번 세지 않음)
      const uniqueChoices = new Set(choices);
      uniqueChoices.forEach((choice) => {
        choiceCounts.set(choice, (choiceCounts.get(choice) || 0) + 1);
      });
    }
  });

  // 응답자 대비 비율 계산 후 내림차순 정렬
  const choices = Array.from(choiceCounts.entries())
    .map(([value, count]) => ({
      value,
      count,
      percentage: totalRespondents > 0 ? (count / totalRespondents) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    variable: variable.name,
    totalRespondents,
    choices,
  };
}

// 주관식(텍스트) 응답 분석
export function calculateTextAnalysis(variable: Variable): TextAnalysis {
  const allResponses = variable.values;
  const validResponses: string[] = [];

  // 유효 응답 필터링
  allResponses.forEach((v) => {
    if (v !== null && v !== undefined && String(v).trim() !== '') {
      validResponses.push(String(v).trim());
    }
  });

  // 평균 응답 길이 계산
  const avgLength = validResponses.length > 0
    ? validResponses.reduce((sum, r) => sum + r.length, 0) / validResponses.length
    : 0;

  // 단어 빈도 분석 (한국어/영어 지원)
  const wordCounts = new Map<string, number>();
  const stopWords = new Set([
    // 한국어 불용어
    '이', '가', '은', '는', '을', '를', '의', '에', '에서', '로', '으로',
    '와', '과', '도', '만', '부터', '까지', '에게', '한테', '께', '라고',
    '고', '하고', '이고', '라는', '라면', '으면', '면', '아서', '어서',
    '니까', '니', '지만', '는데', '인데', '건데', '거든', '잖아',
    '것', '수', '등', '중', '때', '곳', '번', '개', '명',
    '그', '저', '이것', '저것', '그것', '여기', '저기', '거기',
    '나', '너', '우리', '저희', '당신', '그녀', '그들',
    '있다', '없다', '하다', '되다', '이다', '같다', '보다',
    '있는', '없는', '하는', '되는', '있고', '없고', '하고',
    '그리고', '그래서', '그러나', '하지만', '그런데', '또한', '또',
    '매우', '아주', '너무', '정말', '진짜', '좀', '조금', '많이',
    // 영어 불용어
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'can', 'shall',
    'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
    'my', 'your', 'his', 'its', 'our', 'their', 'mine', 'yours', 'hers', 'ours', 'theirs',
    'this', 'that', 'these', 'those', 'who', 'whom', 'which', 'what', 'whose',
    'and', 'or', 'but', 'if', 'then', 'else', 'when', 'where', 'why', 'how',
    'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such',
    'no', 'not', 'only', 'same', 'so', 'than', 'too', 'very', 'just',
    'to', 'of', 'in', 'on', 'at', 'by', 'for', 'with', 'about', 'against',
    'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
    'from', 'up', 'down', 'out', 'off', 'over', 'under', 'again', 'further',
    'am', 'as', 'because', 'until', 'while',
  ]);

  validResponses.forEach((response) => {
    // 한국어와 영어 단어 추출 (2글자 이상)
    const words = response
      .toLowerCase()
      .replace(/[^\w\sㄱ-ㅎㅏ-ㅣ가-힣]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length >= 2 && !stopWords.has(word));

    words.forEach((word) => {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    });
  });

  // 상위 20개 단어 추출
  const wordFrequency = Array.from(wordCounts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  // 모든 응답 (원본 순서 유지)
  const allValidResponses = validResponses;

  return {
    variable: variable.name,
    totalResponses: allResponses.length,
    validResponses: validResponses.length,
    avgLength: Math.round(avgLength * 10) / 10,
    wordFrequency,
    sampleResponses: allValidResponses, // 모든 유효 응답 포함
  };
}

// Pearson 상관계수
export function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;

  const meanX = mean(x.slice(0, n));
  const meanY = mean(y.slice(0, n));

  let numerator = 0;
  let denomX = 0;
  let denomY = 0;

  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }

  const denom = Math.sqrt(denomX * denomY);
  return denom === 0 ? 0 : numerator / denom;
}

// 상관계수의 p-value 계산
export function correlationPValue(r: number, n: number): number {
  if (n < 3) return 1;
  const t = r * Math.sqrt((n - 2) / (1 - r * r));
  return 2 * (1 - jStat.studentt.cdf(Math.abs(t), n - 2));
}

// 상관 행렬 계산
export function calculateCorrelationMatrix(
  variables: Variable[],
  scaleRanges?: { [variableName: string]: { min: number; max: number } }
): CorrelationMatrix {
  const n = variables.length;
  const matrix: number[][] = [];
  const pValues: number[][] = [];
  const variableNames = variables.map((v) => v.name);

  // 각 변수의 숫자 값 배열 (역코딩 적용)
  const numericArrays = variables.map(v =>
    getAnalysisValues(v, scaleRanges?.[v.name])
  );

  // 쌍별로 결측치 처리하여 상관계수 계산
  for (let i = 0; i < n; i++) {
    matrix[i] = [];
    pValues[i] = [];
    for (let j = 0; j < n; j++) {
      if (i === j) {
        matrix[i][j] = 1;
        pValues[i][j] = 0;
      } else {
        // 두 변수 모두 유효한 값이 있는 쌍만 사용
        const pairs: [number, number][] = [];
        const minLen = Math.min(
          numericArrays[i].length,
          numericArrays[j].length
        );
        for (let k = 0; k < minLen; k++) {
          const vi = numericArrays[i][k];
          const vj = numericArrays[j][k];
          if (
            typeof vi === 'number' &&
            !isNaN(vi) &&
            typeof vj === 'number' &&
            !isNaN(vj)
          ) {
            pairs.push([vi, vj]);
          }
        }
        const x = pairs.map((p) => p[0]);
        const y = pairs.map((p) => p[1]);
        const r = pearsonCorrelation(x, y);
        matrix[i][j] = r;
        pValues[i][j] = correlationPValue(r, pairs.length);
      }
    }
  }

  return { variables: variableNames, matrix, pValues };
}

// 정규성 검정 (왜도, 첨도 기반)
function checkNormality(values: number[]): { isNormal: boolean; skewnessVal: number; kurtosisVal: number } {
  const skewnessVal = skewness(values);
  const kurtosisVal = kurtosis(values);
  // 판단 기준: |왜도| < 2 and |첨도| < 4 면 정규 (관대한 기준)
  // 더 엄격한 기준: |왜도| < 1 and |첨도| < 2
  const isNormal = Math.abs(skewnessVal) < 2 && Math.abs(kurtosisVal) < 4;
  return { isNormal, skewnessVal, kurtosisVal };
}

// 검정 방법 선택 로직
function selectTestMethod(
  group1Normal: boolean,
  group2Normal: boolean,
  n1: number,
  n2: number
): { method: TwoGroupTestMethod; reason: string } {
  // 둘 중 하나라도 비정규이면 Mann-Whitney U
  if (!group1Normal || !group2Normal) {
    return {
      method: 'mannwhitney',
      reason: '정규성 가정을 충족하지 않아 비모수 검정(Mann-Whitney U)을 사용합니다.'
    };
  }

  // 정규분포이고 각 집단의 n이 30 이상이면 z-test
  if (n1 >= 30 && n2 >= 30) {
    return {
      method: 'ztest',
      reason: '정규분포를 따르고 표본 크기가 충분(n≥30)하여 z-test를 사용합니다.'
    };
  }

  // 정규분포이고 n < 30이면 t-test
  return {
    method: 'ttest',
    reason: '정규분포를 따르지만 표본 크기가 작아(n<30) t-test를 사용합니다.'
  };
}

// Mann-Whitney U 검정
function mannWhitneyUTest(
  group1Values: number[],
  group2Values: number[],
  group1Name: string,
  group2Name: string,
  testVariable: string,
  groupVariable: string,
  normalityInfo: TTestResult['normalityInfo']
): TTestResult {
  const n1 = group1Values.length;
  const n2 = group2Values.length;
  const m1 = mean(group1Values);
  const m2 = mean(group2Values);
  const s1 = standardDeviation(group1Values);
  const s2 = standardDeviation(group2Values);

  // 전체 데이터를 합쳐서 순위 매기기
  const combined = [
    ...group1Values.map(v => ({ value: v, group: 1 })),
    ...group2Values.map(v => ({ value: v, group: 2 }))
  ].sort((a, b) => a.value - b.value);

  // 순위 계산 (동률 처리)
  const ranks: number[] = [];
  let i = 0;
  while (i < combined.length) {
    let j = i;
    // 동률인 값들 찾기
    while (j < combined.length && combined[j].value === combined[i].value) {
      j++;
    }
    // 동률 순위는 평균 순위 부여
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      ranks[k] = avgRank;
    }
    i = j;
  }

  // 각 그룹의 순위 합 계산
  let R1 = 0, R2 = 0;
  combined.forEach((item, idx) => {
    if (item.group === 1) R1 += ranks[idx];
    else R2 += ranks[idx];
  });

  // U 통계량 계산
  const U1 = n1 * n2 + (n1 * (n1 + 1)) / 2 - R1;
  const U2 = n1 * n2 + (n2 * (n2 + 1)) / 2 - R2;
  const U = Math.min(U1, U2);

  // 정규 근사 (n > 20일 때)
  const muU = (n1 * n2) / 2;
  const sigmaU = Math.sqrt((n1 * n2 * (n1 + n2 + 1)) / 12);
  const z = (U - muU) / sigmaU;
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  // 효과 크기 r (z / sqrt(N))
  const effectR = Math.abs(z) / Math.sqrt(n1 + n2);
  // Cohen's d 근사 (r에서 변환)
  const cohenD = (2 * effectR) / Math.sqrt(1 - effectR * effectR);

  return {
    type: 'independent',
    groupVariable,
    testVariable,
    group1: { name: group1Name, n: n1, mean: m1, sd: s1, medianRank: R1 / n1, sumRank: R1 },
    group2: { name: group2Name, n: n2, mean: m2, sd: s2, medianRank: R2 / n2, sumRank: R2 },
    tStatistic: z, // z 값을 tStatistic 필드에 저장
    df: n1 + n2 - 2,
    pValue,
    meanDifference: m1 - m2,
    cohenD: isFinite(cohenD) ? cohenD : effectR * 2,
    testMethod: 'mannwhitney',
    normalityInfo,
    uStatistic: U,
  };
}

// z-test
function zTest(
  group1Values: number[],
  group2Values: number[],
  group1Name: string,
  group2Name: string,
  testVariable: string,
  groupVariable: string,
  normalityInfo: TTestResult['normalityInfo']
): TTestResult {
  const n1 = group1Values.length;
  const n2 = group2Values.length;
  const m1 = mean(group1Values);
  const m2 = mean(group2Values);
  const s1 = standardDeviation(group1Values);
  const s2 = standardDeviation(group2Values);

  // z-test (표본 표준편차를 모집단 표준편차 추정치로 사용)
  const se = Math.sqrt((s1 * s1) / n1 + (s2 * s2) / n2);
  const z = (m1 - m2) / se;
  const pValue = 2 * (1 - normalCDF(Math.abs(z)));

  // Cohen's d
  const pooledSD = Math.sqrt(
    ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2)
  );
  const cohenD = pooledSD > 0 ? (m1 - m2) / pooledSD : 0;

  return {
    type: 'independent',
    groupVariable,
    testVariable,
    group1: { name: group1Name, n: n1, mean: m1, sd: s1 },
    group2: { name: group2Name, n: n2, mean: m2, sd: s2 },
    tStatistic: z, // z 값을 tStatistic 필드에 저장
    df: n1 + n2 - 2, // z-test에서는 형식적 값
    pValue,
    meanDifference: m1 - m2,
    cohenD,
    testMethod: 'ztest',
    normalityInfo,
    zStatistic: z,
  };
}

// t-test (독립표본) - 자동 검정 선택 포함
export function independentTTest(
  group1Values: number[],
  group2Values: number[],
  group1Name: string,
  group2Name: string,
  testVariable: string,
  groupVariable: string
): TTestResult {
  const n1 = group1Values.length;
  const n2 = group2Values.length;
  const m1 = mean(group1Values);
  const m2 = mean(group2Values);
  const s1 = standardDeviation(group1Values);
  const s2 = standardDeviation(group2Values);

  // 정규성 검정
  const norm1 = checkNormality(group1Values);
  const norm2 = checkNormality(group2Values);

  const normalityInfo: TTestResult['normalityInfo'] = {
    group1Normal: norm1.isNormal,
    group2Normal: norm2.isNormal,
    group1Skewness: norm1.skewnessVal,
    group1Kurtosis: norm1.kurtosisVal,
    group2Skewness: norm2.skewnessVal,
    group2Kurtosis: norm2.kurtosisVal,
    reason: ''
  };

  // 검정 방법 선택
  const { method, reason } = selectTestMethod(norm1.isNormal, norm2.isNormal, n1, n2);
  normalityInfo.reason = reason;

  // 선택된 검정 방법에 따라 분기
  if (method === 'mannwhitney') {
    return mannWhitneyUTest(
      group1Values, group2Values, group1Name, group2Name,
      testVariable, groupVariable, normalityInfo
    );
  }

  if (method === 'ztest') {
    return zTest(
      group1Values, group2Values, group1Name, group2Name,
      testVariable, groupVariable, normalityInfo
    );
  }

  // t-test (기본)
  // Welch's t-test
  const se = Math.sqrt((s1 * s1) / n1 + (s2 * s2) / n2);
  const t = (m1 - m2) / se;

  // Welch-Satterthwaite 자유도
  const v1 = (s1 * s1) / n1;
  const v2 = (s2 * s2) / n2;
  const df =
    Math.pow(v1 + v2, 2) /
    (Math.pow(v1, 2) / (n1 - 1) + Math.pow(v2, 2) / (n2 - 1));

  const pValue = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));

  // Cohen's d
  const pooledSD = Math.sqrt(
    ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2)
  );
  const cohenD = pooledSD > 0 ? (m1 - m2) / pooledSD : 0;

  return {
    type: 'independent',
    groupVariable,
    testVariable,
    group1: { name: group1Name, n: n1, mean: m1, sd: s1 },
    group2: { name: group2Name, n: n2, mean: m2, sd: s2 },
    tStatistic: t,
    df,
    pValue,
    meanDifference: m1 - m2,
    cohenD,
    testMethod: 'ttest',
    normalityInfo,
  };
}

// 대응표본 t-test
export function pairedTTest(
  before: number[],
  after: number[],
  beforeName: string,
  afterName: string,
  testVariable: string
): TTestResult {
  const n = Math.min(before.length, after.length);
  const differences: number[] = [];
  for (let i = 0; i < n; i++) {
    differences.push(after[i] - before[i]);
  }

  const m1 = mean(before.slice(0, n));
  const m2 = mean(after.slice(0, n));
  const s1 = standardDeviation(before.slice(0, n));
  const s2 = standardDeviation(after.slice(0, n));
  const diffMean = mean(differences);
  const diffSD = standardDeviation(differences);
  const se = diffSD / Math.sqrt(n);
  const t = diffMean / se;
  const df = n - 1;
  const pValue = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  const cohenD = diffSD > 0 ? diffMean / diffSD : 0;

  return {
    type: 'paired',
    testVariable,
    group1: { name: beforeName, n, mean: m1, sd: s1 },
    group2: { name: afterName, n, mean: m2, sd: s2 },
    tStatistic: t,
    df,
    pValue,
    meanDifference: diffMean,
    cohenD,
  };
}

// One-way ANOVA
// 정규성 검사 함수 (왜도, 첨도 기반)
function checkGroupNormality(values: number[]): { normal: boolean; skewness: number; kurtosis: number } {
  if (values.length < 3) {
    return { normal: false, skewness: 0, kurtosis: 0 };
  }

  const n = values.length;
  const m = mean(values);
  const sd = standardDeviation(values);

  if (sd === 0) {
    return { normal: true, skewness: 0, kurtosis: 0 };
  }

  // 왜도 계산
  const skewness = values.reduce((sum, val) => sum + Math.pow((val - m) / sd, 3), 0) / n;

  // 첨도 계산 (excess kurtosis)
  const kurtosis = values.reduce((sum, val) => sum + Math.pow((val - m) / sd, 4), 0) / n - 3;

  // 정규성 판단: |왜도| < 1 && |첨도| < 2
  const normal = Math.abs(skewness) < 1 && Math.abs(kurtosis) < 2;

  return { normal, skewness, kurtosis };
}

// Kruskal-Wallis 검정 (비모수)
function kruskalWallisTest(
  groups: { name: string; values: number[] }[],
  groupVariable: string,
  testVariable: string,
  normalityInfo: AnovaResult['normalityInfo']
): AnovaResult {
  const allValues: { value: number; group: string }[] = [];
  groups.forEach((g) => {
    g.values.forEach((v) => allValues.push({ value: v, group: g.name }));
  });

  // 전체 순위 계산
  const sorted = [...allValues].sort((a, b) => a.value - b.value);
  const ranks: Map<{ value: number; group: string }, number> = new Map();

  // 동점 처리 (평균 순위 부여)
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && sorted[j].value === sorted[i].value) {
      j++;
    }
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      ranks.set(sorted[k], avgRank);
    }
    i = j;
  }

  const totalN = allValues.length;
  const k = groups.length;

  // 각 그룹의 순위 합 계산
  const groupStats = groups.map((g) => {
    const groupItems = allValues.filter((item) => item.group === g.name);
    const rankSum = groupItems.reduce((sum, item) => sum + (ranks.get(item) || 0), 0);
    const n = g.values.length;

    return {
      name: g.name,
      n,
      mean: mean(g.values),
      sd: standardDeviation(g.values),
      sumRank: rankSum,
      medianRank: rankSum / n,
    };
  });

  // H 통계량 계산
  let hStatistic = 0;
  groupStats.forEach((g) => {
    hStatistic += (g.sumRank * g.sumRank) / g.n;
  });
  hStatistic = (12 / (totalN * (totalN + 1))) * hStatistic - 3 * (totalN + 1);

  // 카이제곱 분포로 p-value 계산
  const df = k - 1;
  const pValue = 1 - jStatExt.chisquare.cdf(hStatistic, df);

  // 에타제곱 추정 (순위 기반)
  const etaSquared = (hStatistic - k + 1) / (totalN - k);

  // 사후검정 (Dunn's test 근사)
  const postHoc: AnovaResult['postHoc'] = [];
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const g1 = groupStats[i];
      const g2 = groupStats[j];

      // Z 통계량 계산
      const se = Math.sqrt((totalN * (totalN + 1) / 12) * (1 / g1.n + 1 / g2.n));
      const zStat = Math.abs((g1.medianRank || 0) - (g2.medianRank || 0)) / se;
      const pairPValue = 2 * (1 - jStatExt.normal.cdf(zStat, 0, 1));

      postHoc.push({
        group1: g1.name,
        group2: g2.name,
        meanDiff: g1.mean - g2.mean,
        pValue: pairPValue,
        significant: pairPValue < 0.05,
      });
    }
  }

  return {
    groupVariable,
    testVariable,
    groups: groupStats,
    fStatistic: hStatistic,  // H 통계량을 fStatistic에 저장
    hStatistic,
    dfBetween: df,
    dfWithin: totalN - k,
    pValue,
    etaSquared: Math.max(0, etaSquared),
    postHoc,
    testMethod: 'kruskalWallis',
    normalityInfo,
  };
}

export function oneWayAnova(
  groups: { name: string; values: number[] }[],
  groupVariable: string,
  testVariable: string
): AnovaResult {
  // 각 그룹의 정규성 검사
  const groupNormality = groups.map((g) => {
    const normality = checkGroupNormality(g.values);
    return {
      name: g.name,
      normal: normality.normal,
      skewness: normality.skewness,
      kurtosis: normality.kurtosis,
    };
  });

  const allNormal = groupNormality.every((g) => g.normal);
  const totalN = groups.reduce((sum, g) => sum + g.values.length, 0);

  // 검정 방법 선택 및 이유 결정
  let reason: string;
  if (!allNormal) {
    reason = `일부 집단이 정규분포를 따르지 않아 비모수 검정(Kruskal-Wallis)을 사용했습니다.`;
  } else if (totalN >= 30 * groups.length) {
    reason = `모든 집단이 정규분포를 따르고 표본 크기가 충분하여 ANOVA를 사용했습니다.`;
  } else {
    reason = `모든 집단이 정규분포를 따르므로 ANOVA를 사용했습니다.`;
  }

  const normalityInfo: AnovaResult['normalityInfo'] = {
    groupNormality,
    allNormal,
    reason,
  };

  // 비정규일 경우 Kruskal-Wallis 사용
  if (!allNormal) {
    return kruskalWallisTest(groups, groupVariable, testVariable, normalityInfo);
  }

  // 정규분포를 따르면 ANOVA 사용
  const groupStats = groups.map((g) => ({
    name: g.name,
    n: g.values.length,
    mean: mean(g.values),
    sd: standardDeviation(g.values),
  }));

  const allValues = groups.flatMap((g) => g.values);
  const grandMean = mean(allValues);
  const k = groups.length;

  // SSB (Between-group sum of squares)
  let ssb = 0;
  groups.forEach((g) => {
    const gMean = mean(g.values);
    ssb += g.values.length * Math.pow(gMean - grandMean, 2);
  });

  // SSW (Within-group sum of squares)
  let ssw = 0;
  groups.forEach((g) => {
    const gMean = mean(g.values);
    g.values.forEach((v) => {
      ssw += Math.pow(v - gMean, 2);
    });
  });

  const dfBetween = k - 1;
  const dfWithin = totalN - k;
  const msb = ssb / dfBetween;
  const msw = ssw / dfWithin;
  const fStatistic = msw > 0 ? msb / msw : 0;
  const pValue = 1 - jStat.centralF.cdf(fStatistic, dfBetween, dfWithin);
  const etaSquared = ssb / (ssb + ssw);

  // Tukey HSD 사후검정
  const postHoc: AnovaResult['postHoc'] = [];

  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const g1 = groups[i];
      const g2 = groups[j];
      const m1 = mean(g1.values);
      const m2 = mean(g2.values);
      const meanDiff = m1 - m2;

      // Tukey HSD test
      const se = Math.sqrt((msw / 2) * (1 / g1.values.length + 1 / g2.values.length));
      const q = Math.abs(meanDiff) / se;

      // 근사 p-value (Tukey 분포 근사)
      const tStat = q / Math.sqrt(2);
      const pairPValue = 2 * (1 - jStat.studentt.cdf(Math.abs(tStat), dfWithin));

      postHoc.push({
        group1: g1.name,
        group2: g2.name,
        meanDiff,
        pValue: pairPValue,
        significant: pairPValue < 0.05,
      });
    }
  }

  return {
    groupVariable,
    testVariable,
    groups: groupStats,
    fStatistic,
    dfBetween,
    dfWithin,
    pValue,
    etaSquared,
    postHoc,
    testMethod: 'anova',
    normalityInfo,
  };
}

// 단순/다중 회귀분석
export function linearRegression(
  dependent: Variable,
  independents: Variable[]
): RegressionResult {
  const depValues = cleanNumbers(dependent.values);
  const n = depValues.length;

  // 독립변수들의 값 추출
  const indepMatrix: number[][] = independents.map((v) =>
    cleanNumbers(v.values).slice(0, n)
  );

  // 상수항 추가
  const X: number[][] = [];
  for (let i = 0; i < n; i++) {
    X[i] = [1, ...indepMatrix.map((col) => col[i] || 0)];
  }
  const y = depValues;

  // X'X 계산
  const k = X[0].length;
  const XtX: number[][] = Array(k)
    .fill(0)
    .map(() => Array(k).fill(0));
  const Xty: number[] = Array(k).fill(0);

  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      for (let r = 0; r < n; r++) {
        XtX[i][j] += X[r][i] * X[r][j];
      }
    }
    for (let r = 0; r < n; r++) {
      Xty[i] += X[r][i] * y[r];
    }
  }

  // (X'X)^-1 계산 (가우스-조던 소거법)
  const inv = invertMatrix(XtX);
  if (!inv) {
    // 행렬이 비가역적인 경우
    return {
      dependent: dependent.name,
      independents: independents.map((v) => v.name),
      rSquared: 0,
      adjustedRSquared: 0,
      fStatistic: 0,
      fPValue: 1,
      coefficients: [
        {
          variable: '(상수)',
          b: 0,
          se: 0,
          beta: 0,
          t: 0,
          pValue: 1,
        },
        ...independents.map((v) => ({
          variable: v.name,
          b: 0,
          se: 0,
          beta: 0,
          t: 0,
          pValue: 1,
        })),
      ],
      n,
    };
  }

  // 회귀계수 계산: b = (X'X)^-1 * X'y
  const b: number[] = [];
  for (let i = 0; i < k; i++) {
    let sum = 0;
    for (let j = 0; j < k; j++) {
      sum += inv[i][j] * Xty[j];
    }
    b[i] = sum;
  }

  // 예측값과 잔차
  const yHat = X.map((row) => row.reduce((sum, x, i) => sum + x * b[i], 0));
  const yMean = mean(y);
  const sst = y.reduce((sum, yi) => sum + Math.pow(yi - yMean, 2), 0);
  const sse = y.reduce((sum, yi, i) => sum + Math.pow(yi - yHat[i], 2), 0);
  const ssr = sst - sse;

  const rSquared = sst > 0 ? ssr / sst : 0;
  const adjustedRSquared =
    n > k ? 1 - ((1 - rSquared) * (n - 1)) / (n - k) : 0;

  // F 통계량
  const msr = ssr / (k - 1);
  const mse = sse / (n - k);
  const fStatistic = mse > 0 ? msr / mse : 0;
  const fPValue = 1 - jStat.centralF.cdf(fStatistic, k - 1, n - k);

  // 각 계수의 표준오차, t값, p값
  const coefficients: RegressionResult['coefficients'] = [];

  // 상수항
  coefficients.push({
    variable: '(상수)',
    b: b[0],
    se: Math.sqrt(mse * inv[0][0]),
    beta: 0,
    t: inv[0][0] > 0 ? b[0] / Math.sqrt(mse * inv[0][0]) : 0,
    pValue:
      inv[0][0] > 0
        ? 2 * (1 - jStat.studentt.cdf(Math.abs(b[0] / Math.sqrt(mse * inv[0][0])), n - k))
        : 1,
  });

  // 독립변수들
  const depSD = standardDeviation(depValues);
  for (let i = 0; i < independents.length; i++) {
    const indepSD = standardDeviation(cleanNumbers(independents[i].values));
    const se = Math.sqrt(mse * inv[i + 1][i + 1]);
    const tVal = se > 0 ? b[i + 1] / se : 0;
    const beta = depSD > 0 && indepSD > 0 ? (b[i + 1] * indepSD) / depSD : 0;

    coefficients.push({
      variable: independents[i].name,
      b: b[i + 1],
      se,
      beta,
      t: tVal,
      pValue: 2 * (1 - jStat.studentt.cdf(Math.abs(tVal), n - k)),
    });
  }

  return {
    dependent: dependent.name,
    independents: independents.map((v) => v.name),
    rSquared,
    adjustedRSquared,
    fStatistic,
    fPValue,
    coefficients,
    n,
  };
}

// 행렬 역행렬 계산 (가우스-조던)
function invertMatrix(matrix: number[][]): number[][] | null {
  const n = matrix.length;
  const aug: number[][] = matrix.map((row, i) => [
    ...row,
    ...Array(n)
      .fill(0)
      .map((_, j) => (i === j ? 1 : 0)),
  ]);

  for (let i = 0; i < n; i++) {
    // 피봇 찾기
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) {
        maxRow = k;
      }
    }
    [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];

    if (Math.abs(aug[i][i]) < 1e-10) {
      return null; // 비가역
    }

    // 정규화
    const pivot = aug[i][i];
    for (let j = 0; j < 2 * n; j++) {
      aug[i][j] /= pivot;
    }

    // 소거
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = aug[k][i];
        for (let j = 0; j < 2 * n; j++) {
          aug[k][j] -= factor * aug[i][j];
        }
      }
    }
  }

  return aug.map((row) => row.slice(n));
}

// 데이터 샘플링 (80%)
export function sampleData<T>(data: T[], ratio: number = 0.8): T[] {
  const n = Math.floor(data.length * ratio);
  const shuffled = [...data].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

// 카이제곱 검정 (Chi-Square Test of Independence)
export function chiSquareTest(
  var1: Variable,
  var2: Variable
): ChiSquareResult {
  // 유효한 값만 사용
  const pairs: { v1: string; v2: string }[] = [];
  const minLen = Math.min(var1.values.length, var2.values.length);

  for (let i = 0; i < minLen; i++) {
    const v1 = var1.values[i];
    const v2 = var2.values[i];
    if (v1 !== null && v1 !== '' && v2 !== null && v2 !== '') {
      pairs.push({ v1: String(v1), v2: String(v2) });
    }
  }

  // 카테고리 추출
  const rows = Array.from(new Set(pairs.map((p) => p.v1))).sort();
  const cols = Array.from(new Set(pairs.map((p) => p.v2))).sort();

  // 관측 빈도표 생성
  const observed: number[][] = rows.map(() => cols.map(() => 0));

  pairs.forEach((p) => {
    const rowIdx = rows.indexOf(p.v1);
    const colIdx = cols.indexOf(p.v2);
    if (rowIdx >= 0 && colIdx >= 0) {
      observed[rowIdx][colIdx]++;
    }
  });

  // 행/열 합계
  const rowTotals = observed.map((row) => row.reduce((a, b) => a + b, 0));
  const colTotals = cols.map((_, j) =>
    observed.reduce((sum, row) => sum + row[j], 0)
  );
  const grandTotal = rowTotals.reduce((a, b) => a + b, 0);

  // 기대 빈도 계산
  const expected: number[][] = rows.map((_, i) =>
    cols.map((_, j) => (rowTotals[i] * colTotals[j]) / grandTotal)
  );

  // 카이제곱 통계량 계산
  let chiSquare = 0;
  for (let i = 0; i < rows.length; i++) {
    for (let j = 0; j < cols.length; j++) {
      const o = observed[i][j];
      const e = expected[i][j];
      if (e > 0) {
        chiSquare += Math.pow(o - e, 2) / e;
      }
    }
  }

  // 자유도
  const df = (rows.length - 1) * (cols.length - 1);

  // p-value (jStat 타입 정의에 chisquare가 없어서 any로 캐스팅)
  const pValue = df > 0 ? 1 - (jStat as any).chisquare.cdf(chiSquare, df) : 1;

  // Cramer's V (효과 크기)
  const minDim = Math.min(rows.length - 1, cols.length - 1);
  const cramersV = minDim > 0 && grandTotal > 0
    ? Math.sqrt(chiSquare / (grandTotal * minDim))
    : 0;

  return {
    variable1: var1.name,
    variable2: var2.name,
    chiSquare,
    df,
    pValue,
    cramersV,
    contingencyTable: {
      rows,
      cols,
      observed,
      expected,
      rowTotals,
      colTotals,
      grandTotal,
    },
  };
}

// 불성실 응답 탐지 결과
export interface CarelessResponseResult {
  totalRows: number;
  suspiciousRows: {
    rowIndex: number;
    issues: {
      type: 'straightlining' | 'extreme' | 'allSame';
      description: string;
    }[];
  }[];
  summary: {
    straightliningCount: number;  // 동일 응답 패턴 (all same value)
    extremeCount: number;         // 극단값만 선택 (all 1s or all max)
    suspiciousPercentage: number; // 의심 응답 비율
  };
}

// 불성실 응답 탐지
export function detectCarelessResponses(
  rows: Record<string, string | number | null>[],
  likertVariables: Variable[]
): CarelessResponseResult {
  const suspiciousRows: CarelessResponseResult['suspiciousRows'] = [];
  let straightliningCount = 0;
  let extremeCount = 0;

  // 리커트 변수가 3개 미만이면 패턴 탐지가 어려움
  if (likertVariables.length < 3) {
    return {
      totalRows: rows.length,
      suspiciousRows: [],
      summary: {
        straightliningCount: 0,
        extremeCount: 0,
        suspiciousPercentage: 0,
      },
    };
  }

  rows.forEach((row, rowIndex) => {
    const issues: { type: 'straightlining' | 'extreme' | 'allSame'; description: string }[] = [];

    // 각 행에서 리커트 변수들의 값 추출
    const likertValues: number[] = [];
    likertVariables.forEach((v) => {
      // numericValues가 있으면 사용 (텍스트 리커트 변환값)
      if (v.numericValues && v.numericValues[rowIndex] !== null) {
        likertValues.push(v.numericValues[rowIndex] as number);
      } else if (typeof row[v.name] === 'number') {
        likertValues.push(row[v.name] as number);
      }
    });

    // 유효한 리커트 응답이 3개 미만이면 스킵
    if (likertValues.length < 3) return;

    // 1. Straightlining 탐지: 모든 값이 동일
    const uniqueValues = new Set(likertValues);
    if (uniqueValues.size === 1) {
      issues.push({
        type: 'straightlining',
        description: `${likertValues.length}개 문항 모두 ${[...uniqueValues][0]}로 동일 응답`,
      });
      straightliningCount++;
    }

    // 2. 극단값만 선택 탐지: 모든 값이 최소값 또는 최대값
    if (uniqueValues.size <= 2) {
      const min = Math.min(...likertValues);
      const max = Math.max(...likertValues);

      // 모든 값이 1 또는 가장 낮은 값
      const allMin = likertValues.every(v => v === min);
      // 모든 값이 최대값
      const allMax = likertValues.every(v => v === max);

      if ((allMin || allMax) && uniqueValues.size === 1) {
        issues.push({
          type: 'extreme',
          description: allMin
            ? `모든 응답이 최솟값(${min})만 선택`
            : `모든 응답이 최댓값(${max})만 선택`,
        });
        extremeCount++;
      }
    }

    // 의심스러운 응답이 있으면 기록
    if (issues.length > 0) {
      suspiciousRows.push({
        rowIndex: rowIndex + 1, // 1-based index (엑셀 행 번호)
        issues,
      });
    }
  });

  return {
    totalRows: rows.length,
    suspiciousRows,
    summary: {
      straightliningCount,
      extremeCount,
      suspiciousPercentage: rows.length > 0
        ? (suspiciousRows.length / rows.length) * 100
        : 0,
    },
  };
}
