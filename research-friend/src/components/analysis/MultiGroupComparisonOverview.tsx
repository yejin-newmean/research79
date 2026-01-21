import { useMemo, useState } from 'react';
import { CheckCircle, XCircle, ChevronRight, Layers, BarChart3, ArrowUpDown } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { oneWayAnova } from '../../utils/statistics';
import type { Variable, AnovaResult } from '../../types';

interface SignificantResult {
  groupVar: Variable;
  testVar: Variable;
  result: AnovaResult;
}

export function MultiGroupComparisonOverview() {
  const sampledDataset = useStore((state) => state.sampledDataset);
  const setSelectedVariables = useStore((state) => state.setSelectedVariables);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  // 모든 가능한 조합 분석
  const analysisResults = useMemo(() => {
    if (!sampledDataset) return { significant: [], notSignificant: [] };

    // 집단 변수 (3개 이상 그룹인 범주형)
    const groupVars = sampledDataset.variables.filter((v) => {
      if (v.isMetadata || v.type !== 'categorical' || v.numericValues) return false;
      const uniqueGroups = new Set(
        v.values.filter((val) => val !== null && val !== '')
      );
      return uniqueGroups.size >= 3;
    });

    // 비교 변수 (등간/비율 척도)
    const testVars = sampledDataset.variables.filter((v) => {
      if (v.isMetadata) return false;
      return v.measurementLevel === 'interval' || v.measurementLevel === 'ratio';
    });

    const significant: SignificantResult[] = [];
    const notSignificant: SignificantResult[] = [];

    // 모든 조합 분석
    for (const groupVar of groupVars) {
      for (const testVar of testVars) {
        try {
          // 그룹별 값 분리
          const groups = new Map<string, number[]>();
          const testValues = testVar.numericValues ?? testVar.values;
          const minLen = Math.min(groupVar.values.length, testValues.length);

          for (let i = 0; i < minLen; i++) {
            const groupKey = String(groupVar.values[i]);
            const value = testValues[i];
            if (groupKey && groupKey !== '' && typeof value === 'number') {
              if (!groups.has(groupKey)) groups.set(groupKey, []);
              groups.get(groupKey)!.push(value);
            }
          }

          // 3개 이상의 그룹이 있어야 하고, 각 그룹에 최소 2개의 데이터가 있어야 함
          if (groups.size < 3) continue;
          const validGroups = Array.from(groups.entries()).filter(([_, values]) => values.length >= 2);
          if (validGroups.length < 3) continue;

          const groupData = validGroups.map(([name, values]) => ({ name, values }));
          const result = oneWayAnova(groupData, groupVar.name, testVar.name);

          const item: SignificantResult = {
            groupVar,
            testVar,
            result,
          };

          if (result.pValue < 0.05) {
            significant.push(item);
          } else {
            notSignificant.push(item);
          }
        } catch (e) {
          // 분석 실패 시 무시
        }
      }
    }

    // 유의미한 결과는 효과 크기(eta squared) 기준 정렬
    significant.sort((a, b) => {
      // 먼저 효과 크기로 정렬 (큰 것이 먼저)
      const effectDiff = b.result.etaSquared - a.result.etaSquared;
      if (Math.abs(effectDiff) > 0.01) return effectDiff;
      // 효과 크기가 비슷하면 p값으로 정렬
      return a.result.pValue - b.result.pValue;
    });

    return { significant, notSignificant };
  }, [sampledDataset]);

  // 상세 분석으로 이동
  const handleViewDetail = (groupVarName: string, testVarName: string) => {
    setSelectedVariables([groupVarName, testVarName]);
  };

  // 효과 크기 라벨 (eta squared)
  const getEffectLabel = (eta: number) => {
    if (eta >= 0.14) return { text: '큰 차이', color: 'text-red-600 bg-red-50' };
    if (eta >= 0.06) return { text: '중간 차이', color: 'text-orange-600 bg-orange-50' };
    if (eta >= 0.01) return { text: '작은 차이', color: 'text-yellow-600 bg-yellow-50' };
    return { text: '미미한 차이', color: 'text-gray-500 bg-gray-50' };
  };

  if (!sampledDataset) return null;

  const { significant, notSignificant } = analysisResults;
  const totalAnalyzed = significant.length + notSignificant.length;

  return (
    <div className="space-y-6">
      {/* 요약 헤더 */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-100">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          다중 집단 비교 자동 탐색 결과
        </h2>
        <p className="text-gray-600 mb-4">
          3개 이상 그룹으로 나뉜 모든 변수 조합을 자동으로 분석했어요.
        </p>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="font-semibold text-green-700">{significant.length}개</span>
            <span className="text-gray-500 text-sm">유의미한 차이</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
            <XCircle className="w-5 h-5 text-gray-400" />
            <span className="font-semibold text-gray-600">{notSignificant.length}개</span>
            <span className="text-gray-500 text-sm">차이 없음</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
            <BarChart3 className="w-5 h-5 text-indigo-500" />
            <span className="font-semibold text-indigo-700">{totalAnalyzed}개</span>
            <span className="text-gray-500 text-sm">총 분석</span>
          </div>
        </div>
      </div>

      {/* 유의미한 결과가 없는 경우 */}
      {significant.length === 0 && totalAnalyzed > 0 && (
        <div className="bg-gray-50 rounded-xl p-8 text-center border border-gray-200">
          <XCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            유의미한 집단 차이가 발견되지 않았어요
          </h3>
          <p className="text-gray-500">
            {totalAnalyzed}개의 조합을 분석했지만, p &lt; 0.05인 결과가 없어요.
          </p>
        </div>
      )}

      {/* 분석 가능한 조합이 없는 경우 */}
      {totalAnalyzed === 0 && (
        <div className="bg-amber-50 rounded-xl p-8 text-center border border-amber-200">
          <Layers className="w-12 h-12 text-amber-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-amber-700 mb-2">
            분석 가능한 조합이 없어요
          </h3>
          <p className="text-amber-600 text-sm">
            다중 집단 비교를 하려면 3개 이상 그룹으로 나뉜 범주형 변수와<br />
            비교할 수치형 변수(등간/비율 척도)가 필요해요.
          </p>
        </div>
      )}

      {/* 유의미한 결과 목록 */}
      {significant.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            유의미한 차이가 발견된 조합
          </h3>
          <div className="grid gap-3">
            {significant.map((item, index) => {
              const effect = getEffectLabel(item.result.etaSquared);
              const isExpanded = expandedCard === `${item.groupVar.name}-${item.testVar.name}`;

              // 그룹 평균 정렬
              const sortedGroups = [...item.result.groups].sort((a, b) => b.mean - a.mean);
              const highestGroup = sortedGroups[0];
              const lowestGroup = sortedGroups[sortedGroups.length - 1];

              // 유의미한 사후검정 개수
              const significantPostHoc = item.result.postHoc.filter(p => p.significant).length;

              return (
                <div
                  key={`${item.groupVar.name}-${item.testVar.name}`}
                  className="bg-white rounded-lg border-2 border-green-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div
                    className="p-4 cursor-pointer"
                    onClick={() => setExpandedCard(isExpanded ? null : `${item.groupVar.name}-${item.testVar.name}`)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-0.5 rounded">
                            #{index + 1}
                          </span>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded ${effect.color}`}>
                            {effect.text}
                          </span>
                          <span className="text-xs text-gray-400">
                            p = {item.result.pValue < 0.001 ? '< .001' : item.result.pValue.toFixed(3)}
                          </span>
                          <span className="text-xs text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded">
                            {item.result.groups.length}개 집단
                          </span>
                        </div>
                        <h4 className="font-semibold text-gray-900 mb-1">
                          {item.groupVar.name}에 따른 {item.testVar.name} 차이
                        </h4>
                        <p className="text-sm text-gray-600">
                          <strong className="text-blue-600">'{highestGroup.name}'</strong>이(가) 가장 높고
                          (M={highestGroup.mean.toFixed(2)}),
                          <strong className="text-red-600"> '{lowestGroup.name}'</strong>이(가) 가장 낮음
                          (M={lowestGroup.mean.toFixed(2)})
                        </p>
                        {significantPostHoc > 0 && (
                          <p className="text-xs text-green-600 mt-1">
                            ✓ {significantPostHoc}개의 집단 간 유의미한 차이 발견
                          </p>
                        )}
                      </div>
                      <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </div>
                  </div>

                  {/* 확장 시 상세 정보 */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-0 border-t border-gray-100">
                      {/* 집단별 평균 (순위) */}
                      <div className="mt-3 space-y-2">
                        <div className="text-xs font-medium text-gray-500 flex items-center gap-1">
                          <ArrowUpDown className="w-3 h-3" />
                          집단별 평균 (높은 순)
                        </div>
                        {sortedGroups.map((group, idx) => {
                          const colors = [
                            'bg-blue-50 border-blue-200 text-blue-700',
                            'bg-indigo-50 border-indigo-200 text-indigo-700',
                            'bg-purple-50 border-purple-200 text-purple-700',
                            'bg-pink-50 border-pink-200 text-pink-700',
                            'bg-amber-50 border-amber-200 text-amber-700',
                          ];
                          const color = colors[idx % colors.length];

                          return (
                            <div
                              key={group.name}
                              className={`flex items-center justify-between p-2 rounded border ${color}`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm">{idx + 1}위</span>
                                <span className="text-sm">{group.name}</span>
                                <span className="text-xs opacity-70">n={group.n}</span>
                              </div>
                              <div className="text-right">
                                <span className="font-mono font-semibold text-sm">
                                  {group.mean.toFixed(2)}
                                </span>
                                <span className="text-xs opacity-70 ml-1">
                                  ±{group.sd.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* 통계량 */}
                      <div className="mt-3 p-2 bg-gray-50 rounded text-xs text-gray-600 font-mono">
                        F({item.result.dfBetween}, {item.result.dfWithin}) = {item.result.fStatistic.toFixed(3)},
                        p = {item.result.pValue < 0.001 ? '< .001' : item.result.pValue.toFixed(3)},
                        η² = {item.result.etaSquared.toFixed(3)}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetail(item.groupVar.name, item.testVar.name);
                        }}
                        className="mt-3 w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        상세 분석 보기 (사후검정 포함)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 유의미하지 않은 결과 (접힌 상태) */}
      {notSignificant.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-gray-500 hover:text-gray-700 text-sm flex items-center gap-2 py-2">
            <ChevronRight className="w-4 h-4 group-open:rotate-90 transition-transform" />
            유의미하지 않은 결과 {notSignificant.length}개 보기
          </summary>
          <div className="mt-3 grid gap-2">
            {notSignificant.map((item) => (
              <div
                key={`${item.groupVar.name}-${item.testVar.name}`}
                className="bg-gray-50 rounded-lg p-3 border border-gray-200"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-gray-700">
                      {item.groupVar.name} × {item.testVar.name}
                    </span>
                    <span className="text-xs text-gray-400 ml-2">
                      p = {item.result.pValue.toFixed(3)}, {item.result.groups.length}개 집단
                    </span>
                  </div>
                  <button
                    onClick={() => handleViewDetail(item.groupVar.name, item.testVar.name)}
                    className="text-xs text-indigo-600 hover:text-indigo-700"
                  >
                    상세 보기
                  </button>
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
