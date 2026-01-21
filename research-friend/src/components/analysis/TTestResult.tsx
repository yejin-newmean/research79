import { useState } from 'react';
import type { TTestResult as TTestResultType } from '../../types';
import { BoxPlot, calculateBoxPlotData } from '../charts';
import { generateTTestSentence } from '../../utils/interpretation';
import { ResultCard } from './ResultCard';
import { ChevronDown, ChevronUp, HelpCircle, CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

interface TTestResultProps {
  result: TTestResultType;
  group1Values: number[];
  group2Values: number[];
  isPreviewMode: boolean;
}

// 검정 방법 한글 이름
const TEST_METHOD_NAMES: Record<string, { name: string; description: string }> = {
  ttest: { name: 't-검정', description: '정규분포를 따르는 소표본(n<30)에 적합한 검정' },
  ztest: { name: 'z-검정', description: '정규분포를 따르고 표본이 충분(n≥30)할 때 사용하는 검정' },
  mannwhitney: { name: 'Mann-Whitney U 검정', description: '정규분포를 따르지 않을 때 사용하는 비모수 검정' },
};

export function TTestResult({
  result,
  group1Values,
  group2Values,
  isPreviewMode,
}: TTestResultProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [showTestMethodInfo, setShowTestMethodInfo] = useState(false);
  const isSignificant = result.pValue < 0.05;
  const boxPlotData = [
    calculateBoxPlotData(result.group1.name, group1Values),
    calculateBoxPlotData(result.group2.name, group2Values),
  ];

  // 검정 방법 정보
  const testMethod = result.testMethod || 'ttest';
  const testMethodInfo = TEST_METHOD_NAMES[testMethod];

  // 어느 그룹이 더 높은지 판단
  const higherGroup = result.group1.mean > result.group2.mean ? result.group1 : result.group2;
  const lowerGroup = result.group1.mean > result.group2.mean ? result.group2 : result.group1;
  const meanDiff = Math.abs(result.meanDifference);

  // 효과 크기 해석 (사용자 친화적)
  const getEffectSizeText = (d: number) => {
    const absD = Math.abs(d);
    if (absD >= 0.8) return { level: '큰', desc: '실질적으로 의미 있는 큰 차이예요' };
    if (absD >= 0.5) return { level: '중간', desc: '어느 정도 의미 있는 차이예요' };
    if (absD >= 0.2) return { level: '작은', desc: '작지만 관찰 가능한 차이예요' };
    return { level: '미미한', desc: '거의 차이가 없다고 볼 수 있어요' };
  };

  const effectSize = getEffectSizeText(result.cohenD);

  return (
    <ResultCard
      title="집단 간 차이 비교 결과"
      isPreviewMode={isPreviewMode}
    >
      {/* 검정 방법 선택 정보 */}
      {result.normalityInfo && (
        <div className="mb-4">
          <button
            onClick={() => setShowTestMethodInfo(!showTestMethodInfo)}
            className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-colors ${
              testMethod === 'mannwhitney'
                ? 'bg-amber-50 border-amber-200 hover:bg-amber-100'
                : testMethod === 'ztest'
                ? 'bg-green-50 border-green-200 hover:bg-green-100'
                : 'bg-blue-50 border-blue-200 hover:bg-blue-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <Info className={`w-4 h-4 ${
                testMethod === 'mannwhitney' ? 'text-amber-600' :
                testMethod === 'ztest' ? 'text-green-600' : 'text-blue-600'
              }`} />
              <span className="font-medium text-gray-800">
                사용된 검정: <strong>{testMethodInfo.name}</strong>
              </span>
              <span className="text-xs text-gray-500">
                ({testMethodInfo.description})
              </span>
            </div>
            <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${showTestMethodInfo ? 'rotate-180' : ''}`} />
          </button>

          {showTestMethodInfo && (
            <div className="mt-2 p-4 bg-white border rounded-lg shadow-sm">
              <h5 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                검정 방법 자동 선택 결과
              </h5>

              {/* 정규성 검정 결과 */}
              <div className="space-y-2 mb-3">
                <div className="text-sm text-gray-700 font-medium">정규성 검정 결과:</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className={`p-2 rounded text-sm ${
                    result.normalityInfo.group1Normal ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                  }`}>
                    <div className="flex items-center gap-1">
                      {result.normalityInfo.group1Normal ? (
                        <CheckCircle className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      <span className="font-medium">{result.group1.name}</span>
                    </div>
                    <div className="text-xs mt-1">
                      왜도: {result.normalityInfo.group1Skewness.toFixed(2)}, 첨도: {result.normalityInfo.group1Kurtosis.toFixed(2)}
                    </div>
                  </div>
                  <div className={`p-2 rounded text-sm ${
                    result.normalityInfo.group2Normal ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                  }`}>
                    <div className="flex items-center gap-1">
                      {result.normalityInfo.group2Normal ? (
                        <CheckCircle className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      <span className="font-medium">{result.group2.name}</span>
                    </div>
                    <div className="text-xs mt-1">
                      왜도: {result.normalityInfo.group2Skewness.toFixed(2)}, 첨도: {result.normalityInfo.group2Kurtosis.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* 선택 이유 */}
              <div className="p-3 bg-gray-50 rounded-lg text-sm">
                <span className="font-medium text-gray-700">선택 이유: </span>
                <span className="text-gray-600">{result.normalityInfo.reason}</span>
              </div>

              {/* 검정 방법 선택 기준 설명 */}
              <div className="mt-3 p-3 bg-blue-50 rounded-lg text-xs text-blue-800">
                <div className="font-medium mb-1">📊 검정 방법 선택 기준</div>
                <ul className="space-y-1">
                  <li>• <strong>비정규</strong> → Mann-Whitney U 검정 (비모수)</li>
                  <li>• <strong>정규 + n≥30</strong> → z-검정 (중심극한정리)</li>
                  <li>• <strong>정규 + n&lt;30</strong> → t-검정 (소표본)</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 집단 불균형 경고 */}
      {(() => {
        const n1 = result.group1.n;
        const n2 = result.group2.n;
        const ratio = Math.max(n1, n2) / Math.min(n1, n2);
        const minN = Math.min(n1, n2);

        // 비율이 2:1 이상이거나 한 집단이 10명 미만일 때 경고
        if (ratio >= 2 || minN < 10) {
          return (
            <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-amber-800">집단 크기 주의</div>
                  <p className="text-sm text-amber-700 mt-1">
                    {minN < 10 && (
                      <>한 집단의 표본 크기가 {minN}명으로 매우 작습니다. </>
                    )}
                    {ratio >= 2 && (
                      <>두 집단의 크기 비율이 {ratio.toFixed(1)}:1로 불균형합니다. </>
                    )}
                  </p>
                  <p className="text-xs text-amber-600 mt-1">
                    집단 크기가 불균형하면 검정력이 낮아지고 결과 해석에 주의가 필요합니다.
                  </p>
                </div>
              </div>
            </div>
          );
        }
        return null;
      })()}

      {/* 핵심 결과 - 쉬운 언어로 */}
      <div className={`
        rounded-xl p-6 mb-6
        ${isSignificant ? 'bg-green-50 border-2 border-green-200' : 'bg-gray-50 border-2 border-gray-200'}
      `}>
        <div className="flex items-start gap-4">
          {isSignificant ? (
            <CheckCircle className="w-8 h-8 text-green-600 flex-shrink-0" />
          ) : (
            <XCircle className="w-8 h-8 text-gray-400 flex-shrink-0" />
          )}
          <div className="flex-1">
            <h3 className={`text-xl font-bold mb-2 ${isSignificant ? 'text-green-900' : 'text-gray-700'}`}>
              {isSignificant
                ? '두 집단 간에 차이가 있어요!'
                : '두 집단 간에 유의미한 차이가 없어요'
              }
            </h3>
            <p className={`text-base ${isSignificant ? 'text-green-800' : 'text-gray-600'}`}>
              {isSignificant ? (
                <>
                  <strong>'{higherGroup.name}'</strong> 집단이{' '}
                  <strong>'{lowerGroup.name}'</strong> 집단보다{' '}
                  <strong>'{result.testVariable}'</strong> 값이 평균{' '}
                  <strong>{meanDiff.toFixed(2)}</strong> 더 높아요.
                </>
              ) : (
                <>
                  '{result.group1.name}'과 '{result.group2.name}' 사이에{' '}
                  '{result.testVariable}'의 통계적으로 유의미한 차이는 발견되지 않았어요.
                </>
              )}
            </p>
            {isSignificant && (
              <p className="text-sm text-green-700 mt-2">
                💡 이 차이는 우연이 아니라 실제로 두 집단이 다르기 때문일 가능성이 높아요.
                ({effectSize.level} 효과 크기 - {effectSize.desc})
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 그룹별 비교 카드 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* 그룹 통계 */}
        <div className="space-y-4">
          <h4 className="font-semibold text-gray-800">집단별 통계</h4>

          <div className="grid grid-cols-2 gap-4">
            {/* 그룹 1 */}
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
              <div className="text-sm font-medium text-blue-600 mb-2">
                {result.group1.name}
              </div>
              <div className="text-2xl font-bold text-blue-900 mb-1">
                {result.group1.mean.toFixed(2)}
              </div>
              <div className="text-xs text-blue-600">평균값</div>
              <div className="mt-3 pt-3 border-t border-blue-200">
                <div className="flex justify-between text-xs text-blue-700">
                  <span>표준편차</span>
                  <span className="font-medium">{result.group1.sd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-blue-700 mt-1">
                  <span>응답 수</span>
                  <span className="font-medium">{result.group1.n}명</span>
                </div>
              </div>
            </div>

            {/* 그룹 2 */}
            <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
              <div className="text-sm font-medium text-purple-600 mb-2">
                {result.group2.name}
              </div>
              <div className="text-2xl font-bold text-purple-900 mb-1">
                {result.group2.mean.toFixed(2)}
              </div>
              <div className="text-xs text-purple-600">평균값</div>
              <div className="mt-3 pt-3 border-t border-purple-200">
                <div className="flex justify-between text-xs text-purple-700">
                  <span>표준편차</span>
                  <span className="font-medium">{result.group2.sd.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-purple-700 mt-1">
                  <span>응답 수</span>
                  <span className="font-medium">{result.group2.n}명</span>
                </div>
              </div>
            </div>
          </div>

          {/* 차이 요약 */}
          <div className="bg-gray-100 rounded-lg p-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">평균 차이</span>
              <span className="font-bold text-gray-900">{result.meanDifference.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* 박스플롯 */}
        <div>
          <h4 className="font-semibold text-gray-800 mb-4">분포 비교</h4>
          <BoxPlot data={boxPlotData} yLabel={result.testVariable} />
          <p className="text-xs text-gray-500 mt-2 text-center">
            박스 안의 선은 중앙값, 박스는 25%~75% 범위를 나타내요
          </p>
        </div>
      </div>

      {/* 상세 통계 (접히는 섹션) */}
      <div className="border rounded-lg overflow-hidden">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="w-full px-4 py-3 bg-gray-50 flex items-center justify-between hover:bg-gray-100 transition-colors"
        >
          <span className="font-medium text-gray-700">상세 통계 보기</span>
          {showDetails ? (
            <ChevronUp className="w-5 h-5 text-gray-500" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-500" />
          )}
        </button>

        {showDetails && (
          <div className="p-4 space-y-4">
            {/* 검정 통계량 */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h5 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
                통계 검정 결과
                <span className="inline-flex items-center" title={`${testMethodInfo.name}의 상세 결과입니다`}>
                  <HelpCircle className="w-4 h-4 text-gray-400" />
                </span>
              </h5>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-lg p-3 border">
                  <div className="text-xs text-gray-500 mb-1">
                    {testMethod === 'mannwhitney' ? 'U 통계량' :
                     testMethod === 'ztest' ? 'z 통계량' : 't 통계량'}
                  </div>
                  <div className="text-lg font-mono font-medium">
                    {testMethod === 'mannwhitney' ? (
                      <>U = {result.uStatistic?.toFixed(1)}, z = {result.tStatistic.toFixed(3)}</>
                    ) : testMethod === 'ztest' ? (
                      <>z = {result.tStatistic.toFixed(3)}</>
                    ) : (
                      <>t({result.df.toFixed(0)}) = {result.tStatistic.toFixed(3)}</>
                    )}
                  </div>
                </div>
                <div className={`rounded-lg p-3 border ${isSignificant ? 'bg-green-50 border-green-200' : 'bg-white'}`}>
                  <div className="text-xs text-gray-500 mb-1">p값 (유의확률)</div>
                  <div className={`text-lg font-mono font-medium ${isSignificant ? 'text-green-700' : ''}`}>
                    {result.pValue < 0.001 ? 'p < .001' : `p = ${result.pValue.toFixed(3)}`}
                    {result.pValue < 0.001 && ' ***'}
                    {result.pValue >= 0.001 && result.pValue < 0.01 && ' **'}
                    {result.pValue >= 0.01 && result.pValue < 0.05 && ' *'}
                  </div>
                </div>
              </div>

              {/* Mann-Whitney U 검정인 경우 순위 합 표시 */}
              {testMethod === 'mannwhitney' && result.group1.sumRank && result.group2.sumRank && (
                <div className="mt-3 grid grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-3 border">
                    <div className="text-xs text-gray-500 mb-1">{result.group1.name} 순위 합</div>
                    <div className="text-lg font-mono font-medium">R₁ = {result.group1.sumRank.toFixed(1)}</div>
                  </div>
                  <div className="bg-white rounded-lg p-3 border">
                    <div className="text-xs text-gray-500 mb-1">{result.group2.name} 순위 합</div>
                    <div className="text-lg font-mono font-medium">R₂ = {result.group2.sumRank.toFixed(1)}</div>
                  </div>
                </div>
              )}

              <div className="mt-3 bg-white rounded-lg p-3 border">
                <div className="text-xs text-gray-500 mb-1">Cohen's d (효과 크기)</div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-mono font-medium">{result.cohenD.toFixed(3)}</span>
                  <span className={`text-sm px-2 py-1 rounded ${
                    Math.abs(result.cohenD) >= 0.8 ? 'bg-red-100 text-red-700' :
                    Math.abs(result.cohenD) >= 0.5 ? 'bg-orange-100 text-orange-700' :
                    Math.abs(result.cohenD) >= 0.2 ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {effectSize.level} 효과
                  </span>
                </div>
              </div>
            </div>

            {/* 용어 설명 */}
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              <h5 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                이 숫자들은 무슨 의미인가요?
              </h5>
              <ul className="text-sm text-blue-800 space-y-2">
                <li>
                  <strong>p값</strong>: 0.05보다 작으면 '통계적으로 유의미한 차이가 있다'고 해요.
                  우연히 이런 차이가 나올 확률이 5% 미만이라는 뜻이에요.
                </li>
                <li>
                  <strong>효과 크기</strong>: 차이가 얼마나 큰지 나타내요.
                  0.2 이상이면 작은 효과, 0.5 이상이면 중간, 0.8 이상이면 큰 효과예요.
                </li>
                <li>
                  <strong>t 통계량</strong>: 두 집단의 평균 차이를 표준오차로 나눈 값이에요.
                  절대값이 클수록 차이가 뚜렷해요.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* 논문용 문장 */}
      <div className="mt-6 p-4 bg-gray-100 rounded-lg">
        <h4 className="font-medium text-gray-800 mb-2">📝 논문에 이렇게 쓸 수 있어요</h4>
        <p className="text-gray-700 text-sm font-mono bg-white p-3 rounded border">
          {generateTTestSentence(result)}
        </p>
      </div>
    </ResultCard>
  );
}
