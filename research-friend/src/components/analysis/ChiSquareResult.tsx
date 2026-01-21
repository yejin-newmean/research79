import { useState } from 'react';
import type { ChiSquareResult as ChiSquareResultType } from '../../types';
import { ResultCard } from './ResultCard';
import { ChevronDown, ChevronUp, HelpCircle, CheckCircle, XCircle, Link2 } from 'lucide-react';

interface ChiSquareResultProps {
  result: ChiSquareResultType;
  isPreviewMode: boolean;
}

export function ChiSquareResult({
  result,
  isPreviewMode,
}: ChiSquareResultProps) {
  const [showDetails, setShowDetails] = useState(false);
  const isSignificant = result.pValue < 0.05;

  // 효과 크기 해석 (Cramer's V)
  const getEffectSizeText = (v: number) => {
    // df = min(rows-1, cols-1)에 따라 기준이 다름
    const minDim = Math.min(result.contingencyTable.rows.length - 1, result.contingencyTable.cols.length - 1);

    if (minDim === 1) {
      // 2x2 또는 2xk 테이블
      if (v >= 0.5) return { level: '큰', desc: '두 변수 사이에 강한 관련이 있어요' };
      if (v >= 0.3) return { level: '중간', desc: '두 변수 사이에 어느 정도 관련이 있어요' };
      if (v >= 0.1) return { level: '작은', desc: '두 변수 사이에 약한 관련이 있어요' };
      return { level: '미미한', desc: '두 변수 사이에 관련이 거의 없어요' };
    } else {
      // 더 큰 테이블
      if (v >= 0.35) return { level: '큰', desc: '두 변수 사이에 강한 관련이 있어요' };
      if (v >= 0.21) return { level: '중간', desc: '두 변수 사이에 어느 정도 관련이 있어요' };
      if (v >= 0.07) return { level: '작은', desc: '두 변수 사이에 약한 관련이 있어요' };
      return { level: '미미한', desc: '두 변수 사이에 관련이 거의 없어요' };
    }
  };

  const effectSize = getEffectSizeText(result.cramersV);
  const { contingencyTable } = result;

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

  // 논문용 문장 생성
  const generateChiSquareSentence = () => {
    const sig = isSignificant ? '유의한' : '유의하지 않은';
    const pText = result.pValue < 0.001 ? 'p < .001' : `p = ${result.pValue.toFixed(3)}`;
    return `'${result.variable1}'과 '${result.variable2}' 간의 관련성을 분석한 결과, 통계적으로 ${sig} 관련성이 나타났다, χ²(${result.df}) = ${result.chiSquare.toFixed(2)}, ${pText}, Cramér's V = ${result.cramersV.toFixed(3)}.`;
  };

  // 셀 색상 (기대빈도 대비)
  const getCellColor = (observed: number, expected: number) => {
    if (expected === 0) return 'bg-gray-50';
    const ratio = observed / expected;
    if (ratio > 1.5) return 'bg-blue-100';
    if (ratio > 1.2) return 'bg-blue-50';
    if (ratio < 0.5) return 'bg-red-100';
    if (ratio < 0.8) return 'bg-red-50';
    return 'bg-white';
  };

  return (
    <ResultCard title="범주 간 관련성 분석 결과" isPreviewMode={isPreviewMode}>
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
                ? '두 변수 사이에 관련이 있어요!'
                : '두 변수 사이에 유의미한 관련이 없어요'
              }
            </h3>
            <p className={`text-base ${isSignificant ? 'text-green-800' : 'text-gray-600'}`}>
              {isSignificant ? (
                <>
                  <strong>'{result.variable1}'</strong>과 <strong>'{result.variable2}'</strong> 사이에
                  통계적으로 유의미한 관련성이 있어요.
                  예를 들어, '{maxCell.row}'인 경우 '{maxCell.col}'이(가) 가장 많았어요 ({maxObserved}명).
                </>
              ) : (
                <>
                  <strong>'{result.variable1}'</strong>과 <strong>'{result.variable2}'</strong> 사이에
                  통계적으로 유의미한 관련성은 발견되지 않았어요.
                </>
              )}
            </p>
            {isSignificant && (
              <p className="text-sm text-green-700 mt-2">
                💡 이 관련성은 우연이 아니라 실제로 두 변수가 연관되어 있을 가능성이 높아요.
                ({effectSize.level} 효과 크기)
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 교차표 - 시각화 */}
      <div className="mb-6">
        <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Link2 className="w-5 h-5" />
          응답 분포 (교차표)
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="p-3 bg-gray-100 border border-gray-200 text-left font-semibold">
                  {result.variable1} \ {result.variable2}
                </th>
                {contingencyTable.cols.map((col) => (
                  <th key={col} className="p-3 bg-purple-50 border border-gray-200 text-center font-medium text-purple-800">
                    {col}
                  </th>
                ))}
                <th className="p-3 bg-gray-200 border border-gray-200 text-center font-semibold">
                  합계
                </th>
              </tr>
            </thead>
            <tbody>
              {contingencyTable.rows.map((row, rowIdx) => (
                <tr key={row}>
                  <td className="p-3 bg-blue-50 border border-gray-200 font-medium text-blue-800">
                    {row}
                  </td>
                  {contingencyTable.observed[rowIdx].map((observed, colIdx) => {
                    const expected = contingencyTable.expected[rowIdx][colIdx];
                    const percentage = contingencyTable.rowTotals[rowIdx] > 0
                      ? ((observed / contingencyTable.rowTotals[rowIdx]) * 100).toFixed(1)
                      : '0.0';

                    return (
                      <td
                        key={colIdx}
                        className={`p-3 border border-gray-200 text-center ${getCellColor(observed, expected)}`}
                      >
                        <div className="font-bold text-gray-900">{observed}</div>
                        <div className="text-xs text-gray-500">({percentage}%)</div>
                      </td>
                    );
                  })}
                  <td className="p-3 bg-gray-100 border border-gray-200 text-center font-semibold">
                    {contingencyTable.rowTotals[rowIdx]}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="p-3 bg-gray-200 border border-gray-200 font-semibold">
                  합계
                </td>
                {contingencyTable.colTotals.map((total, idx) => (
                  <td key={idx} className="p-3 bg-gray-100 border border-gray-200 text-center font-semibold">
                    {total}
                  </td>
                ))}
                <td className="p-3 bg-gray-300 border border-gray-200 text-center font-bold">
                  {contingencyTable.grandTotal}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500 mt-2 text-center">
          파란색 셀은 기대보다 많이, 빨간색 셀은 기대보다 적게 나타난 조합이에요
        </p>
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
              <h5 className="font-medium text-gray-800 mb-3">통계 검정 결과</h5>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-lg p-3 border">
                  <div className="text-xs text-gray-500 mb-1">카이제곱 통계량</div>
                  <div className="text-lg font-mono font-medium">
                    χ²({result.df}) = {result.chiSquare.toFixed(3)}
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
                <div className="text-xs text-gray-500 mb-1">Cramér's V (효과 크기)</div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-mono font-medium">{result.cramersV.toFixed(3)}</span>
                  <span className={`text-sm px-2 py-1 rounded ${
                    result.cramersV >= 0.35 ? 'bg-red-100 text-red-700' :
                    result.cramersV >= 0.21 ? 'bg-orange-100 text-orange-700' :
                    result.cramersV >= 0.07 ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {effectSize.level} 효과
                  </span>
                </div>
              </div>
            </div>

            {/* 기대빈도 테이블 */}
            <div>
              <h5 className="font-medium text-gray-800 mb-2">기대빈도 (관련이 없다고 가정할 때)</h5>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr>
                      <th className="p-2 bg-gray-100 border border-gray-200 text-left text-xs">
                        {result.variable1} \ {result.variable2}
                      </th>
                      {contingencyTable.cols.map((col) => (
                        <th key={col} className="p-2 bg-gray-100 border border-gray-200 text-center text-xs">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {contingencyTable.rows.map((row, rowIdx) => (
                      <tr key={row}>
                        <td className="p-2 bg-gray-50 border border-gray-200 text-xs font-medium">
                          {row}
                        </td>
                        {contingencyTable.expected[rowIdx].map((expected, colIdx) => (
                          <td key={colIdx} className="p-2 border border-gray-200 text-center text-xs font-mono">
                            {expected.toFixed(1)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 용어 설명 */}
            <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
              <h5 className="font-medium text-purple-900 mb-2 flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                이 숫자들은 무슨 의미인가요?
              </h5>
              <ul className="text-sm text-purple-800 space-y-2">
                <li>
                  <strong>카이제곱(χ²)</strong>: 관측값과 기대값의 차이를 나타내요. 값이 클수록 두 변수 간 관련이 클 가능성이 높아요.
                </li>
                <li>
                  <strong>p값</strong>: 0.05보다 작으면 두 변수 간에 통계적으로 유의미한 관련이 있다고 해석해요.
                </li>
                <li>
                  <strong>Cramér's V</strong>: 관련성의 강도를 나타내요. 0.1 이상이면 작은 효과, 0.3 이상이면 중간, 0.5 이상이면 큰 효과예요.
                </li>
                <li>
                  <strong>기대빈도</strong>: 만약 두 변수가 관련이 없다면 예상되는 빈도예요. 관측빈도와 많이 다르면 관련이 있다는 의미예요.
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
          {generateChiSquareSentence()}
        </p>
      </div>
    </ResultCard>
  );
}
