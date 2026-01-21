import { useMemo, useState } from 'react';
import { CheckCircle, XCircle, ChevronRight, Users, BarChart3 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { independentTTest } from '../../utils/statistics';
import type { Variable, TTestResult } from '../../types';

interface SignificantResult {
  groupVar: Variable;
  testVar: Variable;
  result: TTestResult;
  groupValues: Map<string, number[]>;
}

export function GroupComparisonOverview() {
  const sampledDataset = useStore((state) => state.sampledDataset);
  const setSelectedVariables = useStore((state) => state.setSelectedVariables);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  // 모든 가능한 조합 분석
  const analysisResults = useMemo(() => {
    if (!sampledDataset) return { significant: [], notSignificant: [] };

    // 집단 변수 (2개 그룹인 범주형)
    const groupVars = sampledDataset.variables.filter((v) => {
      if (v.isMetadata || v.type !== 'categorical' || v.numericValues) return false;
      const uniqueGroups = new Set(
        v.values.filter((val) => val !== null && val !== '')
      );
      return uniqueGroups.size === 2;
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

          const groupNames = Array.from(groups.keys());
          if (groupNames.length !== 2) continue;

          // 각 그룹에 최소 2개의 데이터가 있어야 함
          if (groups.get(groupNames[0])!.length < 2 || groups.get(groupNames[1])!.length < 2) continue;

          const result = independentTTest(
            groups.get(groupNames[0])!,
            groups.get(groupNames[1])!,
            groupNames[0],
            groupNames[1],
            testVar.name,
            groupVar.name
          );

          const item: SignificantResult = {
            groupVar,
            testVar,
            result,
            groupValues: groups,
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

    // 유의미한 결과는 p값 기준 정렬, 효과 크기도 고려
    significant.sort((a, b) => {
      // 먼저 효과 크기로 정렬 (큰 것이 먼저)
      const effectDiff = Math.abs(b.result.cohenD) - Math.abs(a.result.cohenD);
      if (Math.abs(effectDiff) > 0.1) return effectDiff;
      // 효과 크기가 비슷하면 p값으로 정렬
      return a.result.pValue - b.result.pValue;
    });

    return { significant, notSignificant };
  }, [sampledDataset]);

  // 상세 분석으로 이동
  const handleViewDetail = (groupVarName: string, testVarName: string) => {
    setSelectedVariables([groupVarName, testVarName]);
  };

  // 효과 크기 라벨
  const getEffectLabel = (d: number) => {
    const absD = Math.abs(d);
    if (absD >= 0.8) return { text: '큰 차이', color: 'text-red-600 bg-red-50' };
    if (absD >= 0.5) return { text: '중간 차이', color: 'text-orange-600 bg-orange-50' };
    if (absD >= 0.2) return { text: '작은 차이', color: 'text-yellow-600 bg-yellow-50' };
    return { text: '미미한 차이', color: 'text-gray-500 bg-gray-50' };
  };

  if (!sampledDataset) return null;

  const { significant, notSignificant } = analysisResults;
  const totalAnalyzed = significant.length + notSignificant.length;

  return (
    <div className="space-y-6">
      {/* 요약 헤더 */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          집단 비교 자동 탐색 결과
        </h2>
        <p className="text-gray-600 mb-4">
          2개 그룹으로 나뉜 모든 변수 조합을 자동으로 분석했어요.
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
            <BarChart3 className="w-5 h-5 text-blue-500" />
            <span className="font-semibold text-blue-700">{totalAnalyzed}개</span>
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
          <Users className="w-12 h-12 text-amber-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-amber-700 mb-2">
            분석 가능한 조합이 없어요
          </h3>
          <p className="text-amber-600 text-sm">
            집단 비교를 하려면 2개 그룹으로 나뉜 범주형 변수와<br />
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
              const effect = getEffectLabel(item.result.cohenD);
              const isExpanded = expandedCard === `${item.groupVar.name}-${item.testVar.name}`;
              const higherGroup = item.result.group1.mean > item.result.group2.mean
                ? item.result.group1
                : item.result.group2;
              const lowerGroup = item.result.group1.mean > item.result.group2.mean
                ? item.result.group2
                : item.result.group1;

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
                        </div>
                        <h4 className="font-semibold text-gray-900 mb-1">
                          {item.groupVar.name}에 따른 {item.testVar.name} 차이
                        </h4>
                        <p className="text-sm text-gray-600">
                          <strong className="text-blue-600">'{higherGroup.name}'</strong>이(가)
                          <strong className="text-red-600"> '{lowerGroup.name}'</strong>보다
                          평균 <strong>{Math.abs(item.result.meanDifference).toFixed(2)}</strong> 높음
                        </p>
                      </div>
                      <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </div>
                  </div>

                  {/* 확장 시 상세 정보 */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-0 border-t border-gray-100">
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <div className="bg-blue-50 rounded-lg p-3">
                          <div className="text-xs text-blue-600 mb-1">{item.result.group1.name}</div>
                          <div className="font-bold text-blue-900">
                            M = {item.result.group1.mean.toFixed(2)}
                          </div>
                          <div className="text-xs text-blue-600">
                            SD = {item.result.group1.sd.toFixed(2)}, n = {item.result.group1.n}
                          </div>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-3">
                          <div className="text-xs text-purple-600 mb-1">{item.result.group2.name}</div>
                          <div className="font-bold text-purple-900">
                            M = {item.result.group2.mean.toFixed(2)}
                          </div>
                          <div className="text-xs text-purple-600">
                            SD = {item.result.group2.sd.toFixed(2)}, n = {item.result.group2.n}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 p-2 bg-gray-50 rounded text-xs text-gray-600 font-mono">
                        t({item.result.df.toFixed(0)}) = {item.result.tStatistic.toFixed(3)},
                        p = {item.result.pValue < 0.001 ? '< .001' : item.result.pValue.toFixed(3)},
                        Cohen's d = {item.result.cohenD.toFixed(3)}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetail(item.groupVar.name, item.testVar.name);
                        }}
                        className="mt-3 w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        상세 분석 보기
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
                      p = {item.result.pValue.toFixed(3)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleViewDetail(item.groupVar.name, item.testVar.name)}
                    className="text-xs text-blue-600 hover:text-blue-700"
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
