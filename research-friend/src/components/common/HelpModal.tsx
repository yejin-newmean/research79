import { X, Upload, BarChart3, GitCompare, Users, TrendingUp, Layers } from 'lucide-react';
import { useStore } from '../../store/useStore';

export function HelpModal() {
  const showHelpModal = useStore((state) => state.showHelpModal);
  const setShowHelpModal = useStore((state) => state.setShowHelpModal);

  if (!showHelpModal) return null;

  const steps = [
    {
      icon: <Upload className="w-5 h-5" />,
      title: '1. 파일 업로드',
      description: 'CSV 또는 Excel 파일을 업로드하세요. 설문 응답 데이터가 담긴 파일이면 됩니다.',
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      title: '2. 변수 확인',
      description: '각 변수(문항)의 타입을 확인하세요. 범주형, 연속형, 텍스트로 구분됩니다.',
    },
    {
      icon: <Users className="w-5 h-5" />,
      title: '3. 분석 선택',
      description: '원하는 분석 방법을 선택하고 분석할 변수를 체크하세요.',
    },
    {
      icon: <TrendingUp className="w-5 h-5" />,
      title: '4. 결과 확인',
      description: '분석 결과와 해석, 논문용 문장을 확인하고 복사하세요.',
    },
  ];

  const analysisGuides = [
    {
      icon: <BarChart3 className="w-4 h-4" />,
      name: '기술통계',
      when: '데이터의 전반적인 특성을 알고 싶을 때',
      variables: '연속형 또는 범주형 변수',
    },
    {
      icon: <GitCompare className="w-4 h-4" />,
      name: '상관분석',
      when: '두 변수 간의 관계를 알고 싶을 때',
      variables: '연속형 변수 2개 이상',
    },
    {
      icon: <Users className="w-4 h-4" />,
      name: 't-test',
      when: '두 그룹의 평균을 비교하고 싶을 때',
      variables: '범주형 변수(2그룹) + 연속형 변수',
    },
    {
      icon: <Layers className="w-4 h-4" />,
      name: 'ANOVA',
      when: '세 그룹 이상의 평균을 비교하고 싶을 때',
      variables: '범주형 변수(3그룹+) + 연속형 변수',
    },
    {
      icon: <TrendingUp className="w-4 h-4" />,
      name: '회귀분석',
      when: '한 변수가 다른 변수에 미치는 영향을 알고 싶을 때',
      variables: '연속형 변수 2개 이상 (종속+독립)',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 배경 오버레이 */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => setShowHelpModal(false)}
      />

      {/* 모달 */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden">
        {/* 헤더 */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">도움말</h2>
          <button
            onClick={() => setShowHelpModal(false)}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* 본문 */}
        <div className="px-6 py-6 overflow-y-auto max-h-[calc(80vh-80px)]">
          {/* 사용 방법 */}
          <section className="mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">사용 방법</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {steps.map((step, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-50 rounded-xl"
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 mb-3">
                    {step.icon}
                  </div>
                  <h4 className="font-medium text-gray-900 mb-1">{step.title}</h4>
                  <p className="text-sm text-gray-600">{step.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 분석 방법 가이드 */}
          <section>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">어떤 분석을 선택해야 할까요?</h3>
            <div className="space-y-3">
              {analysisGuides.map((guide, index) => (
                <div
                  key={index}
                  className="p-4 border border-gray-200 rounded-xl"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600">
                      {guide.icon}
                    </div>
                    <h4 className="font-medium text-gray-900">{guide.name}</h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-500">언제 사용? </span>
                      <span className="text-gray-700">{guide.when}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">필요한 변수: </span>
                      <span className="text-gray-700">{guide.variables}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 변수 타입 설명 */}
          <section className="mt-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">변수 타입이란?</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                  범주형
                </span>
                <p className="text-sm text-gray-600">
                  성별, 연령대, 학년 등 구분되는 그룹을 나타내는 변수예요.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                  연속형
                </span>
                <p className="text-sm text-gray-600">
                  점수, 리커트 척도(1-5점) 등 연속적인 숫자 값을 가진 변수예요.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                  텍스트
                </span>
                <p className="text-sm text-gray-600">
                  주관식 응답 등 자유 텍스트 형태의 변수예요. 통계 분석에는 사용되지 않아요.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
