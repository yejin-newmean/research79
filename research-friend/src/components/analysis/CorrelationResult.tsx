import { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { CorrelationMatrix, Variable } from '../../types';
import { Heatmap, ScatterPlot } from '../charts';
import { interpretCorrelationResult, generateCorrelationSentence } from '../../utils/interpretation';
import { ResultCard } from './ResultCard';

interface CorrelationResultProps {
  matrix: CorrelationMatrix;
  variables: Variable[];
  isPreviewMode: boolean;
}

interface CorrelationPair {
  var1: string;
  var2: string;
  r: number;
  p: number;
  isSignificant: boolean;
}

export function CorrelationResult({
  matrix,
  variables,
  isPreviewMode,
}: CorrelationResultProps) {
  const [showAll, setShowAll] = useState(false);
  const [expandedPairs, setExpandedPairs] = useState<Set<string>>(new Set());

  // 모든 상관관계 쌍 추출
  const allPairs = useMemo(() => {
    const pairs: CorrelationPair[] = [];
    for (let i = 0; i < matrix.variables.length; i++) {
      for (let j = i + 1; j < matrix.variables.length; j++) {
        pairs.push({
          var1: matrix.variables[i],
          var2: matrix.variables[j],
          r: matrix.matrix[i][j],
          p: matrix.pValues[i][j],
          isSignificant: matrix.pValues[i][j] < 0.05,
        });
      }
    }
    // 가장 강한 상관관계 순으로 정렬
    return pairs.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
  }, [matrix]);

  // 유의한 상관관계만 필터
  const significantPairs = useMemo(
    () => allPairs.filter((p) => p.isSignificant),
    [allPairs]
  );

  // 표시할 쌍 (기본: 유의한 것만, showAll: 전체)
  const displayPairs = showAll ? allPairs : significantPairs;

  // 역코딩된 변수 목록
  const reversedCodedVars = useMemo(
    () => variables.filter((v) => v.isReverseCoded),
    [variables]
  );

  // 쌍 확장/축소 토글
  const togglePair = (pairKey: string) => {
    setExpandedPairs((prev) => {
      const next = new Set(prev);
      if (next.has(pairKey)) {
        next.delete(pairKey);
      } else {
        next.add(pairKey);
      }
      return next;
    });
  };

  const getPairKey = (pair: CorrelationPair) => `${pair.var1}__${pair.var2}`;

  // 산점도 데이터 생성 함수
  const getScatterData = (pair: CorrelationPair) => {
    const var1 = variables.find((v) => v.name === pair.var1);
    const var2 = variables.find((v) => v.name === pair.var2);
    if (!var1 || !var2) return [];

    const scatterData: { x: number; y: number }[] = [];
    const var1Values = var1.numericValues ?? var1.values;
    const var2Values = var2.numericValues ?? var2.values;
    const minLen = Math.min(var1Values.length, var2Values.length);

    for (let i = 0; i < minLen; i++) {
      const x = var1Values[i];
      const y = var2Values[i];
      if (typeof x === 'number' && typeof y === 'number') {
        scatterData.push({ x, y });
      }
    }
    return scatterData;
  };

  return (
    <div className="space-y-6">
      {/* 상관 행렬 히트맵 */}
      <ResultCard title="상관분석 결과" isPreviewMode={isPreviewMode}>
        <div className="mb-6">
          <h4 className="font-medium text-gray-800 mb-4">상관 행렬</h4>
          <p className="text-sm text-gray-600 mb-4">
            두 변수가 함께 움직이는 경향을 보여줘요. 빨간색은 양의 상관(함께 증가), 파란색은 음의 상관(한쪽이 증가하면 다른 쪽은 감소)을 의미해요.
          </p>

          {/* 역코딩 적용 안내 */}
          {reversedCodedVars.length > 0 && (
            <div className="mb-4 p-3 bg-purple-50 rounded-lg border border-purple-100 flex items-start gap-2">
              <RotateCcw className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <span className="text-purple-800 font-medium">
                  역코딩 적용됨:
                </span>
                <span className="text-purple-700 ml-1">
                  {reversedCodedVars.map((v) => v.name).join(', ')}
                </span>
                <p className="text-purple-600 text-xs mt-1">
                  위 문항들은 부정 문항으로 설정되어 점수가 변환된 후 상관계수가 계산되었습니다.
                </p>
              </div>
            </div>
          )}

          <Heatmap data={matrix} />
        </div>

        {/* 요약 통계 */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-700 font-medium">
              분석된 변수 쌍: {allPairs.length}개
            </span>
            <span className="text-green-700 font-medium">
              유의한 상관관계: {significantPairs.length}개
            </span>
          </div>
        </div>

        {/* 상관계수 해석 기준 */}
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-medium text-blue-800 mb-3">상관계수(r) 해석 기준</h4>
          <div className="grid grid-cols-3 gap-4 text-sm mb-3">
            <div className="text-center p-2 bg-white rounded border border-blue-100">
              <div className="font-bold text-blue-700">|r| ≥ 0.7</div>
              <div className="text-blue-600">강한 상관</div>
            </div>
            <div className="text-center p-2 bg-white rounded border border-blue-100">
              <div className="font-bold text-blue-700">0.4 ≤ |r| &lt; 0.7</div>
              <div className="text-blue-600">중간 상관</div>
            </div>
            <div className="text-center p-2 bg-white rounded border border-blue-100">
              <div className="font-bold text-blue-700">|r| &lt; 0.4</div>
              <div className="text-blue-600">약한 상관</div>
            </div>
          </div>
          <p className="text-xs text-blue-600">
            * Cohen, J. (1988). <em>Statistical Power Analysis for the Behavioral Sciences</em> (2nd ed.). Lawrence Erlbaum Associates.
          </p>
        </div>
      </ResultCard>

      {/* 상관관계 목록 */}
      <ResultCard
        title={`상관관계 상세 (${displayPairs.length}개)`}
        isPreviewMode={isPreviewMode}
      >
        {/* 필터 토글 */}
        <div className="mb-4 flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">
              유의하지 않은 상관관계도 표시 ({allPairs.length - significantPairs.length}개)
            </span>
          </label>
        </div>

        {displayPairs.length === 0 ? (
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-gray-600 text-sm">
              통계적으로 유의한 상관관계가 발견되지 않았습니다 (p &lt; .05).
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayPairs.map((pair) => {
              const pairKey = getPairKey(pair);
              const isExpanded = expandedPairs.has(pairKey);
              const scatterData = isExpanded ? getScatterData(pair) : [];

              return (
                <div
                  key={pairKey}
                  className={`border rounded-lg overflow-hidden ${
                    pair.isSignificant
                      ? 'border-green-200 bg-green-50'
                      : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  {/* 헤더 (클릭하여 확장/축소) */}
                  <button
                    onClick={() => togglePair(pairKey)}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-opacity-80 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <span className={`font-medium ${pair.isSignificant ? 'text-green-800' : 'text-gray-700'}`}>
                        {pair.var1} × {pair.var2}
                      </span>
                      <span className={`text-sm ${pair.isSignificant ? 'text-green-700' : 'text-gray-500'}`}>
                        r = {pair.r.toFixed(3)}, p {pair.p < 0.001 ? '< .001' : `= ${pair.p.toFixed(3)}`}
                        {pair.p < 0.001 && ' ***'}
                        {pair.p >= 0.001 && pair.p < 0.01 && ' **'}
                        {pair.p >= 0.01 && pair.p < 0.05 && ' *'}
                      </span>
                      {pair.isSignificant && (
                        <span className="text-xs px-2 py-0.5 bg-green-200 text-green-800 rounded-full">
                          {Math.abs(pair.r) >= 0.7 ? '강한 상관' : Math.abs(pair.r) >= 0.4 ? '중간 상관' : '약한 상관'}
                        </span>
                      )}
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-500" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-500" />
                    )}
                  </button>

                  {/* 확장된 상세 내용 */}
                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-gray-200 bg-white">
                      <div className="pt-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* 통계량 */}
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium text-gray-800 mb-3">상관계수</h4>
                          <div className="space-y-3">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Pearson r</span>
                              <span className="font-bold text-2xl text-gray-900">
                                {pair.r.toFixed(3)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">p-value</span>
                              <span className="font-medium text-gray-900">
                                {pair.p < 0.001 ? '< .001' : pair.p.toFixed(4)}
                                {pair.p < 0.001 && ' ***'}
                                {pair.p >= 0.001 && pair.p < 0.01 && ' **'}
                                {pair.p >= 0.01 && pair.p < 0.05 && ' *'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">표본 수 (N)</span>
                              <span className="font-medium text-gray-900">
                                {scatterData.length}
                              </span>
                            </div>
                          </div>

                          {/* 상관 강도 시각화 */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                              <span>-1</span>
                              <span>0</span>
                              <span>+1</span>
                            </div>
                            <div className="h-3 bg-gradient-to-r from-blue-500 via-gray-200 to-red-500 rounded-full relative">
                              <div
                                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-gray-800 rounded-full"
                                style={{ left: `${((pair.r + 1) / 2) * 100}%`, transform: 'translate(-50%, -50%)' }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* 산점도 */}
                        <div>
                          <h4 className="font-medium text-gray-800 mb-3">산점도</h4>
                          <ScatterPlot
                            data={scatterData}
                            xLabel={pair.var1}
                            yLabel={pair.var2}
                            showTrendLine
                          />
                        </div>
                      </div>

                      {/* 해석 */}
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-medium text-blue-800 mb-2">해석</h4>
                        <p className="text-blue-700 text-sm">
                          {interpretCorrelationResult(pair.var1, pair.var2, pair.r, pair.p, scatterData.length)}
                        </p>
                      </div>

                      {/* 논문용 문장 */}
                      <div className="mt-4 p-4 bg-gray-100 rounded-lg">
                        <h4 className="font-medium text-gray-800 mb-2">논문에 이렇게 쓸 수 있어요</h4>
                        <p className="text-gray-700 text-sm font-mono">
                          {generateCorrelationSentence(pair.var1, pair.var2, pair.r, pair.p)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ResultCard>
    </div>
  );
}
