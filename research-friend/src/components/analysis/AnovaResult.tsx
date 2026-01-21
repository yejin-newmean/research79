import { useState } from 'react';
import type { AnovaResult as AnovaResultType } from '../../types';
import { BoxPlot, calculateBoxPlotData } from '../charts';
import { generateAnovaSentence } from '../../utils/interpretation';
import { ResultCard } from './ResultCard';
import { Check, X, ChevronDown, ChevronUp, HelpCircle, CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

// 검정 방법 한글 이름
const TEST_METHOD_NAMES: Record<string, { name: string; description: string }> = {
  anova: { name: 'ANOVA', description: '정규분포를 따르는 집단 비교에 적합한 검정' },
  kruskalWallis: { name: 'Kruskal-Wallis H 검정', description: '정규분포를 따르지 않을 때 사용하는 비모수 검정' },
};

interface AnovaResultProps {
  result: AnovaResultType;
  groupValues: { name: string; values: number[] }[];
  isPreviewMode: boolean;
}

export function AnovaResult({
  result,
  groupValues,
  isPreviewMode,
}: AnovaResultProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [showTestMethodInfo, setShowTestMethodInfo] = useState(false);
  const isSignificant = result.pValue < 0.05;
  const boxPlotData = groupValues.map((g) =>
    calculateBoxPlotData(g.name, g.values)
  );

  // 검정 방법 정보
  const testMethod = result.testMethod || 'anova';
  const testMethodInfo = TEST_METHOD_NAMES[testMethod];

  // 가장 높은/낮은 그룹 찾기
  const sortedGroups = [...result.groups].sort((a, b) => b.mean - a.mean);
  const highestGroup = sortedGroups[0];
  const lowestGroup = sortedGroups[sortedGroups.length - 1];

  // 효과 크기 해석 (사용자 친화적)
  const getEffectSizeText = (eta: number) => {
    if (eta >= 0.14) return { level: '큰', desc: '집단 간 차이가 실질적으로 큰 편이에요' };
    if (eta >= 0.06) return { level: '중간', desc: '집단 간 어느 정도 의미있는 차이가 있어요' };
    if (eta >= 0.01) return { level: '작은', desc: '집단 간 작은 차이가 있어요' };
    return { level: '미미한', desc: '집단 간 차이가 거의 없어요' };
  };

  const effectSize = getEffectSizeText(result.etaSquared);

  // 유의한 사후검정 결과만 필터링
  const significantPostHoc = result.postHoc.filter((p) => p.significant);

  // 그룹 색상
  const groupColors = [
    { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-700', badge: 'bg-blue-100' },
    { bg: 'bg-purple-50', border: 'border-purple-100', text: 'text-purple-700', badge: 'bg-purple-100' },
    { bg: 'bg-pink-50', border: 'border-pink-100', text: 'text-pink-700', badge: 'bg-pink-100' },
    { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700', badge: 'bg-amber-100' },
    { bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700', badge: 'bg-emerald-100' },
    { bg: 'bg-cyan-50', border: 'border-cyan-100', text: 'text-cyan-700', badge: 'bg-cyan-100' },
  ];

  return (
    <ResultCard title="다중 집단 비교 결과" isPreviewMode={isPreviewMode}>
      {/* 검정 방법 선택 정보 */}
      {result.normalityInfo && (
        <div className="mb-4">
          <button
            onClick={() => setShowTestMethodInfo(!showTestMethodInfo)}
            className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-colors ${
              testMethod === 'kruskalWallis'
                ? 'bg-amber-50 border-amber-200 hover:bg-amber-100'
                : 'bg-blue-50 border-blue-200 hover:bg-blue-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <Info className={`w-4 h-4 ${
                testMethod === 'kruskalWallis' ? 'text-amber-600' : 'text-blue-600'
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
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {result.normalityInfo.groupNormality.map((g) => (
                    <div
                      key={g.name}
                      className={`p-2 rounded text-sm ${
                        g.normal ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {g.normal ? (
                          <CheckCircle className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span className="font-medium truncate">{g.name}</span>
                      </div>
                      <div className="text-xs mt-1">
                        왜도: {g.skewness.toFixed(2)}, 첨도: {g.kurtosis.toFixed(2)}
                      </div>
                    </div>
                  ))}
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
                  <li>• <strong>일부 집단이 비정규</strong> → Kruskal-Wallis H 검정 (비모수)</li>
                  <li>• <strong>모든 집단이 정규</strong> → ANOVA (모수)</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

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
                ? '집단 간에 차이가 있어요!'
                : '집단 간에 유의미한 차이가 없어요'
              }
            </h3>
            <p className={`text-base ${isSignificant ? 'text-green-800' : 'text-gray-600'}`}>
              {isSignificant ? (
                <>
                  {result.groups.length}개 집단 중 <strong>'{highestGroup.name}'</strong>이(가)
                  가장 높고 (평균 {highestGroup.mean.toFixed(2)}), <strong>'{lowestGroup.name}'</strong>이(가)
                  가장 낮아요 (평균 {lowestGroup.mean.toFixed(2)}).
                </>
              ) : (
                <>
                  {result.groups.length}개 집단 사이에 '{result.testVariable}'의
                  통계적으로 유의미한 차이는 발견되지 않았어요.
                </>
              )}
            </p>
            {isSignificant && (
              <p className="text-sm text-green-700 mt-2">
                💡 이 차이는 우연이 아니라 실제로 집단이 다르기 때문일 가능성이 높아요.
                ({effectSize.level} 효과 크기)
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 집단별 평균 비교 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div>
          <h4 className="font-semibold text-gray-800 mb-4">집단별 평균 (높은 순)</h4>
          <div className="space-y-2">
            {sortedGroups.map((group, index) => {
              const color = groupColors[index % groupColors.length];
              return (
                <div
                  key={group.name}
                  className={`flex items-center justify-between p-3 rounded-lg ${color.bg} border ${color.border}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-lg font-bold ${color.text}`}>
                      {index + 1}위
                    </span>
                    <span className="font-medium text-gray-900">{group.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${color.badge} ${color.text}`}>
                      n={group.n}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-900">{group.mean.toFixed(2)}</div>
                    <div className="text-xs text-gray-500">±{group.sd.toFixed(2)}</div>
                  </div>
                </div>
              );
            })}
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

      {/* 사후검정 결과 - 쉬운 설명 */}
      {isSignificant && result.postHoc.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
            <HelpCircle className="w-5 h-5" />
            어떤 집단끼리 차이가 있나요?
          </h4>

          {significantPostHoc.length > 0 ? (
            <div className="space-y-2">
              {significantPostHoc.map((comparison, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-green-600" />
                  <span className="text-blue-800">
                    <strong>{comparison.group1}</strong>과 <strong>{comparison.group2}</strong> 사이에
                    유의미한 차이가 있어요 (차이: {comparison.meanDiff > 0 ? '+' : ''}{comparison.meanDiff.toFixed(2)})
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-blue-700">
              전체적으로는 차이가 있지만, 개별 집단 간 비교에서는 명확한 차이가 나타나지 않았어요.
            </p>
          )}
        </div>
      )}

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
              <h5 className="font-medium text-gray-800 mb-3">통계 검정 결과</h5>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-lg p-3 border">
                  <div className="text-xs text-gray-500 mb-1">
                    {testMethod === 'kruskalWallis' ? 'H 통계량' : 'F 통계량'}
                  </div>
                  <div className="text-lg font-mono font-medium">
                    {testMethod === 'kruskalWallis' ? (
                      <>H({result.dfBetween}) = {result.fStatistic.toFixed(3)}</>
                    ) : (
                      <>F({result.dfBetween}, {result.dfWithin}) = {result.fStatistic.toFixed(3)}</>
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

              <div className="mt-3 bg-white rounded-lg p-3 border">
                <div className="text-xs text-gray-500 mb-1">η² (에타제곱, 효과 크기)</div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-mono font-medium">{result.etaSquared.toFixed(3)}</span>
                  <span className={`text-sm px-2 py-1 rounded ${
                    result.etaSquared >= 0.14 ? 'bg-red-100 text-red-700' :
                    result.etaSquared >= 0.06 ? 'bg-orange-100 text-orange-700' :
                    result.etaSquared >= 0.01 ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {effectSize.level} 효과
                  </span>
                </div>
              </div>
            </div>

            {/* 전체 사후검정 테이블 */}
            {result.postHoc.length > 0 && (
              <div>
                <h5 className="font-medium text-gray-800 mb-2">
                  사후검정 상세 ({testMethod === 'kruskalWallis' ? 'Dunn\'s test' : 'Tukey HSD'})
                </h5>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-3 py-2 text-left">비교</th>
                        <th className="px-3 py-2 text-right">평균 차이</th>
                        <th className="px-3 py-2 text-right">p값</th>
                        <th className="px-3 py-2 text-center">결과</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.postHoc.map((comparison, index) => (
                        <tr key={index} className="border-b border-gray-100">
                          <td className="px-3 py-2 font-medium">
                            {comparison.group1} vs {comparison.group2}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {comparison.meanDiff > 0 ? '+' : ''}{comparison.meanDiff.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono">
                            {comparison.pValue < 0.001 ? '< .001' : comparison.pValue.toFixed(3)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            {comparison.significant ? (
                              <span className="inline-flex items-center gap-1 text-green-600 text-xs font-medium">
                                <Check className="w-3 h-3" />
                                차이 있음
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-gray-400 text-xs">
                                <X className="w-3 h-3" />
                                차이 없음
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 용어 설명 */}
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              <h5 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                이 숫자들은 무슨 의미인가요?
              </h5>
              <ul className="text-sm text-blue-800 space-y-2">
                <li>
                  <strong>p값</strong>: 0.05보다 작으면 집단 간 차이가 통계적으로 유의미해요.
                </li>
                <li>
                  <strong>η² (에타제곱)</strong>: 차이의 크기를 나타내요. 0.01 이상이면 작은 효과,
                  0.06 이상이면 중간, 0.14 이상이면 큰 효과예요.
                </li>
                <li>
                  <strong>사후검정</strong>: 전체적인 차이가 있다면, 어떤 집단끼리 차이가 있는지 알려줘요.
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
          {generateAnovaSentence(result)}
        </p>
      </div>
    </ResultCard>
  );
}
