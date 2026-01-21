import { useRef, useState, useEffect } from 'react';
import { Info, MessageSquare, FileText } from 'lucide-react';
import type { DescriptiveStats, CategoryFrequency, CheckboxFrequency, TextAnalysis } from '../../types';
import { Histogram, HorizontalBarChart, BarChart, PieChart } from '../charts';
import { interpretDescriptive, generateDescriptiveSentence } from '../../utils/interpretation';
import { ResultCard } from './ResultCard';
import { CopyButton, TextCopyButton } from '../common/CopyButton';
import { useStore } from '../../store/useStore';

interface DescriptiveResultProps {
  stats: DescriptiveStats[];
  frequencies: CategoryFrequency[];
  checkboxFrequencies?: CheckboxFrequency[];
  textAnalyses?: TextAnalysis[];
  selectedVariables: string[]; // 선택 순서 유지용
  isPreviewMode: boolean;
}

// 통합 결과 타입 (선택 순서 정렬용)
type CombinedResult =
  | { type: 'stat'; data: DescriptiveStats; order: number }
  | { type: 'frequency'; data: CategoryFrequency; order: number }
  | { type: 'checkbox'; data: CheckboxFrequency; order: number }
  | { type: 'text'; data: TextAnalysis; order: number };

// 툴팁 설명
const TOOLTIPS: Record<string, string> = {
  mean: '평균은 모든 값을 더한 뒤 개수로 나눈 값이에요. 데이터의 중심을 나타내요.',
  median: '중앙값은 데이터를 크기 순으로 나열했을 때 가운데 있는 값이에요.',
  mode: '최빈값은 가장 많이 나타나는 값이에요.',
  sd: '표준편차는 데이터가 평균에서 얼마나 떨어져 있는지를 보여줘요. 숫자가 크면 응답이 다양해요.',
  variance: '분산은 표준편차의 제곱이에요. 데이터의 퍼짐 정도를 나타내요.',
  skewness: '왜도는 분포가 좌우로 치우친 정도예요. 0이면 대칭, 양수면 오른쪽으로 치우쳐 있어요.',
  kurtosis: '첨도는 분포의 뾰족한 정도예요. 0에 가까우면 정규분포와 비슷해요.',
  ci95: '95% 신뢰구간은 실제 모집단 평균이 이 범위 안에 있을 확률이 95%라는 뜻이에요.',
};

// 정규성 상태 계산
type NormalityStatus = 'normal' | 'mild' | 'moderate' | 'severe';

function calculateNormalityStatus(skewness: number, kurtosis: number): { status: NormalityStatus; label: string; color: string; description: string } {
  const absSkew = Math.abs(skewness);
  const absKurt = Math.abs(kurtosis);

  if (absSkew < 0.5 && absKurt < 1) {
    return {
      status: 'normal',
      label: '정규',
      color: 'bg-green-100 text-green-700 border-green-200',
      description: '정규분포에 가깝습니다. 모수 검정(t-test, ANOVA, Pearson 상관) 사용 가능합니다.',
    };
  } else if (absSkew < 1 && absKurt < 2) {
    return {
      status: 'mild',
      label: '약간',
      color: 'bg-yellow-100 text-yellow-700 border-yellow-200',
      description: '약간 치우쳐 있지만, 표본이 크면(n>30) 모수 검정을 사용할 수 있습니다.',
    };
  } else if (absSkew < 2 && absKurt < 4) {
    return {
      status: 'moderate',
      label: '비정규',
      color: 'bg-orange-100 text-orange-700 border-orange-200',
      description: '정규분포에서 벗어나 있습니다. 비모수 검정(Mann-Whitney, Kruskal-Wallis) 권장됩니다.',
    };
  } else {
    return {
      status: 'severe',
      label: '심한',
      color: 'bg-red-100 text-red-700 border-red-200',
      description: '심하게 치우친 분포입니다. 비모수 검정을 사용하거나 데이터 변환을 고려하세요.',
    };
  }
}

function StatItem({
  label,
  value,
  tooltipKey,
}: {
  label: string;
  value: string | number;
  tooltipKey?: string;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <div className="flex items-center gap-1">
        <span className="text-gray-600">{label}</span>
        {tooltipKey && TOOLTIPS[tooltipKey] && (
          <div className="group relative">
            <Info className="w-3.5 h-3.5 text-gray-400 cursor-help" />
            <div className="absolute bottom-full left-0 mb-2 w-64 p-3 bg-gray-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              {TOOLTIPS[tooltipKey]}
            </div>
          </div>
        )}
      </div>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );
}

// 차트 복사 래퍼
function ChartWithCopy({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const chartRef = useRef<HTMLDivElement>(null);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-gray-800">{title}</h4>
        <CopyButton type="chart" targetRef={chartRef} />
      </div>
      <div ref={chartRef} className="bg-white p-2">
        {children}
      </div>
    </div>
  );
}

// 리커트 히스토그램용 차트 래퍼 (인라인 라벨 편집 포함)
function LikertChartWithCopy({
  title,
  variableName,
  scaleSize,
  currentLabels,
  children,
}: {
  title: string;
  variableName: string;
  scaleSize: number;
  currentLabels: { [point: number]: string } | null;
  children: React.ReactNode;
}) {
  const chartRef = useRef<HTMLDivElement>(null);
  const setVariableLikertLabels = useStore((state) => state.setVariableLikertLabels);
  const likertSettings = useStore((state) => state.likertSettings);

  // 현재 라벨 상태 (로컬)
  const [labels, setLabels] = useState<{ [point: number]: string }>(() => {
    if (currentLabels) return { ...currentLabels };
    // 기본값으로 초기화
    const defaults: { [point: number]: string } = {};
    for (let i = 1; i <= scaleSize; i++) {
      defaults[i] = likertSettings.globalDefaults[scaleSize]?.[i] || '';
    }
    return defaults;
  });

  // currentLabels가 변경되면 로컬 상태 업데이트
  useEffect(() => {
    if (currentLabels) {
      setLabels({ ...currentLabels });
    } else {
      const defaults: { [point: number]: string } = {};
      for (let i = 1; i <= scaleSize; i++) {
        defaults[i] = likertSettings.globalDefaults[scaleSize]?.[i] || '';
      }
      setLabels(defaults);
    }
  }, [currentLabels, scaleSize, likertSettings.globalDefaults]);

  // 라벨 변경 핸들러 (입력 시 바로 저장)
  const handleLabelChange = (point: number, value: string) => {
    const newLabels = { ...labels, [point]: value };
    setLabels(newLabels);
    // 변수별 라벨로 저장
    setVariableLikertLabels(variableName, newLabels);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-gray-800">{title}</h4>
        <CopyButton type="chart" targetRef={chartRef} />
      </div>
      <div ref={chartRef} className="bg-white p-2">
        {children}
      </div>
      {/* 인라인 라벨 편집 */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-xs text-gray-500 mb-2">척도 라벨 (각 점수의 의미를 입력하세요)</p>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(scaleSize, 5)}, 1fr)` }}>
          {Array.from({ length: scaleSize }, (_, i) => i + 1).map((point) => (
            <div key={point} className="flex flex-col items-center gap-1">
              <span className="w-6 h-6 flex items-center justify-center bg-blue-100 text-blue-700 font-medium rounded text-xs">
                {point}
              </span>
              <input
                type="text"
                value={labels[point] || ''}
                onChange={(e) => handleLabelChange(point, e.target.value)}
                placeholder={point === 1 ? '예: 전혀 아니다' : point === scaleSize ? '예: 매우 그렇다' : ''}
                className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-center"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 테이블 복사 래퍼
function TableWithCopy({
  title,
  headers,
  rows,
  children,
}: {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  children: React.ReactNode;
}) {
  const tableRef = useRef<HTMLDivElement>(null);

  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-gray-800">{title}</h4>
        <CopyButton type="table" targetRef={tableRef} tableData={{ headers, rows }} />
      </div>
      <div ref={tableRef}>
        {children}
      </div>
    </div>
  );
}

export function DescriptiveResult({
  stats,
  frequencies,
  checkboxFrequencies = [],
  textAnalyses = [],
  selectedVariables,
  isPreviewMode,
}: DescriptiveResultProps) {
  const getLikertLabels = useStore((state) => state.getLikertLabels);
  const sampledDataset = useStore((state) => state.sampledDataset);

  // 변수 정보 조회 헬퍼
  const getVariableInfo = (variableName: string) => {
    return sampledDataset?.variables.find((v) => v.name === variableName);
  };

  // 데이터에서 척도 크기 계산 (리커트 척도용)
  const getScaleSize = (values: number[]): number => {
    if (values.length === 0) return 5;
    const min = Math.min(...values);
    const max = Math.max(...values);
    return Math.ceil(max) - Math.floor(min) + 1;
  };

  // 선택 순서 가져오기 (최근 선택한 변수가 높은 order를 가짐)
  const getOrder = (variableName: string): number => {
    const idx = selectedVariables.indexOf(variableName);
    // 새로 추가된 변수는 배열 끝에 추가되므로, idx가 클수록 최근 선택
    return idx === -1 ? -1 : idx;
  };

  // 모든 결과를 통합하여 선택 순서대로 정렬
  const combinedResults: CombinedResult[] = [
    ...stats.map((s) => ({ type: 'stat' as const, data: s, order: getOrder(s.variable) })),
    ...frequencies.map((f) => ({ type: 'frequency' as const, data: f, order: getOrder(f.variable) })),
    ...checkboxFrequencies.map((c) => ({ type: 'checkbox' as const, data: c, order: getOrder(c.variable) })),
    ...textAnalyses.map((t) => ({ type: 'text' as const, data: t, order: getOrder(t.variable) })),
  ].sort((a, b) => b.order - a.order);

  // 연속형 변수 결과 렌더링
  const renderStatResult = (stat: DescriptiveStats) => {
    const isLikert = stat.questionType === 'likert' && stat.measurementLevel === 'interval';
    const scaleSize = isLikert ? getScaleSize(stat.values) : 5;
    const likertLabels = isLikert ? getLikertLabels(stat.variable, scaleSize) : null;
    const normalityInfo = calculateNormalityStatus(stat.skewness, stat.kurtosis);

    return (
      <ResultCard
        key={stat.variable}
        id={`result-${stat.variable}`}
        title={`${stat.variable} - 기술통계`}
        isPreviewMode={isPreviewMode}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-800">통계량</h4>
              {/* 정규성 배지 */}
              <div className="group relative">
                <span className={`px-2.5 py-1 text-xs font-medium rounded-full border ${normalityInfo.color}`}>
                  정규성: {normalityInfo.label}
                </span>
                <div className="absolute bottom-full right-0 mb-2 w-64 p-3 bg-gray-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                  {normalityInfo.description}
                </div>
              </div>
            </div>
            <StatItem label="응답 수 (N)" value={stat.n} />
            <StatItem label="평균 (Mean)" value={stat.mean.toFixed(2)} tooltipKey="mean" />
            <StatItem label="중앙값 (Median)" value={stat.median.toFixed(2)} tooltipKey="median" />
            <StatItem label="최빈값 (Mode)" value={stat.mode !== null ? stat.mode.toFixed(2) : '-'} tooltipKey="mode" />
            <StatItem label="표준편차 (SD)" value={stat.sd.toFixed(2)} tooltipKey="sd" />
            <StatItem label="분산 (Variance)" value={stat.variance.toFixed(2)} tooltipKey="variance" />
            <StatItem label="최솟값" value={stat.min.toFixed(2)} />
            <StatItem label="최댓값" value={stat.max.toFixed(2)} />
            <StatItem label="왜도 (Skewness)" value={stat.skewness.toFixed(2)} tooltipKey="skewness" />
            <StatItem label="첨도 (Kurtosis)" value={stat.kurtosis.toFixed(2)} tooltipKey="kurtosis" />
            <StatItem label="95% 신뢰구간" value={`[${stat.ci95Lower.toFixed(2)}, ${stat.ci95Upper.toFixed(2)}]`} tooltipKey="ci95" />
          </div>
          {isLikert ? (
            <LikertChartWithCopy title="분포" variableName={stat.variable} scaleSize={scaleSize} currentLabels={likertLabels}>
              <Histogram data={stat.values} xLabel="응답 값" isLikert={true} likertLabels={likertLabels || undefined} />
            </LikertChartWithCopy>
          ) : (
            <ChartWithCopy title="분포">
              <Histogram data={stat.values} xLabel={stat.variable} isLikert={false} />
            </ChartWithCopy>
          )}
        </div>
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-medium text-blue-800 mb-2">해석</h4>
          <p className="text-blue-700 text-sm">{interpretDescriptive(stat)}</p>
        </div>
        <div className="mt-4 p-4 bg-gray-100 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-800">논문에 이렇게 쓸 수 있어요</h4>
            <TextCopyButton text={generateDescriptiveSentence(stat)} />
          </div>
          <p className="text-gray-700 text-sm font-mono">{generateDescriptiveSentence(stat)}</p>
        </div>
      </ResultCard>
    );
  };

  // 범주형 변수 결과 렌더링
  const renderFrequencyResult = (freq: CategoryFrequency) => {
    const variableInfo = getVariableInfo(freq.variable);
    // 객관식 또는 이분형 문항은 파이차트로 표시
    const usePieChart = (variableInfo?.questionType === 'multiple-choice' || variableInfo?.questionType === 'dichotomous')
      && variableInfo?.measurementLevel === 'nominal';

    return (
      <ResultCard key={freq.variable} id={`result-${freq.variable}`} title={`${freq.variable} - 빈도분석`} isPreviewMode={isPreviewMode}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TableWithCopy title="빈도표" headers={['값', '빈도', '비율']} rows={freq.categories.map((cat) => [cat.value, cat.count, `${cat.percentage.toFixed(1)}%`])}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 text-gray-600">값</th>
                  <th className="text-right py-2 text-gray-600">빈도</th>
                  <th className="text-right py-2 text-gray-600">비율</th>
                </tr>
              </thead>
              <tbody>
                {freq.categories.map((cat) => (
                  <tr key={cat.value} className="border-b border-gray-100">
                    <td className="py-2 text-gray-800">{cat.value}</td>
                    <td className="py-2 text-right text-gray-800">{cat.count}</td>
                    <td className="py-2 text-right text-gray-800">{cat.percentage.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWithCopy>
          <ChartWithCopy title="분포">
            {usePieChart ? (
              <PieChart data={freq.categories.map((c) => ({ name: c.value, value: c.count, percentage: c.percentage }))} />
            ) : (
              <BarChart data={freq.categories.map((c) => ({ name: c.value, value: c.count, percentage: c.percentage }))} />
            )}
          </ChartWithCopy>
        </div>
      </ResultCard>
    );
  };

  // 체크박스 변수 결과 렌더링
  const renderCheckboxResult = (checkboxFreq: CheckboxFrequency) => (
    <ResultCard key={checkboxFreq.variable} id={`result-${checkboxFreq.variable}`} title={`${checkboxFreq.variable} - 복수선택 빈도분석`} isPreviewMode={isPreviewMode}>
      <div className="space-y-4">
        <div className="p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-700">
            복수선택 문항입니다. 각 선택지별 응답 수와 비율을 보여줍니다.
            <br /><span className="text-blue-600">(총 응답자: {checkboxFreq.totalRespondents}명, 비율은 응답자 대비 %)</span>
          </p>
        </div>
        <ChartWithCopy title="선택지별 응답 비율">
          <HorizontalBarChart data={checkboxFreq.choices.map((c) => ({ name: c.value, value: c.count, percentage: c.percentage }))} />
        </ChartWithCopy>
        <TableWithCopy title="빈도표" headers={['선택지', '응답 수', '응답자 대비 비율']} rows={checkboxFreq.choices.map((choice) => [choice.value, `${choice.count}명`, `${choice.percentage.toFixed(1)}%`])}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 text-gray-600">선택지</th>
                <th className="text-right py-2 text-gray-600">응답 수</th>
                <th className="text-right py-2 text-gray-600">응답자 대비 비율</th>
              </tr>
            </thead>
            <tbody>
              {checkboxFreq.choices.map((choice) => (
                <tr key={choice.value} className="border-b border-gray-100">
                  <td className="py-2 text-gray-800">{choice.value}</td>
                  <td className="py-2 text-right text-gray-800">{choice.count}명</td>
                  <td className="py-2 text-right text-gray-800">{choice.percentage.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWithCopy>
      </div>
    </ResultCard>
  );

  // 주관식 변수 결과 렌더링
  const renderTextResult = (textAnalysis: TextAnalysis) => {
    const wordCloudColors = ['bg-blue-500', 'bg-blue-400', 'bg-indigo-500', 'bg-indigo-400', 'bg-purple-500', 'bg-purple-400', 'bg-violet-500', 'bg-violet-400', 'bg-cyan-500', 'bg-cyan-400', 'bg-teal-500', 'bg-teal-400', 'bg-emerald-500', 'bg-emerald-400', 'bg-green-500'];

    return (
      <ResultCard key={textAnalysis.variable} id={`result-${textAnalysis.variable}`} title={`${textAnalysis.variable} - 주관식 응답 분석`} isPreviewMode={isPreviewMode}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <p className="text-sm text-blue-600 mb-1">총 응답 수</p>
              <p className="text-2xl font-bold text-blue-800">{textAnalysis.totalResponses}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <p className="text-sm text-green-600 mb-1">유효 응답 수</p>
              <p className="text-2xl font-bold text-green-800">{textAnalysis.validResponses}</p>
              <p className="text-xs text-green-500">({((textAnalysis.validResponses / textAnalysis.totalResponses) * 100).toFixed(1)}%)</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 text-center">
              <p className="text-sm text-purple-600 mb-1">평균 응답 길이</p>
              <p className="text-2xl font-bold text-purple-800">{textAnalysis.avgLength}</p>
              <p className="text-xs text-purple-500">글자</p>
            </div>
          </div>

          {textAnalysis.wordFrequency.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="w-5 h-5 text-gray-600" />
                <h4 className="font-semibold text-gray-800">주요 단어 빈도</h4>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {textAnalysis.wordFrequency.slice(0, 15).map((item, idx) => {
                  const maxCount = textAnalysis.wordFrequency[0].count;
                  const minCount = textAnalysis.wordFrequency[textAnalysis.wordFrequency.length - 1].count;
                  const ratio = maxCount === minCount ? 1 : (item.count - minCount) / (maxCount - minCount);
                  const fontSize = 0.8 + ratio * 0.7;
                  return (
                    <span key={item.word} className={`${wordCloudColors[idx % wordCloudColors.length]} text-white px-3 py-1 rounded-full font-medium`} style={{ fontSize: `${fontSize}rem` }} title={`${item.count}회`}>
                      {item.word} ({item.count})
                    </span>
                  );
                })}
              </div>
              <TableWithCopy title="단어 빈도표" headers={['순위', '단어', '빈도']} rows={textAnalysis.wordFrequency.slice(0, 10).map((item, idx) => [idx + 1, item.word, item.count])}>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-center py-2 text-gray-600 w-16">순위</th>
                      <th className="text-left py-2 text-gray-600">단어</th>
                      <th className="text-right py-2 text-gray-600 w-20">빈도</th>
                    </tr>
                  </thead>
                  <tbody>
                    {textAnalysis.wordFrequency.slice(0, 10).map((item, idx) => (
                      <tr key={item.word} className="border-b border-gray-100">
                        <td className="py-2 text-center text-gray-500">{idx + 1}</td>
                        <td className="py-2 text-gray-800 font-medium">{item.word}</td>
                        <td className="py-2 text-right text-gray-800">{item.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWithCopy>
            </div>
          )}

          {textAnalysis.sampleResponses.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-gray-600" />
                  <h4 className="font-semibold text-gray-800">전체 응답 ({textAnalysis.sampleResponses.length}개)</h4>
                </div>
                <span className="text-xs text-gray-500">스크롤하여 모든 응답 확인</span>
              </div>
              <div className="space-y-2 max-h-[500px] overflow-y-auto border border-gray-200 rounded-lg bg-white p-3">
                {textAnalysis.sampleResponses.map((response, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors">
                    <div className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-7 h-7 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-medium">{idx + 1}</span>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap flex-1">{response}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <p className="text-sm text-yellow-800">
              <strong>참고:</strong> 주관식 응답은 단어 빈도 분석을 통해 핵심 키워드를 파악할 수 있습니다.
              더 정교한 텍스트 분석(감성 분석, 토픽 모델링 등)이 필요한 경우 전문 텍스트 분석 도구를 활용하세요.
            </p>
          </div>
        </div>
      </ResultCard>
    );
  };

  return (
    <div className="space-y-6">
      {combinedResults.map((result) => {
        switch (result.type) {
          case 'stat': return renderStatResult(result.data);
          case 'frequency': return renderFrequencyResult(result.data);
          case 'checkbox': return renderCheckboxResult(result.data);
          case 'text': return renderTextResult(result.data);
        }
      })}
    </div>
  );
}
