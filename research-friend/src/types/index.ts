// 변수 타입 정의
export type VariableType = 'categorical' | 'continuous' | 'text';

// 측정 수준 정의 (Stevens' scales of measurement)
export type MeasurementLevel = 'nominal' | 'ordinal' | 'interval' | 'ratio' | 'text';

// 측정 수준 한글 라벨
export const MEASUREMENT_LEVEL_LABELS: Record<MeasurementLevel, string> = {
  nominal: '명목',
  ordinal: '서열',
  interval: '등간',
  ratio: '비율',
  text: '텍스트',
};

// 측정 수준별 허용 분석
export const ALLOWED_ANALYSES: Record<MeasurementLevel, {
  descriptive: boolean;
  correlation: boolean;
  ttest: boolean;
  anova: boolean;
  regression: boolean;
}> = {
  nominal: {
    descriptive: true,   // 빈도분석만
    correlation: false,
    ttest: false,
    anova: false,
    regression: false,
  },
  ordinal: {
    descriptive: true,   // 빈도, 중앙값
    correlation: true,   // Spearman 권장
    ttest: false,        // Mann-Whitney 권장
    anova: false,        // Kruskal-Wallis 권장
    regression: false,
  },
  interval: {
    descriptive: true,
    correlation: true,
    ttest: true,
    anova: true,
    regression: true,
  },
  ratio: {
    descriptive: true,
    correlation: true,
    ttest: true,
    anova: true,
    regression: true,
  },
  text: {
    descriptive: false,
    correlation: false,
    ttest: false,
    anova: false,
    regression: false,
  },
};

// 문항 유형 정의
export type QuestionType =
  | 'open-ended'        // 주관식
  | 'multiple-choice'   // 객관식 (단일 선택)
  | 'dichotomous'       // 이분형 (예/아니오)
  | 'likert'            // 리커트 척도
  | 'semantic'          // 의미분별 척도
  | 'checkbox'          // 체크박스 (복수 선택)
  | 'grid'              // 그리드형 문항
  | 'unknown';          // 알 수 없음

// 문항 유형 한글 라벨
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  'open-ended': '주관식',
  'multiple-choice': '객관식',
  'dichotomous': '이분형',
  'likert': '리커트',
  'semantic': '의미분별',
  'checkbox': '복수선택',
  'grid': '그리드',
  'unknown': '-',
};

// 변수 정보
export interface Variable {
  name: string;
  columnIndex: number;  // 원본 파일의 컬럼 인덱스 (0부터 시작)
  columnLetter: string; // 엑셀 스타일 컬럼 문자 (A, B, C, ...)
  type: VariableType;
  questionType: QuestionType;
  measurementLevel: MeasurementLevel;
  isMetadata: boolean;  // 메타데이터 컬럼 여부 (타임스탬프 등)
  values: (string | number | null)[];
  missingCount: number;
  uniqueValues?: number; // 고유값 개수
  // 문자열 리커트 → 숫자 변환 (상관분석, t-test 등에 사용)
  numericValues?: (number | null)[];  // 숫자로 변환된 값
  likertMapping?: Record<string, number>;  // 문자열 → 숫자 매핑 정보
  // 역코딩 문항 여부 (부정 문항)
  isReverseCoded?: boolean;  // 역코딩 필요 문항인지 여부
}

// 데이터셋
export interface Dataset {
  fileName: string;
  rows: Record<string, string | number | null>[];
  variables: Variable[];
  totalRows: number;
}

// 분석 유형
export type AnalysisType =
  | 'dataOverview'
  | 'demographics'
  | 'descriptive'
  | 'correlation'
  | 'regression'
  | 'ttest'
  | 'anova'
  | 'chisquare';

// 데이터 개요 결과
export interface DataOverviewResult {
  // 기본 정보
  totalRows: number;
  totalColumns: number;

  // 변수 유형 분포
  variableTypes: {
    continuous: number;
    categorical: number;
    text: number;
  };

  // 측정 수준 분포
  measurementLevels: {
    nominal: number;
    ordinal: number;
    interval: number;
    ratio: number;
    text: number;
  };

  // 결측치 분석
  missingAnalysis: {
    variablesWithMissing: number;
    totalMissingCells: number;
    missingPercentage: number;
    byVariable: {
      name: string;
      missingCount: number;
      missingPercent: number;
      severity: 'none' | 'low' | 'medium' | 'high';
    }[];
  };

  // 이상치 분석 (수치형 변수만)
  outlierAnalysis: {
    variablesWithOutliers: number;
    byVariable: {
      name: string;
      outlierCount: number;
      outlierPercent: number;
      outlierValues: number[];
      lowerBound: number;
      upperBound: number;
    }[];
  };

  // 정규성 분석 (수치형 변수만)
  normalityAnalysis: {
    variablesWithNonNormal: number;
    byVariable: {
      name: string;
      n: number;
      skewness: number;
      kurtosis: number;
      isNormal: boolean;
      normalityStatus: 'normal' | 'mild' | 'moderate' | 'severe';
      recommendation: string;
    }[];
  };

  // 분석 가능성 요약
  analysisReadiness: {
    canDoDescriptive: boolean;
    canDoCorrelation: boolean;
    canDoTTest: boolean;
    canDoAnova: boolean;
    canDoChiSquare: boolean;
    canDoRegression: boolean;
    recommendations: string[];
  };
}

// 기술통계 결과
export interface DescriptiveStats {
  variable: string;
  n: number;
  mean: number;
  median: number;
  mode: number | null;
  sd: number;
  variance: number;
  min: number;
  max: number;
  skewness: number;
  kurtosis: number;
  ci95Lower: number;
  ci95Upper: number;
  // 히스토그램용 추가 정보
  values: number[];
  questionType: QuestionType;
  measurementLevel: MeasurementLevel;
}

// 범주형 변수 빈도
export interface CategoryFrequency {
  variable: string;
  categories: {
    value: string;
    count: number;
    percentage: number;
  }[];
}

// 복수선택(체크박스) 변수 빈도
export interface CheckboxFrequency {
  variable: string;
  totalRespondents: number;  // 전체 응답자 수 (해당 문항에 응답한 사람)
  choices: {
    value: string;
    count: number;
    percentage: number;  // 응답자 대비 %
  }[];
}

// 주관식 텍스트 분석 결과
export interface TextAnalysis {
  variable: string;
  totalResponses: number;     // 총 응답 수
  validResponses: number;     // 유효 응답 수 (빈 값 제외)
  avgLength: number;          // 평균 응답 길이 (글자 수)
  wordFrequency: {            // 주요 단어 빈도
    word: string;
    count: number;
  }[];
  sampleResponses: string[];  // 샘플 응답 (최대 10개)
}

// 상관분석 결과
export interface CorrelationResult {
  variable1: string;
  variable2: string;
  r: number;
  pValue: number;
  n: number;
}

// 상관 행렬
export interface CorrelationMatrix {
  variables: string[];
  matrix: number[][];
  pValues: number[][];
}

// 회귀분석 결과
export interface RegressionResult {
  dependent: string;
  independents: string[];
  rSquared: number;
  adjustedRSquared: number;
  fStatistic: number;
  fPValue: number;
  coefficients: {
    variable: string;
    b: number;
    se: number;
    beta: number;
    t: number;
    pValue: number;
  }[];
  n: number;
}

// 두 집단 비교 검정 방법
export type TwoGroupTestMethod = 'ttest' | 'ztest' | 'mannwhitney';

// t-test 결과 (z-test, Mann-Whitney U 포함)
export interface TTestResult {
  type: 'independent' | 'paired';
  groupVariable?: string;
  testVariable: string;
  group1: {
    name: string;
    n: number;
    mean: number;
    sd: number;
    // Mann-Whitney용 추가 정보
    medianRank?: number;
    sumRank?: number;
  };
  group2: {
    name: string;
    n: number;
    mean: number;
    sd: number;
    medianRank?: number;
    sumRank?: number;
  };
  // 검정 통계량 (t, z, 또는 U)
  tStatistic: number;
  df: number;
  pValue: number;
  meanDifference: number;
  cohenD: number;
  // 검정 방법 선택 정보
  testMethod?: TwoGroupTestMethod;
  normalityInfo?: {
    group1Normal: boolean;
    group2Normal: boolean;
    group1Skewness: number;
    group1Kurtosis: number;
    group2Skewness: number;
    group2Kurtosis: number;
    reason: string;  // 검정 방법 선택 이유
  };
  // Mann-Whitney U 검정 추가 정보
  uStatistic?: number;
  // z-test 추가 정보
  zStatistic?: number;
}

// 다중 집단 비교 검정 방법
export type MultiGroupTestMethod = 'anova' | 'kruskalWallis';

// ANOVA 결과
export interface AnovaResult {
  groupVariable: string;
  testVariable: string;
  groups: {
    name: string;
    n: number;
    mean: number;
    sd: number;
    // Kruskal-Wallis용 추가 정보
    medianRank?: number;
    sumRank?: number;
  }[];
  fStatistic: number;  // ANOVA의 F 또는 Kruskal-Wallis의 H
  dfBetween: number;
  dfWithin: number;
  pValue: number;
  etaSquared: number;
  postHoc: {
    group1: string;
    group2: string;
    meanDiff: number;
    pValue: number;
    significant: boolean;
  }[];
  // 검정 방법 선택 정보
  testMethod?: MultiGroupTestMethod;
  normalityInfo?: {
    groupNormality: { name: string; normal: boolean; skewness: number; kurtosis: number }[];
    allNormal: boolean;
    reason: string;  // 검정 방법 선택 이유
  };
  // Kruskal-Wallis용 추가 정보
  hStatistic?: number;
}

// 카이제곱 검정 결과
export interface ChiSquareResult {
  variable1: string;
  variable2: string;
  chiSquare: number;
  df: number;
  pValue: number;
  cramersV: number;  // 효과 크기
  contingencyTable: {
    rows: string[];      // 변수1 카테고리
    cols: string[];      // 변수2 카테고리
    observed: number[][];  // 관측 빈도
    expected: number[][];  // 기대 빈도
    rowTotals: number[];
    colTotals: number[];
    grandTotal: number;
  };
}

// 기술통계 통합 결과 (연속형 + 범주형 + 체크박스 + 주관식 모두 포함)
export interface CombinedDescriptiveResult {
  stats: DescriptiveStats[];
  frequencies: CategoryFrequency[];
  checkboxFrequencies: CheckboxFrequency[];
  textAnalyses: TextAnalysis[];
}

// 인구통계학적 정보 결과 (논문용)
export interface DemographicsResult {
  totalRespondents: number;
  variables: {
    name: string;
    shortName: string; // 논문 표용 짧은 이름
    categories: {
      value: string;
      count: number;
      percentage: number;
    }[];
  }[];
  // 하위집단 필터 정보 (선택적)
  subgroupFilter?: {
    variableName: string;
    value: string;
  };
}

// 분석 결과 유니온 타입
export type AnalysisResult =
  | { type: 'dataOverview'; data: DataOverviewResult }
  | { type: 'demographics'; data: DemographicsResult }
  | { type: 'descriptive'; data: DescriptiveStats[] }
  | { type: 'frequency'; data: CategoryFrequency[] }
  | { type: 'checkbox'; data: CheckboxFrequency[] }
  | { type: 'descriptive-combined'; data: CombinedDescriptiveResult }
  | { type: 'correlation'; data: CorrelationMatrix }
  | { type: 'regression'; data: RegressionResult }
  | { type: 'ttest'; data: TTestResult }
  | { type: 'anova'; data: AnovaResult }
  | { type: 'chisquare'; data: ChiSquareResult };

// 사용자 상태
export type UserStatus = 'guest' | 'free' | 'premium';

// 리커트 척도 라벨 설정
export interface LikertScaleLabels {
  [scalePoint: number]: string; // 예: { 1: "전혀 그렇지 않다", 5: "매우 그렇다" }
}

// 척도 범위 설정
export interface ScaleRange {
  min: number;
  max: number;
}

export interface LikertSettings {
  // 전역 기본 라벨 (척도 수별)
  globalDefaults: {
    [scaleSize: number]: LikertScaleLabels; // 예: { 5: {...}, 7: {...} }
  };
  // 변수별 커스텀 라벨
  variableLabels: {
    [variableName: string]: LikertScaleLabels;
  };
  // 변수별 척도 범위 (이상치 탐지용)
  variableScaleRanges: {
    [variableName: string]: ScaleRange;
  };
}

// 앱 상태
export interface AppState {
  dataset: Dataset | null;
  sampledDataset: Dataset | null;
  userStatus: UserStatus;
  currentAnalysis: AnalysisType | null;
  selectedVariables: string[];
  analysisResult: AnalysisResult | null;
  isPreviewMode: boolean;
}
