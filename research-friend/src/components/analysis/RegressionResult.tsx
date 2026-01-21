import type { RegressionResult as RegressionResultType } from '../../types';
import { ScatterPlot } from '../charts';
import { interpretRegression, generateRegressionSentence } from '../../utils/interpretation';
import { ResultCard } from './ResultCard';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface RegressionResultProps {
  result: RegressionResultType;
  scatterData?: { x: number; y: number }[];
  isPreviewMode: boolean;
}

export function RegressionResult({
  result,
  scatterData,
  isPreviewMode,
}: RegressionResultProps) {
  const isSignificant = result.fPValue < 0.05;

  // R² 해석
  const getRSquaredInterpretation = (r2: number) => {
    if (r2 >= 0.67) return '높은 설명력';
    if (r2 >= 0.33) return '중간 설명력';
    if (r2 >= 0.19) return '낮은 설명력';
    return '매우 낮은 설명력';
  };

  return (
    <ResultCard
      title={`${result.independents.length > 1 ? '다중' : '단순'} 회귀분석 결과`}
      isPreviewMode={isPreviewMode}
    >
      {/* 모델 요약 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-800 mb-3">모델 적합도</h4>

            {/* R² 시각화 */}
            <div
              className={`
              text-center p-4 rounded-lg mb-4
              ${isSignificant ? 'bg-green-100' : 'bg-gray-100'}
            `}
            >
              <div className="text-sm text-gray-600 mb-1">설명력 (R²)</div>
              <div className="text-4xl font-bold text-gray-900 mb-1">
                {(result.rSquared * 100).toFixed(1)}%
              </div>
              <div className="text-sm text-gray-500">
                {getRSquaredInterpretation(result.rSquared)}
              </div>

              {/* R² 게이지 */}
              <div className="mt-3 h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${isSignificant ? 'bg-green-500' : 'bg-gray-400'}`}
                  style={{ width: `${result.rSquared * 100}%` }}
                />
              </div>
            </div>

            {/* 통계량 */}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">R² (결정계수)</span>
                <span className="font-medium">{result.rSquared.toFixed(3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">수정된 R²</span>
                <span className="font-medium">{result.adjustedRSquared.toFixed(3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">F 통계량</span>
                <span className="font-medium">{result.fStatistic.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">p-value</span>
                <span className={`font-medium ${isSignificant ? 'text-green-600' : ''}`}>
                  {result.fPValue < 0.001 ? '< .001' : result.fPValue.toFixed(4)}
                  {result.fPValue < 0.001 && ' ***'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">표본 수 (N)</span>
                <span className="font-medium">{result.n}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 산점도 (단순 회귀인 경우) */}
        {scatterData && result.independents.length === 1 && (
          <div>
            <h4 className="font-medium text-gray-800 mb-3">회귀선</h4>
            <ScatterPlot
              data={scatterData}
              xLabel={result.independents[0]}
              yLabel={result.dependent}
              showTrendLine
            />
          </div>
        )}

        {/* 다중 회귀인 경우 변수 중요도 */}
        {result.independents.length > 1 && (
          <div>
            <h4 className="font-medium text-gray-800 mb-3">변수 중요도 (|β|)</h4>
            <div className="space-y-2">
              {result.coefficients
                .slice(1)
                .sort((a, b) => Math.abs(b.beta) - Math.abs(a.beta))
                .map((coef) => {
                  const absB = Math.abs(coef.beta);
                  const maxB = Math.max(
                    ...result.coefficients.slice(1).map((c) => Math.abs(c.beta))
                  );
                  const width = maxB > 0 ? (absB / maxB) * 100 : 0;
                  const isSig = coef.pValue < 0.05;

                  return (
                    <div key={coef.variable}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className={isSig ? 'font-medium' : 'text-gray-500'}>
                          {coef.variable}
                          {isSig && ' *'}
                        </span>
                        <span className={isSig ? 'font-medium' : 'text-gray-500'}>
                          β = {coef.beta.toFixed(3)}
                        </span>
                      </div>
                      <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isSig
                              ? coef.beta > 0
                                ? 'bg-green-500'
                                : 'bg-red-500'
                              : 'bg-gray-300'
                          }`}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* 회귀계수 테이블 */}
      <div className="mt-6">
        <h4 className="font-medium text-gray-800 mb-3">회귀계수</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left">변수</th>
                <th className="px-4 py-2 text-right">B (비표준화)</th>
                <th className="px-4 py-2 text-right">SE</th>
                <th className="px-4 py-2 text-right">β (표준화)</th>
                <th className="px-4 py-2 text-right">t</th>
                <th className="px-4 py-2 text-right">p</th>
                <th className="px-4 py-2 text-center">방향</th>
              </tr>
            </thead>
            <tbody>
              {result.coefficients.map((coef, index) => {
                const isSig = coef.pValue < 0.05;
                const isConstant = index === 0;

                return (
                  <tr
                    key={coef.variable}
                    className={`border-b ${isSig && !isConstant ? 'bg-green-50' : ''}`}
                  >
                    <td className="px-4 py-2 font-medium">{coef.variable}</td>
                    <td className="px-4 py-2 text-right">{coef.b.toFixed(3)}</td>
                    <td className="px-4 py-2 text-right">{coef.se.toFixed(3)}</td>
                    <td className="px-4 py-2 text-right">
                      {isConstant ? '-' : coef.beta.toFixed(3)}
                    </td>
                    <td className="px-4 py-2 text-right">{coef.t.toFixed(2)}</td>
                    <td className={`px-4 py-2 text-right ${isSig ? 'font-medium text-green-600' : ''}`}>
                      {coef.pValue < 0.001 ? '< .001' : coef.pValue.toFixed(3)}
                      {coef.pValue < 0.001 && ' ***'}
                      {coef.pValue >= 0.001 && coef.pValue < 0.01 && ' **'}
                      {coef.pValue >= 0.01 && coef.pValue < 0.05 && ' *'}
                    </td>
                    <td className="px-4 py-2 text-center">
                      {isConstant ? (
                        '-'
                      ) : isSig ? (
                        coef.b > 0 ? (
                          <TrendingUp className="w-4 h-4 text-green-600 mx-auto" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-red-600 mx-auto" />
                        )
                      ) : (
                        <Minus className="w-4 h-4 text-gray-400 mx-auto" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 해석 */}
      <div
        className={`mt-6 p-4 rounded-lg ${isSignificant ? 'bg-green-50' : 'bg-gray-50'}`}
      >
        <h4
          className={`font-medium mb-2 ${isSignificant ? 'text-green-800' : 'text-gray-800'}`}
        >
          해석
        </h4>
        <p
          className={`text-sm whitespace-pre-line ${isSignificant ? 'text-green-700' : 'text-gray-700'}`}
        >
          {interpretRegression(result)}
        </p>
      </div>

      {/* 논문용 문장 */}
      <div className="mt-4 p-4 bg-gray-100 rounded-lg">
        <h4 className="font-medium text-gray-800 mb-2">논문에 이렇게 쓸 수 있어요</h4>
        <p className="text-gray-700 text-sm font-mono">
          {generateRegressionSentence(result)}
        </p>
      </div>
    </ResultCard>
  );
}
