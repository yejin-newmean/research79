import { useMemo, useState } from 'react';
import { CheckCircle, XCircle, ChevronRight, Grid3X3, BarChart3, Link2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { chiSquareTest } from '../../utils/statistics';
import type { Variable, ChiSquareResult } from '../../types';

interface SignificantResult {
  var1: Variable;
  var2: Variable;
  result: ChiSquareResult;
}

export function ChiSquareOverview() {
  const sampledDataset = useStore((state) => state.sampledDataset);
  const setSelectedVariables = useStore((state) => state.setSelectedVariables);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  // 모든 가능한 조합 분석
  const analysisResults = useMemo(() => {
    if (!sampledDataset) return { significant: [], notSignificant: [] };

    // 범주형 변수 (숫자 변환 안 된 것)
    const categoricalVars = sampledDataset.variables.filter((v) => {
      if (v.isMetadata || v.numericValues) return false;
      if (v.type !== 'categorical') return false;
      // 최소 2개 이상의 카테고리가 있어야 함
      const uniqueValues = new Set(
        v.values.filter((val) => val !== null && val !== '')
      );
      return uniqueValues.size >= 2;
    });

    const significant: SignificantResult[] = [];
    const notSignificant: SignificantResult[] = [];

    // 모든 조합 분석 (중복 제외)
    for (let i = 0; i < categoricalVars.length; i++) {
      for (let j = i + 1; j < categoricalVars.length; j++) {
        const var1 = categoricalVars[i];
        const var2 = categoricalVars[j];

        try {
          const result = chiSquareTest(var1, var2);

          // 유효한 결과인지 확인 (기대빈도가 너무 작지 않은지)
          const minExpected = Math.min(
            ...result.contingencyTable.expected.flat()
          );

          // 기대빈도가 1 미만인 셀이 있으면 결과가 신뢰할 수 없음
          if (minExpected < 1) continue;

          const item: SignificantResult = {
            var1,
            var2,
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

    // 유의미한 결과는 Cramer's V (효과 크기) 기준 정렬
    significant.sort((a, b) => {
      // 효과 크기로 정렬 (큰 것이 먼저)
      const effectDiff = b.result.cramersV - a.result.cramersV;
      if (Math.abs(effectDiff) > 0.01) return effectDiff;
      // 효과 크기가 비슷하면 p값으로 정렬
      return a.result.pValue - b.result.pValue;
    });

    return { significant, notSignificant };
  }, [sampledDataset]);

  // 상세 분석으로 이동
  const handleViewDetail = (var1Name: string, var2Name: string) => {
    setSelectedVariables([var1Name, var2Name]);
  };

  // 효과 크기 라벨 (Cramer's V)
  const getEffectLabel = (v: number) => {
    if (v >= 0.35) return { text: '강한 관련', color: 'text-red-600 bg-red-50' };
    if (v >= 0.21) return { text: '중간 관련', color: 'text-orange-600 bg-orange-50' };
    if (v >= 0.07) return { text: '약한 관련', color: 'text-yellow-600 bg-yellow-50' };
    return { text: '미미한 관련', color: 'text-gray-500 bg-gray-50' };
  };

  if (!sampledDataset) return null;

  const { significant, notSignificant } = analysisResults;
  const totalAnalyzed = significant.length + notSignificant.length;

  return (
    <div className="space-y-6">
      {/* 요약 헤더 */}
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-100">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          범주 관련성 자동 탐색 결과
        </h2>
        <p className="text-gray-600 mb-4">
          모든 범주형 변수 쌍의 관련성을 자동으로 분석했어요.
        </p>
        <div className="flex gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="font-semibold text-green-700">{significant.length}개</span>
            <span className="text-gray-500 text-sm">유의미한 관련</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
            <XCircle className="w-5 h-5 text-gray-400" />
            <span className="font-semibold text-gray-600">{notSignificant.length}개</span>
            <span className="text-gray-500 text-sm">관련 없음</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm">
            <BarChart3 className="w-5 h-5 text-purple-500" />
            <span className="font-semibold text-purple-700">{totalAnalyzed}개</span>
            <span className="text-gray-500 text-sm">총 분석</span>
          </div>
        </div>
      </div>

      {/* 유의미한 결과가 없는 경우 */}
      {significant.length === 0 && totalAnalyzed > 0 && (
        <div className="bg-gray-50 rounded-xl p-8 text-center border border-gray-200">
          <XCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">
            유의미한 관련성이 발견되지 않았어요
          </h3>
          <p className="text-gray-500">
            {totalAnalyzed}개의 조합을 분석했지만, p &lt; 0.05인 결과가 없어요.
          </p>
        </div>
      )}

      {/* 분석 가능한 조합이 없는 경우 */}
      {totalAnalyzed === 0 && (
        <div className="bg-amber-50 rounded-xl p-8 text-center border border-amber-200">
          <Grid3X3 className="w-12 h-12 text-amber-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-amber-700 mb-2">
            분석 가능한 조합이 없어요
          </h3>
          <p className="text-amber-600 text-sm">
            범주 관련성 분석을 하려면 2개 이상의 범주형 변수가 필요해요.<br />
            각 변수에 2개 이상의 카테고리가 있어야 해요.
          </p>
        </div>
      )}

      {/* 유의미한 결과 목록 */}
      {significant.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            유의미한 관련성이 발견된 조합
          </h3>
          <div className="grid gap-3">
            {significant.map((item, index) => {
              const effect = getEffectLabel(item.result.cramersV);
              const isExpanded = expandedCard === `${item.var1.name}-${item.var2.name}`;
              const { contingencyTable } = item.result;

              // 가장 빈도가 높은 조합 찾기
              let maxObserved = 0;
              let maxCell = { row: '', col: '' };
              contingencyTable.observed.forEach((row, rowIdx) => {
                row.forEach((val, colIdx) => {
                  if (val > maxObserved) {
                    maxObserved = val;
                    maxCell = {
                      row: contingencyTable.rows[rowIdx],
                      col: contingencyTable.cols[colIdx],
                    };
                  }
                });
              });

              return (
                <div
                  key={`${item.var1.name}-${item.var2.name}`}
                  className="bg-white rounded-lg border-2 border-green-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div
                    className="p-4 cursor-pointer"
                    onClick={() => setExpandedCard(isExpanded ? null : `${item.var1.name}-${item.var2.name}`)}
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
                        <h4 className="font-semibold text-gray-900 mb-1 flex items-center gap-2">
                          <span>{item.var1.name}</span>
                          <Link2 className="w-4 h-4 text-purple-400" />
                          <span>{item.var2.name}</span>
                        </h4>
                        <p className="text-sm text-gray-600">
                          가장 많은 조합: <strong className="text-purple-600">'{maxCell.row}'</strong> &
                          <strong className="text-purple-600"> '{maxCell.col}'</strong>
                          <span className="text-gray-400 ml-1">({maxObserved}명)</span>
                        </p>
                      </div>
                      <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </div>
                  </div>

                  {/* 확장 시 상세 정보 */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-0 border-t border-gray-100">
                      {/* 간단한 교차표 미리보기 */}
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr>
                              <th className="p-2 bg-gray-100 border border-gray-200 text-left">
                                {item.var1.name.length > 10 ? item.var1.name.slice(0, 10) + '...' : item.var1.name}
                              </th>
                              {contingencyTable.cols.slice(0, 4).map((col) => (
                                <th key={col} className="p-2 bg-purple-50 border border-gray-200 text-center">
                                  {col.length > 8 ? col.slice(0, 8) + '...' : col}
                                </th>
                              ))}
                              {contingencyTable.cols.length > 4 && (
                                <th className="p-2 bg-gray-100 border border-gray-200 text-center text-gray-400">
                                  +{contingencyTable.cols.length - 4}
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {contingencyTable.rows.slice(0, 3).map((row, rowIdx) => (
                              <tr key={row}>
                                <td className="p-2 bg-blue-50 border border-gray-200 font-medium">
                                  {row.length > 10 ? row.slice(0, 10) + '...' : row}
                                </td>
                                {contingencyTable.observed[rowIdx].slice(0, 4).map((val, colIdx) => (
                                  <td key={colIdx} className="p-2 border border-gray-200 text-center">
                                    {val}
                                  </td>
                                ))}
                                {contingencyTable.cols.length > 4 && (
                                  <td className="p-2 border border-gray-200 text-center text-gray-400">...</td>
                                )}
                              </tr>
                            ))}
                            {contingencyTable.rows.length > 3 && (
                              <tr>
                                <td colSpan={Math.min(contingencyTable.cols.length, 4) + 2} className="p-2 text-center text-gray-400 text-xs">
                                  +{contingencyTable.rows.length - 3}개 행 더 있음
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* 통계량 */}
                      <div className="mt-3 p-2 bg-gray-50 rounded text-xs text-gray-600 font-mono">
                        χ²({item.result.df}) = {item.result.chiSquare.toFixed(3)},
                        p = {item.result.pValue < 0.001 ? '< .001' : item.result.pValue.toFixed(3)},
                        Cramér's V = {item.result.cramersV.toFixed(3)}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetail(item.var1.name, item.var2.name);
                        }}
                        className="mt-3 w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        상세 분석 보기 (교차표 전체)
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
                key={`${item.var1.name}-${item.var2.name}`}
                className="bg-gray-50 rounded-lg p-3 border border-gray-200"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-700">
                      {item.var1.name}
                    </span>
                    <Link2 className="w-3 h-3 text-gray-400" />
                    <span className="text-sm text-gray-700">
                      {item.var2.name}
                    </span>
                    <span className="text-xs text-gray-400">
                      p = {item.result.pValue.toFixed(3)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleViewDetail(item.var1.name, item.var2.name)}
                    className="text-xs text-purple-600 hover:text-purple-700"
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
