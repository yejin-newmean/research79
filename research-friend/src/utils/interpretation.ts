import type {
  DescriptiveStats,
  TTestResult,
  AnovaResult,
  RegressionResult,
} from '../types';

// 숫자 포맷
function fmt(num: number, decimals: number = 2): string {
  return num.toFixed(decimals);
}

// p-value 포맷
function fmtP(p: number): string {
  if (p < 0.001) return '< .001';
  return `= ${fmt(p, 3).replace(/^0\./, '.')}`;
}

// 상관계수 해석
function interpretCorrelation(r: number): string {
  const absR = Math.abs(r);
  if (absR >= 0.7) return '강한';
  if (absR >= 0.4) return '중간 정도의';
  if (absR >= 0.2) return '약한';
  return '거의 없는';
}

// 유의성 해석
function isSignificant(p: number, alpha: number = 0.05): boolean {
  return p < alpha;
}

// 기술통계 해석
export function interpretDescriptive(stats: DescriptiveStats): string {
  const { variable, n, mean, sd, skewness } = stats;

  let interpretation = `${variable} 변수의 응답자 ${n}명의 평균은 ${fmt(mean)}(SD = ${fmt(sd)})입니다.`;

  if (Math.abs(skewness) > 1) {
    interpretation +=
      skewness > 0
        ? ' 분포가 오른쪽으로 치우쳐 있습니다.'
        : ' 분포가 왼쪽으로 치우쳐 있습니다.';
  } else {
    interpretation += ' 분포가 대체로 대칭적입니다.';
  }

  return interpretation;
}

// 기술통계 논문용 문장
export function generateDescriptiveSentence(stats: DescriptiveStats): string {
  const { variable, n, mean, sd, ci95Lower, ci95Upper } = stats;
  return `${variable}의 평균은 ${fmt(mean)}(SD = ${fmt(sd)}, 95% CI [${fmt(ci95Lower)}, ${fmt(ci95Upper)}], N = ${n})이었다.`;
}

// 상관분석 해석
export function interpretCorrelationResult(
  var1: string,
  var2: string,
  r: number,
  p: number,
  _n: number
): string {
  const strength = interpretCorrelation(r);
  const direction = r > 0 ? '양의' : r < 0 ? '음의' : '';
  const sig = isSignificant(p);

  let interpretation = `${var1}과(와) ${var2} 간에는 ${strength} ${direction} 상관관계가 있습니다 (r = ${fmt(r)}).`;

  if (sig) {
    interpretation += ` 이 결과는 통계적으로 유의합니다 (p ${fmtP(p)}).`;
    if (r > 0) {
      interpretation += ` 즉, ${var1}이(가) 높을수록 ${var2}도 높아지는 경향이 있습니다.`;
    } else if (r < 0) {
      interpretation += ` 즉, ${var1}이(가) 높을수록 ${var2}은(는) 낮아지는 경향이 있습니다.`;
    }
  } else {
    interpretation += ' 그러나 이 결과는 통계적으로 유의하지 않습니다.';
  }

  return interpretation;
}

// 상관분석 논문용 문장
export function generateCorrelationSentence(
  var1: string,
  var2: string,
  r: number,
  p: number
): string {
  const rStr = fmt(r).replace(/^0\./, '.').replace(/^-0\./, '-.');
  return `${var1}과(와) ${var2} 간의 상관관계를 분석한 결과, 통계적으로 ${isSignificant(p) ? '유의한' : '유의하지 않은'} 상관관계가 나타났다 (r = ${rStr}, p ${fmtP(p)}).`;
}

// t-test 해석
export function interpretTTest(result: TTestResult): string {
  const { group1, group2, tStatistic, df, pValue, testVariable, type } = result;
  const sig = isSignificant(pValue);

  let interpretation = '';

  if (type === 'independent') {
    interpretation = `${group1.name} 집단(M = ${fmt(group1.mean)}, SD = ${fmt(group1.sd)})과 ${group2.name} 집단(M = ${fmt(group2.mean)}, SD = ${fmt(group2.sd)})의 ${testVariable} 점수를 비교한 결과, `;
  } else {
    interpretation = `${group1.name}(M = ${fmt(group1.mean)}, SD = ${fmt(group1.sd)})과 ${group2.name}(M = ${fmt(group2.mean)}, SD = ${fmt(group2.sd)})을 비교한 결과, `;
  }

  if (sig) {
    const higher = group1.mean > group2.mean ? group1.name : group2.name;
    interpretation += `두 집단 간 평균 차이가 통계적으로 유의했습니다 (t(${fmt(df, 0)}) = ${fmt(tStatistic)}, p ${fmtP(pValue)}). ${higher} 집단이 더 높은 점수를 보였습니다.`;
  } else {
    interpretation += `두 집단 간 평균 차이가 통계적으로 유의하지 않았습니다 (t(${fmt(df, 0)}) = ${fmt(tStatistic)}, p ${fmtP(pValue)}).`;
  }

  return interpretation;
}

// t-test 논문용 문장 (z-test, Mann-Whitney U 포함)
export function generateTTestSentence(result: TTestResult): string {
  const { group1, group2, tStatistic, df, pValue, type, testMethod, uStatistic } = result;
  const sig = isSignificant(pValue);

  // 검정 방법에 따라 다른 형식 사용
  if (testMethod === 'mannwhitney') {
    // Mann-Whitney U 검정
    return `Mann-Whitney U 검정 결과, ${group1.name} 집단(M = ${fmt(group1.mean)}, SD = ${fmt(group1.sd)}, n = ${group1.n})과 ${group2.name} 집단(M = ${fmt(group2.mean)}, SD = ${fmt(group2.sd)}, n = ${group2.n})의 차이는 통계적으로 ${sig ? '유의하였다' : '유의하지 않았다'}, U = ${fmt(uStatistic || 0, 1)}, z = ${fmt(tStatistic)}, p ${fmtP(pValue)}.`;
  }

  if (testMethod === 'ztest') {
    // z-test
    return `z검정 결과, ${group1.name} 집단(M = ${fmt(group1.mean)}, SD = ${fmt(group1.sd)}, n = ${group1.n})과 ${group2.name} 집단(M = ${fmt(group2.mean)}, SD = ${fmt(group2.sd)}, n = ${group2.n})의 평균 차이는 통계적으로 ${sig ? '유의하였다' : '유의하지 않았다'}, z = ${fmt(tStatistic)}, p ${fmtP(pValue)}.`;
  }

  // t-test (기본)
  if (type === 'independent') {
    return `독립표본 t검정 결과, ${group1.name} 집단(M = ${fmt(group1.mean)}, SD = ${fmt(group1.sd)})과 ${group2.name} 집단(M = ${fmt(group2.mean)}, SD = ${fmt(group2.sd)})의 평균 차이는 통계적으로 ${sig ? '유의하였다' : '유의하지 않았다'}, t(${fmt(df, 0)}) = ${fmt(tStatistic)}, p ${fmtP(pValue)}.`;
  } else {
    return `대응표본 t검정 결과, ${group1.name}(M = ${fmt(group1.mean)}, SD = ${fmt(group1.sd)})과 ${group2.name}(M = ${fmt(group2.mean)}, SD = ${fmt(group2.sd)})의 차이는 통계적으로 ${sig ? '유의하였다' : '유의하지 않았다'}, t(${fmt(df, 0)}) = ${fmt(tStatistic)}, p ${fmtP(pValue)}.`;
  }
}

// ANOVA 해석
export function interpretAnova(result: AnovaResult): string {
  const { groupVariable, testVariable, groups, fStatistic, dfBetween, dfWithin, pValue, postHoc } = result;
  const sig = isSignificant(pValue);

  let interpretation = `${groupVariable}에 따른 ${testVariable}의 차이를 분석한 결과, `;

  if (sig) {
    interpretation += `집단 간 유의한 차이가 있었습니다 (F(${dfBetween}, ${dfWithin}) = ${fmt(fStatistic)}, p ${fmtP(pValue)}).\n\n`;

    // 집단별 평균
    interpretation += '각 집단의 평균:\n';
    groups.forEach((g) => {
      interpretation += `• ${g.name}: M = ${fmt(g.mean)}, SD = ${fmt(g.sd)}\n`;
    });

    // 사후검정 결과
    const sigPairs = postHoc.filter((p) => p.significant);
    if (sigPairs.length > 0) {
      interpretation += '\n사후검정 결과:\n';
      sigPairs.forEach((p) => {
        const direction = p.meanDiff > 0 ? '높음' : '낮음';
        interpretation += `• ${p.group1} vs ${p.group2}: ${p.group1}이(가) ${Math.abs(p.meanDiff).toFixed(2)}만큼 ${direction} (p ${fmtP(p.pValue)})\n`;
      });
    }
  } else {
    interpretation += `집단 간 유의한 차이가 없었습니다 (F(${dfBetween}, ${dfWithin}) = ${fmt(fStatistic)}, p ${fmtP(pValue)}).`;
  }

  return interpretation;
}

// ANOVA 논문용 문장
export function generateAnovaSentence(result: AnovaResult): string {
  const { groupVariable, fStatistic, dfBetween, dfWithin, pValue, etaSquared } = result;
  const sig = isSignificant(pValue);

  return `${groupVariable}에 따른 차이를 검증하기 위해 일원분산분석을 실시한 결과, 집단 간 차이가 통계적으로 ${sig ? '유의하였다' : '유의하지 않았다'}, F(${dfBetween}, ${dfWithin}) = ${fmt(fStatistic)}, p ${fmtP(pValue)}, η² = ${fmt(etaSquared, 3)}.`;
}

// 회귀분석 해석
export function interpretRegression(result: RegressionResult): string {
  const { dependent, independents, rSquared, fStatistic, fPValue, coefficients } = result;
  const sig = isSignificant(fPValue);

  let interpretation = `${independents.join(', ')}이(가) ${dependent}에 미치는 영향을 분석한 결과, `;

  if (sig) {
    interpretation += `회귀모형은 통계적으로 유의했습니다 (F = ${fmt(fStatistic)}, p ${fmtP(fPValue)}). 이 모형은 ${dependent} 변동의 ${fmt(rSquared * 100, 1)}%를 설명합니다.\n\n`;

    interpretation += '각 변수의 영향:\n';
    coefficients.slice(1).forEach((c) => {
      const sigC = isSignificant(c.pValue);
      interpretation += `• ${c.variable}: `;
      if (sigC) {
        const direction = c.b > 0 ? '높일수록' : '낮출수록';
        interpretation += `${c.variable}이(가) ${direction} ${dependent}이(가) ${c.b > 0 ? '증가' : '감소'}합니다 (β = ${fmt(c.beta)}, p ${fmtP(c.pValue)})\n`;
      } else {
        interpretation += `통계적으로 유의한 영향이 없습니다 (β = ${fmt(c.beta)}, p ${fmtP(c.pValue)})\n`;
      }
    });
  } else {
    interpretation += `회귀모형은 통계적으로 유의하지 않았습니다 (F = ${fmt(fStatistic)}, p ${fmtP(fPValue)}).`;
  }

  return interpretation;
}

// 회귀분석 논문용 문장
export function generateRegressionSentence(result: RegressionResult): string {
  const { dependent, rSquared, adjustedRSquared, fStatistic, fPValue, coefficients, n } = result;
  const sig = isSignificant(fPValue);

  let sentence = `${dependent}에 대한 ${result.independents.length > 1 ? '다중' : '단순'} 회귀분석 결과, 회귀모형은 통계적으로 ${sig ? '유의하였으며' : '유의하지 않았으며'} (F = ${fmt(fStatistic)}, p ${fmtP(fPValue)}), 설명력(R²)은 ${fmt(rSquared * 100, 1)}%였다 (수정된 R² = ${fmt(adjustedRSquared * 100, 1)}%, N = ${n}).`;

  if (sig) {
    const sigCoeffs = coefficients.slice(1).filter((c) => isSignificant(c.pValue));
    if (sigCoeffs.length > 0) {
      sentence += ` 유의한 예측변수는 `;
      sentence += sigCoeffs
        .map((c) => `${c.variable}(β = ${fmt(c.beta)}, p ${fmtP(c.pValue)})`)
        .join(', ');
      sentence += '이었다.';
    }
  }

  return sentence;
}
