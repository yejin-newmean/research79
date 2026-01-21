import { BarChart3, GitCompare, TrendingUp, Users, Layers, UserCircle, Grid3X3, Database } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { AnalysisType } from '../../types';

const ANALYSIS_OPTIONS: {
  type: AnalysisType;
  name: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    type: 'dataOverview',
    name: '데이터 탐색',
    description: '데이터 품질, 결측치, 이상치 확인',
    icon: <Database className="w-4 h-4" />,
  },
  {
    type: 'demographics',
    name: '응답자 특성',
    description: '인구통계학적 정보 요약',
    icon: <UserCircle className="w-4 h-4" />,
  },
  {
    type: 'descriptive',
    name: '기술통계',
    description: '평균, 표준편차 등',
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    type: 'correlation',
    name: '상관분석',
    description: '변수 간 관계',
    icon: <GitCompare className="w-4 h-4" />,
  },
  {
    type: 'ttest',
    name: '집단 비교',
    description: '두 집단 차이',
    icon: <Users className="w-4 h-4" />,
  },
  {
    type: 'anova',
    name: '다중 집단 비교',
    description: '세 집단 이상 비교',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    type: 'chisquare',
    name: '범주 관련성',
    description: '범주형 변수 간 관련성',
    icon: <Grid3X3 className="w-4 h-4" />,
  },
  {
    type: 'regression',
    name: '회귀분석',
    description: '변수 간 영향력',
    icon: <TrendingUp className="w-4 h-4" />,
  },
];

export function AnalysisNav() {
  const currentAnalysis = useStore((state) => state.currentAnalysis);
  const setCurrentAnalysis = useStore((state) => state.setCurrentAnalysis);

  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-2">
      <div className="flex items-center gap-1 overflow-x-auto">
        <span className="text-xs font-medium text-gray-500 mr-2 flex-shrink-0">분석:</span>
        {ANALYSIS_OPTIONS.map((option) => {
          const isSelected = currentAnalysis === option.type;

          return (
            <button
              key={option.type}
              onClick={() => setCurrentAnalysis(option.type)}
              className={`
                flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap
                transition-all flex-shrink-0
                ${isSelected
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
                }
              `}
              title={option.description}
            >
              <span className={isSelected ? 'text-white' : 'text-gray-400'}>
                {option.icon}
              </span>
              <span className="font-medium">{option.name}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
