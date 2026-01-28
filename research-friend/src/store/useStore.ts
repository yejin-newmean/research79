import { create } from 'zustand';
import type {
  Dataset,
  UserStatus,
  AnalysisType,
  AnalysisResult,
  Variable,
  VariableType,
  MeasurementLevel,
  LikertSettings,
  LikertScaleLabels,
  ScaleRange,
} from '../types';
import { sampleData } from '../utils/statistics';

// 기본 리커트 라벨
const DEFAULT_LIKERT_LABELS: { [scaleSize: number]: LikertScaleLabels } = {
  5: {
    1: '전혀 그렇지 않다',
    2: '그렇지 않다',
    3: '보통이다',
    4: '그렇다',
    5: '매우 그렇다',
  },
  7: {
    1: '전혀 그렇지 않다',
    2: '그렇지 않다',
    3: '약간 그렇지 않다',
    4: '보통이다',
    5: '약간 그렇다',
    6: '그렇다',
    7: '매우 그렇다',
  },
};

// 사용자 정보 (Google 로그인)
interface GoogleUser {
  email: string;
  name: string;
  picture: string;
}

interface AppStore {
  // 데이터
  dataset: Dataset | null;
  sampledDataset: Dataset | null;

  // 사용자 상태
  userStatus: UserStatus;
  user: GoogleUser | null;

  // 랜딩 페이지 표시
  showLanding: boolean;

  // 분석 상태
  currentAnalysis: AnalysisType | null;
  selectedVariables: string[];
  analysisResult: AnalysisResult | null;
  isPreviewMode: boolean;

  // 리커트 라벨 설정
  likertSettings: LikertSettings;

  // 응답자 특성 설정
  demographicsSelectedVars: string[] | null; // null이면 자동 감지
  demographicsCustomNames: Record<string, string>; // 변수명 -> 커스텀 이름
  demographicsSubgroupFilter: { variableName: string; value: string } | null; // 하위집단 필터 (legacy)

  // 피벗 테이블 설정
  pivotRowVar: string | null; // 행 변수
  pivotColVar: string | null; // 열 변수 (교차표용)
  pivotDisplayMode: 'count' | 'percentage' | 'both'; // 표시 모드

  // 세그먼트 분석 설정 (인터랙티브 대시보드)
  segmentVariable: string | null; // 세그먼트 기준 변수
  segmentVisibleCategories: string[]; // 표시할 범주들

  // UI 상태
  showUpgradeModal: boolean;
  showHelpModal: boolean;

  // 액션
  setDataset: (dataset: Dataset | null) => void;
  setUserStatus: (status: UserStatus) => void;
  setShowLanding: (show: boolean) => void;
  setUser: (user: GoogleUser | null) => void;
  logout: () => void;
  setCurrentAnalysis: (analysis: AnalysisType | null) => void;
  setSelectedVariables: (variables: string[]) => void;
  toggleVariable: (variable: string) => void;
  setAnalysisResult: (result: AnalysisResult | null) => void;
  updateVariableType: (variableName: string, newType: VariableType) => void;
  updateMeasurementLevel: (variableName: string, newLevel: MeasurementLevel) => void;
  setShowUpgradeModal: (show: boolean) => void;
  setShowHelpModal: (show: boolean) => void;
  resetAnalysis: () => void;
  resetAll: () => void;

  // 리커트 설정 액션
  setGlobalLikertLabels: (scaleSize: number, labels: LikertScaleLabels) => void;
  setVariableLikertLabels: (variableName: string, labels: LikertScaleLabels) => void;
  clearVariableLikertLabels: (variableName: string) => void;
  getLikertLabels: (variableName: string, scaleSize: number) => LikertScaleLabels | null;
  setVariableScaleRange: (variableName: string, range: ScaleRange) => void;
  clearVariableScaleRange: (variableName: string) => void;
  getVariableScaleRange: (variableName: string) => ScaleRange | null;

  // 응답자 특성 설정 액션
  setDemographicsSelectedVars: (vars: string[] | null) => void;
  toggleDemographicsVar: (varName: string) => void;
  setDemographicsCustomName: (varName: string, customName: string) => void;
  clearDemographicsCustomName: (varName: string) => void;
  setDemographicsSubgroupFilter: (filter: { variableName: string; value: string } | null) => void;
  resetDemographicsSettings: () => void;

  // 피벗 테이블 액션
  setPivotRowVar: (varName: string | null) => void;
  setPivotColVar: (varName: string | null) => void;
  setPivotDisplayMode: (mode: 'count' | 'percentage' | 'both') => void;
  resetPivotSettings: () => void;

  // 세그먼트 분석 액션
  setSegmentVariable: (varName: string | null) => void;
  setSegmentVisibleCategories: (categories: string[]) => void;
  toggleSegmentCategory: (category: string) => void;
  resetSegmentSettings: () => void;

  // 데이터 클리닝 액션
  convertValuesToMissing: (variableName: string, values: (string | number)[]) => void;
  filterRowsByCondition: (variableName: string, values: (string | number)[], exclude: boolean) => number;

  // 역코딩 액션
  toggleVariableReverseCoded: (variableName: string) => void;
  setVariableReverseCoded: (variableName: string, isReverseCoded: boolean) => void;
}

// zustand를 설치하지 않았으므로 간단한 상태 관리로 대체
// npm install zustand 필요

export const useStore = create<AppStore>((set, get) => ({
  // 초기 상태
  dataset: null,
  sampledDataset: null,
  userStatus: 'guest',
  user: null,
  showLanding: true,
  currentAnalysis: null,
  selectedVariables: [],
  analysisResult: null,
  isPreviewMode: true,
  showUpgradeModal: false,
  showHelpModal: false,
  likertSettings: {
    globalDefaults: { ...DEFAULT_LIKERT_LABELS },
    variableLabels: {},
    variableScaleRanges: {},
  },
  demographicsSelectedVars: null, // null = 자동 감지
  demographicsCustomNames: {},
  demographicsSubgroupFilter: null, // null = 전체 응답자 (legacy)

  // 피벗 테이블 초기 상태
  pivotRowVar: null,
  pivotColVar: null,
  pivotDisplayMode: 'both',

  // 세그먼트 분석 초기 상태
  segmentVariable: null,
  segmentVisibleCategories: [],

  // 액션
  setDataset: (dataset) => {
    if (dataset) {
      // 비회원/무료회원은 80% 샘플링 (TODO: 서비스 오픈 전 0.8로 변경)
      const status = get().userStatus;
      const isPreview = status !== 'premium';

      let sampledDataset: Dataset | null = null;
      if (isPreview) {
        const sampledRows = sampleData(dataset.rows, 1.0); // 테스트용 100%
        const sampledVariables = dataset.variables.map((v) => ({
          ...v,
          values: sampledRows.map((row) => row[v.name]),
          missingCount: sampledRows.filter(
            (row) => row[v.name] === null || row[v.name] === ''
          ).length,
        }));
        sampledDataset = {
          ...dataset,
          rows: sampledRows,
          variables: sampledVariables,
          totalRows: sampledRows.length,
        };
      }

      // 데이터 탐색을 기본 분석으로 설정 (데이터 업로드 시 바로 보여줌)
      const finalDataset = isPreview ? sampledDataset : dataset;

      set({
        dataset,
        sampledDataset: finalDataset,
        isPreviewMode: isPreview,
        currentAnalysis: 'dataOverview',
        selectedVariables: [],
        analysisResult: null,
      });
    } else {
      set({
        dataset: null,
        sampledDataset: null,
        currentAnalysis: null,
        selectedVariables: [],
        analysisResult: null,
      });
    }
  },

  setUserStatus: (status) => {
    set({ userStatus: status });

    // 유료회원으로 변경 시 전체 데이터 사용
    const dataset = get().dataset;
    if (dataset) {
      if (status === 'premium') {
        set({ sampledDataset: dataset, isPreviewMode: false });
      } else {
        const sampledRows = sampleData(dataset.rows, 1.0); // 테스트용 100%
        const sampledVariables = dataset.variables.map((v) => ({
          ...v,
          values: sampledRows.map((row) => row[v.name]),
          missingCount: sampledRows.filter(
            (row) => row[v.name] === null || row[v.name] === ''
          ).length,
        }));
        set({
          sampledDataset: {
            ...dataset,
            rows: sampledRows,
            variables: sampledVariables,
            totalRows: sampledRows.length,
          },
          isPreviewMode: true,
        });
      }
    }
  },

  setShowLanding: (show) => set({ showLanding: show }),

  setUser: (user) => {
    if (user) {
      set({ user, userStatus: 'free' });
    } else {
      set({ user: null });
    }
  },

  logout: () => {
    set({ user: null, userStatus: 'guest' });
  },

  setCurrentAnalysis: (analysis) => {
    const sampledDataset = get().sampledDataset;
    let recommendedVariables: string[] = [];

    if (analysis && sampledDataset) {
      const variables = sampledDataset.variables.filter((v) => !v.isMetadata);
      // 등간/비율 척도 변수 (연속형 + 문자열 리커트)
      const intervalRatioVars = variables.filter(
        (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
      );

      switch (analysis) {
        case 'dataOverview':
          // 데이터 탐색은 변수 선택 불필요
          recommendedVariables = [];
          break;

        case 'demographics':
          // demographics는 변수 자동 감지, 선택 필요 없음
          recommendedVariables = [];
          break;

        case 'descriptive': {
          // 사용 가능한 첫 번째 변수 1개 기본 선택 (연속형, 범주형, 텍스트 모두 가능)
          const usableVars = variables.filter(
            (v) => v.type === 'continuous' || v.type === 'categorical' || v.type === 'text'
          );
          if (usableVars.length > 0) {
            recommendedVariables = [usableVars[0].name];
          }
          break;
        }

        case 'correlation': {
          // 등간/비율 척도 변수 모두 선택 (연속형 + 문자열 리커트)
          const intervalRatioVars = variables.filter(
            (v) => v.measurementLevel === 'interval' || v.measurementLevel === 'ratio'
          );
          recommendedVariables = intervalRatioVars.map((v) => v.name);
          break;
        }

        case 'ttest':
          // 자동 탐색 overview를 먼저 보여주기 위해 변수 선택 안 함
          recommendedVariables = [];
          break;

        case 'anova':
          // 자동 탐색 overview를 먼저 보여주기 위해 변수 선택 안 함
          recommendedVariables = [];
          break;

        case 'regression':
          // 등간/비율 척도 변수 2개 선택 (첫 번째가 종속변수)
          if (intervalRatioVars.length >= 2) {
            recommendedVariables = intervalRatioVars.slice(0, 2).map((v) => v.name);
          }
          break;
      }
    }

    set({
      currentAnalysis: analysis,
      selectedVariables: recommendedVariables,
      analysisResult: null,
    });
  },

  setSelectedVariables: (variables) => set({ selectedVariables: variables }),

  toggleVariable: (variable) => {
    const current = get().selectedVariables;
    if (current.includes(variable)) {
      set({ selectedVariables: current.filter((v) => v !== variable) });
    } else {
      set({ selectedVariables: [...current, variable] });
    }
  },

  setAnalysisResult: (result) => set({ analysisResult: result }),

  updateVariableType: (variableName, newType) => {
    const dataset = get().dataset;
    const sampledDataset = get().sampledDataset;

    if (dataset) {
      const updateVars = (vars: Variable[]) =>
        vars.map((v) => (v.name === variableName ? { ...v, type: newType } : v));

      set({
        dataset: { ...dataset, variables: updateVars(dataset.variables) },
        sampledDataset: sampledDataset
          ? { ...sampledDataset, variables: updateVars(sampledDataset.variables) }
          : null,
      });
    }
  },

  updateMeasurementLevel: (variableName, newLevel) => {
    const dataset = get().dataset;
    const sampledDataset = get().sampledDataset;

    if (dataset) {
      const updateVars = (vars: Variable[]) =>
        vars.map((v) => (v.name === variableName ? { ...v, measurementLevel: newLevel } : v));

      set({
        dataset: { ...dataset, variables: updateVars(dataset.variables) },
        sampledDataset: sampledDataset
          ? { ...sampledDataset, variables: updateVars(sampledDataset.variables) }
          : null,
      });
    }
  },

  setShowUpgradeModal: (show) => set({ showUpgradeModal: show }),
  setShowHelpModal: (show) => set({ showHelpModal: show }),

  resetAnalysis: () =>
    set({
      currentAnalysis: null,
      selectedVariables: [],
      analysisResult: null,
    }),

  resetAll: () =>
    set({
      dataset: null,
      sampledDataset: null,
      currentAnalysis: null,
      selectedVariables: [],
      analysisResult: null,
      showUpgradeModal: false,
    }),

  // 리커트 설정 액션
  setGlobalLikertLabels: (scaleSize, labels) => {
    const settings = get().likertSettings;
    set({
      likertSettings: {
        ...settings,
        globalDefaults: {
          ...settings.globalDefaults,
          [scaleSize]: labels,
        },
      },
    });
  },

  setVariableLikertLabels: (variableName, labels) => {
    const settings = get().likertSettings;
    set({
      likertSettings: {
        ...settings,
        variableLabels: {
          ...settings.variableLabels,
          [variableName]: labels,
        },
      },
    });
  },

  clearVariableLikertLabels: (variableName) => {
    const settings = get().likertSettings;
    const newVariableLabels = { ...settings.variableLabels };
    delete newVariableLabels[variableName];
    set({
      likertSettings: {
        ...settings,
        variableLabels: newVariableLabels,
      },
    });
  },

  getLikertLabels: (variableName, scaleSize) => {
    const settings = get().likertSettings;
    // 변수별 설정이 있으면 우선 사용
    if (settings.variableLabels[variableName]) {
      return settings.variableLabels[variableName];
    }
    // 전역 기본 설정 사용
    if (settings.globalDefaults[scaleSize]) {
      return settings.globalDefaults[scaleSize];
    }
    return null;
  },

  // 척도 범위 설정 액션
  setVariableScaleRange: (variableName, range) => {
    const settings = get().likertSettings;
    set({
      likertSettings: {
        ...settings,
        variableScaleRanges: {
          ...settings.variableScaleRanges,
          [variableName]: range,
        },
      },
    });
  },

  clearVariableScaleRange: (variableName) => {
    const settings = get().likertSettings;
    const newRanges = { ...settings.variableScaleRanges };
    delete newRanges[variableName];
    set({
      likertSettings: {
        ...settings,
        variableScaleRanges: newRanges,
      },
    });
  },

  getVariableScaleRange: (variableName) => {
    const settings = get().likertSettings;
    return settings.variableScaleRanges[variableName] || null;
  },

  // 응답자 특성 설정 액션
  setDemographicsSelectedVars: (vars) => set({ demographicsSelectedVars: vars }),

  toggleDemographicsVar: (varName) => {
    const current = get().demographicsSelectedVars;
    if (current === null) {
      // 자동 감지 상태에서 첫 토글 시, 해당 변수만 제외
      // 실제로는 자동 감지된 변수 목록에서 해당 변수를 제외해야 함
      // 여기서는 단순히 빈 배열로 시작하고 추가
      set({ demographicsSelectedVars: [varName] });
    } else if (current.includes(varName)) {
      set({ demographicsSelectedVars: current.filter((v) => v !== varName) });
    } else {
      set({ demographicsSelectedVars: [...current, varName] });
    }
  },

  setDemographicsCustomName: (varName, customName) => {
    const current = get().demographicsCustomNames;
    set({
      demographicsCustomNames: {
        ...current,
        [varName]: customName,
      },
    });
  },

  clearDemographicsCustomName: (varName) => {
    const current = get().demographicsCustomNames;
    const updated = { ...current };
    delete updated[varName];
    set({ demographicsCustomNames: updated });
  },

  setDemographicsSubgroupFilter: (filter) => set({ demographicsSubgroupFilter: filter }),

  resetDemographicsSettings: () =>
    set({
      demographicsSelectedVars: null,
      demographicsCustomNames: {},
      demographicsSubgroupFilter: null,
    }),

  // 피벗 테이블 액션
  setPivotRowVar: (varName) => set({ pivotRowVar: varName }),
  setPivotColVar: (varName) => set({ pivotColVar: varName }),
  setPivotDisplayMode: (mode) => set({ pivotDisplayMode: mode }),
  resetPivotSettings: () =>
    set({
      pivotRowVar: null,
      pivotColVar: null,
      pivotDisplayMode: 'both',
    }),

  // 세그먼트 분석 액션
  setSegmentVariable: (varName) => {
    if (varName === null) {
      set({ segmentVariable: null, segmentVisibleCategories: [] });
      return;
    }

    // 새 세그먼트 변수 선택 시 해당 변수의 모든 범주를 가져와서 visible로 설정
    const sampledDataset = get().sampledDataset;
    if (sampledDataset) {
      const variable = sampledDataset.variables.find((v) => v.name === varName);
      if (variable) {
        const categoriesSet = new Set<string>();
        variable.values.forEach((v) => {
          if (v !== null && v !== '' && v !== undefined) {
            categoriesSet.add(String(v));
          }
        });
        const categories = Array.from(categoriesSet);

        // 리커트 척도(모든 값이 숫자)인 경우 숫자 오름차순 정렬
        const isLikert = categories.length > 0 && categories.every((c) => {
          const num = parseFloat(c);
          return !isNaN(num) && isFinite(num);
        });
        if (isLikert) {
          categories.sort((a, b) => parseFloat(a) - parseFloat(b));
        }

        set({
          segmentVariable: varName,
          segmentVisibleCategories: categories,
        });
      }
    }
  },
  setSegmentVisibleCategories: (categories) => set({ segmentVisibleCategories: categories }),
  toggleSegmentCategory: (category) => {
    const current = get().segmentVisibleCategories;
    if (current.includes(category)) {
      set({ segmentVisibleCategories: current.filter((c) => c !== category) });
    } else {
      set({ segmentVisibleCategories: [...current, category] });
    }
  },
  resetSegmentSettings: () =>
    set({
      segmentVariable: null,
      segmentVisibleCategories: [],
    }),

  // 데이터 클리닝: 특정 값을 결측으로 변환
  convertValuesToMissing: (variableName, values) => {
    const dataset = get().dataset;
    const sampledDataset = get().sampledDataset;

    if (!dataset) return;

    const valuesToConvert = new Set(values.map(v => String(v)));

    // rows 업데이트 함수
    const updateRows = (rows: Record<string, string | number | null>[]) =>
      rows.map((row) => {
        const currentValue = row[variableName];
        if (currentValue !== null && valuesToConvert.has(String(currentValue))) {
          return { ...row, [variableName]: null };
        }
        return row;
      });

    // variables 업데이트 함수
    const updateVariables = (vars: Variable[], rows: Record<string, string | number | null>[]) =>
      vars.map((v) => {
        if (v.name === variableName) {
          const newValues = rows.map((row) => row[v.name]);
          const newMissingCount = newValues.filter(
            (val) => val === null || val === ''
          ).length;
          return {
            ...v,
            values: newValues,
            missingCount: newMissingCount,
          };
        }
        return v;
      });

    const newDatasetRows = updateRows(dataset.rows);
    const newDataset = {
      ...dataset,
      rows: newDatasetRows,
      variables: updateVariables(dataset.variables, newDatasetRows),
    };

    let newSampledDataset = sampledDataset;
    if (sampledDataset) {
      const newSampledRows = updateRows(sampledDataset.rows);
      newSampledDataset = {
        ...sampledDataset,
        rows: newSampledRows,
        variables: updateVariables(sampledDataset.variables, newSampledRows),
      };
    }

    set({
      dataset: newDataset,
      sampledDataset: newSampledDataset,
      analysisResult: null, // 결과 초기화 (데이터가 변경되었으므로)
    });
  },

  // 데이터 클리닝: 조건에 따라 행 필터링 (제외 또는 유지)
  filterRowsByCondition: (variableName, values, exclude) => {
    const dataset = get().dataset;
    const sampledDataset = get().sampledDataset;

    if (!dataset) return 0;

    const valuesToMatch = new Set(values.map(v => String(v)));

    // 행 필터링 함수
    const filterRows = (rows: Record<string, string | number | null>[]) => {
      if (exclude) {
        // exclude=true: 해당 값을 가진 행 제외
        return rows.filter((row) => {
          const currentValue = row[variableName];
          return currentValue === null || !valuesToMatch.has(String(currentValue));
        });
      } else {
        // exclude=false: 해당 값을 가진 행만 유지
        return rows.filter((row) => {
          const currentValue = row[variableName];
          return currentValue !== null && valuesToMatch.has(String(currentValue));
        });
      }
    };

    // variables 업데이트 함수
    const updateVariables = (vars: Variable[], rows: Record<string, string | number | null>[]) =>
      vars.map((v) => {
        const newValues = rows.map((row) => row[v.name]);
        const newMissingCount = newValues.filter(
          (val) => val === null || val === ''
        ).length;
        return {
          ...v,
          values: newValues,
          missingCount: newMissingCount,
        };
      });

    const newDatasetRows = filterRows(dataset.rows);
    const filteredCount = dataset.rows.length - newDatasetRows.length;

    const newDataset = {
      ...dataset,
      rows: newDatasetRows,
      variables: updateVariables(dataset.variables, newDatasetRows),
      totalRows: newDatasetRows.length,
    };

    let newSampledDataset = sampledDataset;
    if (sampledDataset) {
      const newSampledRows = filterRows(sampledDataset.rows);
      newSampledDataset = {
        ...sampledDataset,
        rows: newSampledRows,
        variables: updateVariables(sampledDataset.variables, newSampledRows),
        totalRows: newSampledRows.length,
      };
    }

    set({
      dataset: newDataset,
      sampledDataset: newSampledDataset,
      analysisResult: null, // 결과 초기화 (데이터가 변경되었으므로)
    });

    return filteredCount;
  },

  // 역코딩 토글
  toggleVariableReverseCoded: (variableName) => {
    const dataset = get().dataset;
    const sampledDataset = get().sampledDataset;

    if (!dataset) return;

    const updateVars = (vars: Variable[]) =>
      vars.map((v) =>
        v.name === variableName
          ? { ...v, isReverseCoded: !v.isReverseCoded }
          : v
      );

    set({
      dataset: { ...dataset, variables: updateVars(dataset.variables) },
      sampledDataset: sampledDataset
        ? { ...sampledDataset, variables: updateVars(sampledDataset.variables) }
        : null,
      analysisResult: null, // 역코딩 변경 시 결과 초기화
    });
  },

  // 역코딩 설정
  setVariableReverseCoded: (variableName, isReverseCoded) => {
    const dataset = get().dataset;
    const sampledDataset = get().sampledDataset;

    if (!dataset) return;

    const updateVars = (vars: Variable[]) =>
      vars.map((v) =>
        v.name === variableName ? { ...v, isReverseCoded } : v
      );

    set({
      dataset: { ...dataset, variables: updateVars(dataset.variables) },
      sampledDataset: sampledDataset
        ? { ...sampledDataset, variables: updateVars(sampledDataset.variables) }
        : null,
      analysisResult: null,
    });
  },
}));
