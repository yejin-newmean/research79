import * as XLSX from 'xlsx';
import type { Dataset, Variable, VariableType, QuestionType, MeasurementLevel } from '../types';

// 중복 헤더명 처리 - 고유한 이름으로 변환
function makeUniqueHeaders(headers: string[]): string[] {
  const counts: Record<string, number> = {};
  return headers.map((header) => {
    const trimmed = header.trim();
    if (counts[trimmed] === undefined) {
      counts[trimmed] = 0;
      return trimmed;
    } else {
      counts[trimmed]++;
      return `${trimmed}_${counts[trimmed]}`;
    }
  });
}

// 값이 순수 숫자인지 확인 (엄격한 검사)
// "20-29세" → false, "5년 이상" → false, "123" → true, "3.14" → true
function isStrictlyNumeric(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') return false;
  // 숫자, 소수점, 부호만 허용
  return /^-?\d+(\.\d+)?$/.test(trimmed);
}

// CSV 파싱 (멀티라인 필드 지원)
function parseCSV(text: string): Record<string, string | number | null>[] {
  // 멀티라인 필드를 고려하여 레코드 단위로 분리
  const records = parseCSVRecords(text);
  if (records.length < 2) return [];

  // 첫 번째 레코드를 헤더로 사용
  const rawHeaders = records[0];
  const headers = makeUniqueHeaders(rawHeaders);
  const rows: Record<string, string | number | null>[] = [];

  for (let i = 1; i < records.length; i++) {
    const values = records[i];
    const row: Record<string, string | number | null> = {};

    headers.forEach((header, index) => {
      const value = values[index]?.trim() ?? '';
      if (value === '') {
        row[header] = null;
      } else if (isStrictlyNumeric(value)) {
        // 순수 숫자인 경우에만 숫자로 변환
        row[header] = parseFloat(value);
      } else {
        row[header] = value;
      }
    });

    rows.push(row);
  }

  return rows;
}

// CSV 레코드 파싱 (멀티라인 quoted 필드 지원)
function parseCSVRecords(text: string): string[][] {
  const records: string[][] = [];
  let currentRecord: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        // 다음 문자도 "이면 escaped quote
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 2;
          continue;
        } else {
          // 따옴표 종료
          inQuotes = false;
          i++;
          continue;
        }
      } else {
        // 따옴표 안에서는 모든 문자 포함 (줄바꿈 포함)
        currentField += char;
        i++;
        continue;
      }
    }

    // 따옴표 밖에서의 처리
    if (char === '"') {
      inQuotes = true;
      i++;
    } else if (char === ',') {
      currentRecord.push(currentField.trim());
      currentField = '';
      i++;
    } else if (char === '\r' || char === '\n') {
      // 줄바꿈 처리
      if (char === '\r' && text[i + 1] === '\n') {
        i++; // \r\n 처리
      }
      // 레코드 완료
      currentRecord.push(currentField.trim());
      if (currentRecord.some(f => f !== '')) {
        records.push(currentRecord);
      }
      currentRecord = [];
      currentField = '';
      i++;
    } else {
      currentField += char;
      i++;
    }
  }

  // 마지막 레코드 처리
  if (currentField !== '' || currentRecord.length > 0) {
    currentRecord.push(currentField.trim());
    if (currentRecord.some(f => f !== '')) {
      records.push(currentRecord);
    }
  }

  return records;
}

// Excel 파싱
function parseExcel(buffer: ArrayBuffer): Record<string, string | number | null>[] {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  // raw 옵션으로 헤더를 직접 처리
  const rawData = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, {
    header: 1,
    defval: null,
  });

  if (rawData.length < 2) return [];

  // 첫 번째 행을 헤더로 사용하고 중복 처리
  const rawHeaders = (rawData[0] as (string | number | null)[]).map((h) =>
    h === null ? '' : String(h)
  );
  const headers = makeUniqueHeaders(rawHeaders);

  const rows: Record<string, string | number | null>[] = [];

  for (let i = 1; i < rawData.length; i++) {
    const rowData = rawData[i] as (string | number | null)[];
    const row: Record<string, string | number | null> = {};

    headers.forEach((header, index) => {
      const value = rowData[index];
      if (value === null || value === undefined || value === '') {
        row[header] = null;
      } else if (typeof value === 'number') {
        // Excel에서 이미 숫자로 파싱된 값은 그대로 유지
        row[header] = value;
      } else {
        const strValue = String(value).trim();
        // CSV와 동일하게 엄격한 숫자 검사 적용
        if (isStrictlyNumeric(strValue)) {
          row[header] = parseFloat(strValue);
        } else {
          row[header] = strValue;
        }
      }
    });

    rows.push(row);
  }

  return rows;
}

// 제외할 메타데이터 컬럼 패턴 (구글폼 등)
const EXCLUDED_COLUMN_PATTERNS = [
  /^timestamp$/i,
  /^타임스탬프$/i,
  /^응답\s*시간$/i,
  /^제출\s*시간$/i,
  /^email\s*address$/i,
  /^이메일\s*주소$/i,
  /^respondent\s*id$/i,
  /^응답자\s*id$/i,
];

// 메타데이터 컬럼인지 확인
function isMetadataColumn(columnName: string): boolean {
  return EXCLUDED_COLUMN_PATTERNS.some((pattern) => pattern.test(columnName.trim()));
}

// 컬럼 인덱스를 엑셀 스타일 문자로 변환 (0->A, 1->B, ..., 25->Z, 26->AA, ...)
function getColumnLetter(index: number): string {
  let result = '';
  let num = index;

  while (num >= 0) {
    result = String.fromCharCode((num % 26) + 65) + result;
    num = Math.floor(num / 26) - 1;
  }

  return result;
}

// 변수 타입 자동 감지 (컬럼명도 고려)
function detectVariableType(values: (string | number | null)[], columnName?: string): VariableType {
  const nonNullValues = values.filter((v) => v !== null && v !== '');

  if (nonNullValues.length === 0) return 'text';

  // 모든 값이 숫자인지 확인
  const numericCount = nonNullValues.filter((v) => typeof v === 'number').length;
  const numericRatio = numericCount / nonNullValues.length;

  // 고유값 개수
  const uniqueValues = new Set(nonNullValues);
  const uniqueCount = uniqueValues.size;

  // 80% 이상 숫자면 기본적으로 연속형
  if (numericRatio >= 0.8) {
    // 단, 컬럼명에 범주형 키워드가 있고 고유값이 적으면 범주형으로 처리
    // (연령대, 학력 등 숫자 코딩된 범주형 데이터)
    if (columnName && hasCategoricalKeyword(columnName) && uniqueCount <= 20) {
      return 'categorical';
    }
    return 'continuous';
  }

  // 고유값이 전체의 50% 미만이면 범주형
  if (uniqueCount < nonNullValues.length * 0.5) {
    return 'categorical';
  }

  // 그 외는 텍스트 (주관식)
  return 'text';
}

// 이분형 응답 패턴 (예/아니오 등)
const DICHOTOMOUS_PATTERNS = [
  ['예', '아니오'],
  ['예', '아니요'],
  ['네', '아니오'],
  ['네', '아니요'],
  ['yes', 'no'],
  ['true', 'false'],
  ['동의', '비동의'],
  ['동의함', '동의하지 않음'],
  ['남', '여'],
  ['남성', '여성'],
  ['male', 'female'],
];

// 숫자 코딩된 범주형 변수를 감지하기 위한 키워드 패턴
// 이 키워드가 컬럼명에 포함되어 있고 값이 숫자라면 범주형으로 처리
const CATEGORICAL_KEYWORDS = [
  /연령/,
  /나이/,
  /학력/,
  /학년/,
  /직업/,
  /직종/,
  /소득/,
  /수입/,
  /지역/,
  /거주/,
  /성별/,
  /결혼/,
  /혼인/,
  /종교/,
  /정치/,
  /선택/,
  /유형/,
  /분류/,
  /구분/,
  /범주/,
];

// 컬럼명이 범주형 키워드를 포함하는지 확인
function hasCategoricalKeyword(columnName: string): boolean {
  return CATEGORICAL_KEYWORDS.some((pattern) => pattern.test(columnName));
}

// 역코딩 문항 패턴 (부정 문항)
const REVERSE_CODED_PATTERNS = [
  // 명시적 역코딩 표시
  /\(R\)/i,           // (R), (r)
  /\(역\)/,           // (역)
  /\(역코딩\)/,       // (역코딩)
  /\(reverse\)/i,     // (reverse)
  /\*$/,              // 문항 끝에 * 표시
  /_R$/i,             // _R로 끝남
  /_역$/,             // _역으로 끝남

  // 부정적 키워드 (한국어)
  /않/,               // ~하지 않는다
  /없/,               // ~이 없다
  /못/,               // ~하지 못한다
  /싫/,               // 싫다
  /어렵/,             // 어렵다
  /힘들/,             // 힘들다
  /불안/,             // 불안하다
  /걱정/,             // 걱정된다
  /스트레스/,         // 스트레스
  /우울/,             // 우울하다
  /슬프/,             // 슬프다
  /피곤/,             // 피곤하다
  /지루/,             // 지루하다
  /짜증/,             // 짜증나다
  /화나/,             // 화난다
  /두렵/,             // 두렵다
  /무섭/,             // 무섭다
  /실패/,             // 실패하다
  /포기/,             // 포기하다
  /부정적/,           // 부정적

  // 부정적 키워드 (영어)
  /\bnot\b/i,         // not
  /\bnever\b/i,       // never
  /\brarely\b/i,      // rarely
  /\bdifficult\b/i,   // difficult
  /\bhard\b/i,        // hard
  /\banxious\b/i,     // anxious
  /\bworried\b/i,     // worried
  /\bstress/i,        // stress, stressed
  /\bdepressed\b/i,   // depressed
  /\bsad\b/i,         // sad
  /\btired\b/i,       // tired
  /\bbored\b/i,       // bored
  /\bangry\b/i,       // angry
  /\bafraid\b/i,      // afraid
  /\bscared\b/i,      // scared
  /\bfail/i,          // fail, failure
  /\bnegative\b/i,    // negative
  /\bunhappy\b/i,     // unhappy
  /\bdissatisf/i,     // dissatisfied
];

// 역코딩 문항인지 감지
function isReverseCodedItem(columnName: string): boolean {
  return REVERSE_CODED_PATTERNS.some((pattern) => pattern.test(columnName));
}

// 리커트 척도 패턴 감지 (숫자형)
function isLikertScale(values: (string | number | null)[]): boolean {
  const nonNullValues = values.filter((v) => v !== null && v !== '');
  if (nonNullValues.length === 0) return false;

  // 숫자 값만 추출
  const numericValues = nonNullValues
    .filter((v) => typeof v === 'number')
    .map((v) => v as number);

  if (numericValues.length < nonNullValues.length * 0.8) return false;

  const min = Math.min(...numericValues);
  const max = Math.max(...numericValues);
  const uniqueValues = new Set(numericValues);

  // 일반적인 리커트 척도 범위 (1-5, 1-7, 0-10, -3~+3 등)
  // 음수 척도도 지원 (예: -2 ~ +2, -3 ~ +3)
  const range = max - min;
  if (min >= -10 && max <= 10 && range <= 10 && uniqueValues.size >= 3 && uniqueValues.size <= 11) {
    // 연속적인 정수 값인지 확인
    const allIntegers = numericValues.every((v) => Number.isInteger(v));
    if (allIntegers) {
      return true;
    }
  }

  return false;
}

// 문자열 리커트 척도 키워드 (한국어 + 영어)
const LIKERT_KEYWORDS = [
  // 강도/정도 (한국어)
  '매우', '다소', '약간', '별로', '전혀', '조금',
  // 중립 (한국어)
  '보통', '중립', '중간',
  // 동의 (한국어)
  '그렇다', '그렇지 않다', '아니다', '동의',
  // 빈도 (한국어)
  '없다', '있다', '자주', '가끔', '거의', '항상', '종종',
  // 자신감 (한국어)
  '자신 있다', '자신 없다', '자신있다', '자신없다',
  // 중요도 (한국어)
  '중요하다', '중요하지 않다',
  // 긍정/부정 (한국어)
  '긍정적', '부정적',
  // 만족 (한국어)
  '만족', '불만족',
  // 의식 (한국어)
  '의식하', '의식하지',

  // 강도/정도 (English)
  'strongly', 'very', 'extremely', 'somewhat', 'slightly', 'moderately',
  'definitely', 'completely', 'totally', 'partially', 'a little', 'not at all',
  // 중립 (English)
  'neutral', 'neither',
  // 동의 (English)
  'agree', 'disagree',
  // 빈도 (English)
  'never', 'rarely', 'sometimes', 'often', 'always', 'frequently',
  'occasionally', 'seldom', 'usually',
  // 만족 (English)
  'satisfied', 'dissatisfied', 'unsatisfied',
  // 중요도 (English)
  'important', 'unimportant',
  // 긍정/부정 (English)
  'likely', 'unlikely', 'probable', 'improbable',
  // 기타 (English)
  'excellent', 'good', 'fair', 'poor', 'very poor',
];

// 문자열 리커트 척도 감지
function isStringLikertScale(values: (string | number | null)[]): boolean {
  const nonNullValues = values.filter((v) => v !== null && v !== '');
  if (nonNullValues.length === 0) return false;

  // 문자열 값만 추출
  const stringValues = nonNullValues.filter((v) => typeof v === 'string') as string[];

  // 80% 이상이 문자열이어야 함
  if (stringValues.length < nonNullValues.length * 0.8) return false;

  // 고유값 추출
  const uniqueValues = [...new Set(stringValues.map(v => v.toLowerCase().trim()))];

  // 고유값이 3~10개 사이여야 함 (리커트 척도 특성)
  if (uniqueValues.length < 3 || uniqueValues.length > 10) return false;

  // 고유값 중 리커트 키워드가 포함된 비율 확인
  const valuesWithKeyword = uniqueValues.filter(value =>
    LIKERT_KEYWORDS.some(keyword => value.includes(keyword))
  );

  // 50% 이상의 고유값에 리커트 키워드가 포함되어 있으면 문자열 리커트로 판단
  return valuesWithKeyword.length >= uniqueValues.length * 0.5;
}

// 문자열 리커트 응답의 순서 점수 계산 (한국어 + 영어)
function getLikertOrderScore(value: string): number {
  const lower = value.toLowerCase();

  // === 한국어 패턴 ===
  // 부정적/낮은 쪽 (1-2점)
  if (lower.includes('전혀') && (lower.includes('않') || lower.includes('없'))) return 1;
  if (lower.includes('거의') && (lower.includes('않') || lower.includes('없'))) return 1.5;
  if (lower.includes('별로')) return 2;
  if (lower.includes('매우') && (lower.includes('부정') || lower.includes('불만') || lower.includes('않') || lower.includes('없') || lower.includes('적다'))) return 1;
  if (lower.includes('다소') && (lower.includes('부정') || lower.includes('불만') || lower.includes('않') || lower.includes('적'))) return 2;
  if (lower.includes('약간') && (lower.includes('적') || lower.includes('않') || lower.includes('없'))) return 2;

  // 중립 (3점)
  if (lower.includes('보통') || lower.includes('중립') || lower.includes('중간')) return 3;

  // 긍정적/높은 쪽 (4-5점)
  if (lower.includes('약간') && (lower.includes('많') || lower.includes('있') || lower.includes('그렇'))) return 4;
  if (lower.includes('다소') && (lower.includes('긍정') || lower.includes('만족') || lower.includes('그렇') || lower.includes('의식'))) return 4;
  if (lower.includes('가끔')) return 2.5;
  if (lower.includes('자주')) return 4;
  if (lower.includes('거의') && lower.includes('매번')) return 4.5;
  if (lower.includes('매우') && (lower.includes('긍정') || lower.includes('만족') || lower.includes('그렇') || lower.includes('많') || lower.includes('있') || lower.includes('자신') || lower.includes('의식') || lower.includes('중요'))) return 5;
  if (lower.includes('항상')) return 5;

  // 특정 패턴
  if (lower.includes('그렇지 않') || lower.includes('아니')) return 2;
  if (lower.includes('그렇다') && !lower.includes('않') && !lower.includes('아니')) return 4;
  if (lower.includes('중요하다') && !lower.includes('않')) return 4;
  if (lower.includes('중요하지 않')) return 2;

  // === 영어 패턴 ===
  // 가장 부정적/낮은 쪽 (1점)
  if (lower.includes('strongly') && lower.includes('disagree')) return 1;
  if (lower.includes('not at all')) return 1;
  if (lower.includes('never')) return 1;
  if (lower.includes('very') && (lower.includes('dissatisfied') || lower.includes('poor') || lower.includes('unlikely'))) return 1;
  if (lower.includes('extremely') && (lower.includes('dissatisfied') || lower.includes('unlikely'))) return 1;
  if (lower.includes('completely') && lower.includes('disagree')) return 1;

  // 부정적/낮은 쪽 (2점)
  if (lower.includes('disagree') && !lower.includes('strongly') && !lower.includes('completely')) return 2;
  if (lower.includes('rarely') || lower.includes('seldom')) return 2;
  if (lower.includes('dissatisfied') && !lower.includes('very') && !lower.includes('extremely')) return 2;
  if (lower.includes('unlikely') && !lower.includes('very') && !lower.includes('extremely')) return 2;
  if (lower.includes('poor') && !lower.includes('very')) return 2;
  if (lower.includes('slightly') && lower.includes('disagree')) return 2;

  // 중립 (3점)
  if (lower.includes('neutral') || lower.includes('neither')) return 3;
  if (lower.includes('sometimes')) return 3;
  if (lower.includes('fair') && !lower.includes('un')) return 3;
  if (lower.includes('moderate') && !lower.includes('agree') && !lower.includes('disagree')) return 3;

  // 긍정적/높은 쪽 (4점)
  if (lower.includes('agree') && !lower.includes('disagree') && !lower.includes('strongly') && !lower.includes('completely')) return 4;
  if (lower.includes('often') || lower.includes('frequently') || lower.includes('usually')) return 4;
  if (lower.includes('satisfied') && !lower.includes('dis') && !lower.includes('very') && !lower.includes('extremely')) return 4;
  if (lower.includes('likely') && !lower.includes('un') && !lower.includes('very') && !lower.includes('extremely')) return 4;
  if (lower.includes('good') && !lower.includes('very')) return 4;
  if (lower.includes('somewhat') && lower.includes('agree')) return 4;

  // 가장 긍정적/높은 쪽 (5점)
  if (lower.includes('strongly') && lower.includes('agree')) return 5;
  if (lower.includes('completely') && lower.includes('agree')) return 5;
  if (lower.includes('always')) return 5;
  if (lower.includes('very') && (lower.includes('satisfied') || lower.includes('good') || lower.includes('likely'))) return 5;
  if (lower.includes('extremely') && (lower.includes('satisfied') || lower.includes('likely'))) return 5;
  if (lower.includes('excellent')) return 5;

  // 기본값 (중간)
  return 3;
}

// 문자열 리커트 → 숫자 매핑 생성
function createLikertMapping(values: (string | number | null)[]): Record<string, number> {
  // 고유한 문자열 값 추출
  const stringValues = values
    .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
    .map(v => v.trim());

  const uniqueValues = [...new Set(stringValues)];

  // 각 값에 순서 점수 부여
  const scoredValues = uniqueValues.map(value => ({
    value,
    score: getLikertOrderScore(value),
  }));

  // 점수 순으로 정렬
  scoredValues.sort((a, b) => a.score - b.score);

  // 1부터 시작하는 숫자로 매핑
  const mapping: Record<string, number> = {};
  scoredValues.forEach((item, index) => {
    mapping[item.value] = index + 1;
  });

  return mapping;
}

// 문자열 값을 숫자로 변환
function convertToNumericValues(
  values: (string | number | null)[],
  mapping: Record<string, number>
): (number | null)[] {
  return values.map(value => {
    if (value === null || value === '') return null;
    if (typeof value === 'number') return value;
    const trimmed = value.trim();
    return mapping[trimmed] ?? null;
  });
}

// 의미분별 척도 감지 (양극단 텍스트 라벨)
function isSemanticDifferential(
  columnName: string,
  values: (string | number | null)[]
): boolean {
  // 컬럼명에 양극단 표현이 있는지 확인 (예: "매우 불만족 - 매우 만족")
  const semanticPatterns = [
    /[-~]/,  // 하이픈이나 물결표로 양극단 표현
    /\[.*\]/,  // 대괄호 안에 척도 설명
  ];

  if (semanticPatterns.some((p) => p.test(columnName))) {
    // 값이 숫자형이면 의미분별 척도일 가능성
    const nonNullValues = values.filter((v) => v !== null && v !== '');
    const numericRatio =
      nonNullValues.filter((v) => typeof v === 'number').length /
      nonNullValues.length;
    if (numericRatio >= 0.8) {
      return true;
    }
  }

  return false;
}

// 괄호 안의 쉼표는 무시하고 복수선택 응답을 분리하는 함수
function splitCheckboxChoicesForDetection(value: string): string[] {
  const placeholders: Record<string, string> = {};
  let counter = 0;

  const temp = value.replace(/\([^)]*\)/g, (match) => {
    const key = `__PAREN_${counter}__`;
    placeholders[key] = match;
    counter++;
    return key;
  });

  // 쉼표, 세미콜론 등으로 분리 (괄호 밖의 구분자만)
  const parts = temp.split(/\s*[,;،、·]\s*/).map((p) => p.trim()).filter((p) => p !== '');

  // 원래 괄호 내용 복원
  return parts.map((part) => {
    let result = part;
    for (const [key, original] of Object.entries(placeholders)) {
      result = result.replace(key, original);
    }
    return result;
  });
}

// 복수 선택(체크박스) 응답 감지
function isCheckboxResponse(values: (string | number | null)[]): boolean {
  const nonNullValues = values.filter((v) => v !== null && v !== '');
  if (nonNullValues.length === 0) return false;

  // 문자열 값 중에서 구분자가 포함된 응답이 있는지 확인
  const stringValues = nonNullValues.filter((v) => typeof v === 'string') as string[];
  if (stringValues.length === 0) return false;

  // 쉼표로 분리했을 때 복수선택이 아닌 것으로 판별하는 단어들
  // 이 단어가 분리된 부분에 있으면 문장 속 쉼표로 판단
  const NON_CHECKBOX_WORDS = [
    '네', '예', '응', '넵', '넹',
    '아니오', '아니요', '아뇨',
    '그렇다', '그렇습니다', '맞다', '맞습니다',
    '없다', '없습니다', '있다', '있습니다',
    '모르겠다', '모르겠습니다', '모름',
    'yes', 'no', 'yeah', 'nope',
  ];

  // 복수선택 응답인지 판별하는 함수
  const isLikelyCheckboxValue = (value: string): boolean => {
    // 괄호 안의 쉼표는 무시하고 분리
    const parts = splitCheckboxChoicesForDetection(value).map(p => p.toLowerCase());

    // 2개 미만이면 복수선택 아님
    if (parts.length < 2) return false;

    // 분리된 부분 중에 일반 응답 단어가 있으면 복수선택 아님
    const hasNonCheckboxWord = parts.some(part =>
      NON_CHECKBOX_WORDS.some(word => part === word || part.startsWith(word + ' '))
    );
    if (hasNonCheckboxWord) return false;

    return true;
  };

  // 20% 이상의 응답이 복수선택 패턴이면 체크박스로 판단
  const checkboxLikeValues = stringValues.filter(isLikelyCheckboxValue);
  return checkboxLikeValues.length >= stringValues.length * 0.2;
}

// 문항 유형 감지
function detectQuestionType(
  columnName: string,
  values: (string | number | null)[],
  variableType: VariableType,
  allColumnNames: string[]
): QuestionType {
  const nonNullValues = values.filter((v) => v !== null && v !== '');
  if (nonNullValues.length === 0) return 'unknown';

  const uniqueValues = [...new Set(nonNullValues.map((v) =>
    typeof v === 'string' ? v.toLowerCase().trim() : v
  ))];
  const uniqueCount = uniqueValues.length;

  // 1. 그리드형 문항 감지
  // 구글 폼 그리드 문항은 "질문 [하위항목]" 형태로 대괄호 안에 하위 항목이 들어감
  // 완전히 동일한 헤더가 반복되는 경우는 그리드가 아니라 별개의 문항임
  const hasBracketSuffix = /\[.+\]\s*$/.test(columnName);

  if (hasBracketSuffix) {
    // 대괄호 접미사가 있으면 그리드 문항의 하위 항목일 가능성
    const columnPrefix = columnName.replace(/\s*\[.+\]\s*$/, '').trim();
    const currentIndex = allColumnNames.indexOf(columnName);

    // 연속된 컬럼 중 같은 접두사(대괄호 제거)를 가진 것만 카운트
    let consecutiveSimilarCount = 0;

    for (let i = currentIndex - 1; i >= 0; i--) {
      const prefix = allColumnNames[i].replace(/\s*\[.+\]\s*$/, '').trim();
      if (prefix === columnPrefix && /\[.+\]\s*$/.test(allColumnNames[i])) {
        consecutiveSimilarCount++;
      } else {
        break;
      }
    }
    for (let i = currentIndex + 1; i < allColumnNames.length; i++) {
      const prefix = allColumnNames[i].replace(/\s*\[.+\]\s*$/, '').trim();
      if (prefix === columnPrefix && /\[.+\]\s*$/.test(allColumnNames[i])) {
        consecutiveSimilarCount++;
      } else {
        break;
      }
    }

    if (consecutiveSimilarCount >= 2) {
      // 연속된 같은 접두사 + 대괄호 하위항목 컬럼이 3개 이상이면 그리드
      return 'grid';
    }
  }

  // 2. 체크박스(복수 선택) 감지
  if (isCheckboxResponse(values)) {
    return 'checkbox';
  }

  // 3. 이분형 감지 (정확히 2개의 고유값)
  if (uniqueCount === 2) {
    // 알려진 이분형 패턴과 일치하는지 확인
    const sortedUnique = uniqueValues.map((v) =>
      String(v).toLowerCase().trim()
    ).sort();

    for (const pattern of DICHOTOMOUS_PATTERNS) {
      const sortedPattern = pattern.map((p) => p.toLowerCase()).sort();
      if (
        sortedUnique[0] === sortedPattern[0] &&
        sortedUnique[1] === sortedPattern[1]
      ) {
        return 'dichotomous';
      }
    }

    // 0/1 이나 숫자 2개도 이분형
    if (
      uniqueValues.every((v) => typeof v === 'number') &&
      uniqueCount === 2
    ) {
      return 'dichotomous';
    }

    // 기타 2개 값도 이분형으로 처리
    return 'dichotomous';
  }

  // 4. 의미분별 척도 감지
  if (isSemanticDifferential(columnName, values)) {
    return 'semantic';
  }

  // 5. 리커트 척도 감지 (숫자형)
  // 단, 컬럼명에 범주형 키워드가 있으면 리커트가 아닌 객관식으로 처리
  if (isLikertScale(values)) {
    if (hasCategoricalKeyword(columnName)) {
      return 'multiple-choice';
    }
    return 'likert';
  }

  // 5-1. 문자열 리커트 척도 감지
  // "매우 그렇다", "그렇다", "보통이다" 같은 텍스트 응답
  if (isStringLikertScale(values)) {
    return 'likert';
  }

  // 6. 주관식 감지 (텍스트 타입이거나 고유값 비율이 높음)
  if (variableType === 'text') {
    return 'open-ended';
  }

  // 고유값이 전체의 70% 이상이고 문자열이 많으면 주관식
  const stringRatio = nonNullValues.filter((v) => typeof v === 'string').length / nonNullValues.length;
  if (uniqueCount >= nonNullValues.length * 0.7 && stringRatio >= 0.5) {
    return 'open-ended';
  }

  // 7. 객관식 (범주형이고 3개 이상의 선택지)
  if (variableType === 'categorical' || (uniqueCount >= 3 && uniqueCount <= 20)) {
    return 'multiple-choice';
  }

  // 8. 연속형 숫자 데이터는 리커트로 처리 (설문에서는 주로 척도)
  if (variableType === 'continuous' && uniqueCount <= 11) {
    return 'likert';
  }

  return 'unknown';
}

// 측정 수준 감지 (문항 유형 기반)
function detectMeasurementLevel(
  questionType: QuestionType,
  variableType: VariableType,
  values: (string | number | null)[]
): MeasurementLevel {
  // 텍스트 타입은 그대로
  if (variableType === 'text') {
    return 'text';
  }

  // 문항 유형에 따른 측정 수준 결정
  switch (questionType) {
    case 'open-ended':
      return 'text';

    case 'dichotomous':
      // 이분형은 명명척도 (성별 등) 또는 서열척도 (예/아니오)
      return 'nominal';

    case 'multiple-choice':
      // 객관식은 기본적으로 명명척도
      // 단, 순서가 있는 선택지인지 확인 (예: 학력, 연령대)
      return 'nominal';

    case 'checkbox':
      // 복수선택은 명명척도
      return 'nominal';

    case 'likert': {
      // 숫자형 리커트: 등간척도로 취급 (관행적으로 등간척도로 분석)
      // 문자열 리커트: 서열척도로 취급 (순서는 있지만 간격이 동일하다고 보기 어려움)
      const nonNullVals = values.filter((v) => v !== null && v !== '');
      const numericRatio = nonNullVals.filter((v) => typeof v === 'number').length / nonNullVals.length;
      if (numericRatio >= 0.8) {
        return 'interval'; // 숫자형 리커트
      }
      return 'ordinal'; // 문자열 리커트
    }

    case 'semantic':
      // 의미분별 척도는 등간척도
      return 'interval';

    case 'grid':
      // 그리드는 내부 값에 따라 결정
      const nonNullValues = values.filter((v) => v !== null && v !== '');
      const numericRatio = nonNullValues.filter((v) => typeof v === 'number').length / nonNullValues.length;
      if (numericRatio >= 0.8) {
        return 'interval'; // 숫자형 그리드는 등간척도 (보통 리커트)
      }
      return 'nominal';

    case 'unknown':
    default:
      // 알 수 없는 경우 변수 타입 기반으로 결정
      if (variableType === 'continuous') {
        // 연속형 숫자는 비율척도일 가능성 (나이, 점수 등)
        const numValues = values.filter((v) => typeof v === 'number') as number[];
        if (numValues.length > 0) {
          const min = Math.min(...numValues);
          const max = Math.max(...numValues);
          const uniqueCount = new Set(numValues).size;
          const allIntegers = numValues.every(v => Number.isInteger(v));

          // 0-기반 척도 감지 (0-4, 0-5, 0-10 등) - 등간척도로 처리
          // 조건: 0부터 시작, 10 이하 범위, 정수값, 고유값이 척도 크기와 유사
          if (min === 0 && max <= 10 && allIntegers && uniqueCount <= (max - min + 2)) {
            return 'interval';
          }

          // 그 외 0 이상에서 시작하는 연속형은 비율척도 (나이, 소득 등)
          if (min >= 0) {
            return 'ratio';
          }
          return 'interval';
        }
        return 'interval';
      }
      return 'nominal';
  }
}

// 변수 추출 (모든 컬럼 포함)
function extractVariables(
  rows: Record<string, string | number | null>[]
): Variable[] {
  if (rows.length === 0) return [];

  const headers = Object.keys(rows[0]);
  const variables: Variable[] = [];

  headers.forEach((header, index) => {
    const values = rows.map((row) => row[header]);
    const missingCount = values.filter(
      (v) => v === null || v === '' || v === undefined
    ).length;

    const isMetadata = isMetadataColumn(header);
    const type = detectVariableType(values, header);
    const questionType = isMetadata ? 'unknown' : detectQuestionType(header, values, type, headers);
    let measurementLevel = isMetadata ? 'text' : detectMeasurementLevel(questionType, type, values);

    // 고유값 개수 계산
    const nonNullValues = values.filter((v) => v !== null && v !== '');
    const uniqueValues = new Set(nonNullValues);

    // 문자열 리커트인 경우 숫자로 변환
    let numericValues: (number | null)[] | undefined;
    let likertMapping: Record<string, number> | undefined;

    if (questionType === 'likert' && isStringLikertScale(values)) {
      // 문자열 → 숫자 매핑 생성
      likertMapping = createLikertMapping(values);
      // 숫자로 변환된 값 생성
      numericValues = convertToNumericValues(values, likertMapping);
      // 측정 수준을 interval로 변경 (숫자 변환되었으므로 등간척도로 취급)
      measurementLevel = 'interval';
    }

    // 역코딩 문항 감지 (리커트 척도에서만 의미 있음)
    const isReverseCoded = questionType === 'likert' && isReverseCodedItem(header);

    variables.push({
      name: header,
      columnIndex: index,
      columnLetter: getColumnLetter(index),
      type: isMetadata ? 'text' : type,
      questionType,
      measurementLevel: measurementLevel as MeasurementLevel,
      isMetadata,
      values,
      missingCount,
      uniqueValues: uniqueValues.size,
      numericValues,
      likertMapping,
      isReverseCoded,
    });
  });

  return variables;
}

// 파일 파싱 메인 함수
export async function parseFile(file: File): Promise<Dataset> {
  const fileName = file.name;
  const extension = fileName.split('.').pop()?.toLowerCase();

  let rows: Record<string, string | number | null>[];

  if (extension === 'csv') {
    const text = await file.text();
    rows = parseCSV(text);
  } else if (extension === 'xlsx' || extension === 'xls') {
    const buffer = await file.arrayBuffer();
    rows = parseExcel(buffer);
  } else {
    throw new Error('지원하지 않는 파일 형식입니다. CSV 또는 Excel 파일을 업로드해주세요.');
  }

  if (rows.length === 0) {
    throw new Error('파일에 데이터가 없습니다.');
  }

  const variables = extractVariables(rows);

  return {
    fileName,
    rows,
    variables,
    totalRows: rows.length,
  };
}

// 변수 타입 수동 변경
export function updateVariableType(
  dataset: Dataset,
  variableName: string,
  newType: VariableType
): Dataset {
  const updatedVariables = dataset.variables.map((v) =>
    v.name === variableName ? { ...v, type: newType } : v
  );

  return {
    ...dataset,
    variables: updatedVariables,
  };
}
