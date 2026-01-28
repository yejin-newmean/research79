/**
 * 연구친구 (Research Friend) Design System
 * ==========================================
 * Apple HIG 기반 (Clarity, Deference, Depth)
 *
 * 이 파일은 앱 전체에서 사용되는 디자인 토큰과 스타일 상수를 정의합니다.
 * 모든 컴포넌트는 이 시스템을 따라야 합니다.
 *
 * Typography: 15px 기본, 1.3x+ line-height
 * Layout: 8pt 그리드, 44px 터치 타겟
 * Cards: rounded-2xl, shadow-card/elevated
 * Color: #056DAE 통일, gradient 제거
 */

// ============================================
// 1. COLOR SYSTEM (색상 시스템)
// ============================================

export const colors = {
  // Primary (주요 액션, 링크, 강조) — Apple HIG 기반
  primary: {
    50: '#E8F1FA',   // bg-blue-50
    100: '#C5DCF2',  // bg-blue-100
    200: '#9CC5E8',  // bg-blue-200
    500: '#0A7DC4',  // bg-blue-500
    600: '#056DAE',  // bg-blue-600 (기본)
    700: '#034C81',  // bg-blue-700 (hover)
    800: '#023A63',  // bg-blue-800
  },

  // Gray (텍스트, 배경, 테두리)
  gray: {
    50: '#F9FAFB',   // 페이지 배경
    100: '#F3F4F6',  // 섹션 배경
    200: '#E5E7EB',  // 테두리
    300: '#D1D5DB',  // 비활성 테두리
    400: '#9CA3AF',  // 비활성 텍스트, 플레이스홀더
    500: '#6B7280',  // 보조 텍스트
    600: '#4B5563',  // 본문 텍스트
    700: '#374151',  // 강조 본문
    800: '#1F2937',  // 제목
    900: '#111827',  // 최상위 제목
  },

  // Success (성공, 유의미한 결과)
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
  },

  // Warning (경고, 주의)
  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
  },

  // Error (오류)
  error: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
  },

  // Purple (보조 강조, 프리미엄)
  purple: {
    50: '#FAF5FF',
    100: '#F3E8FF',
    500: '#A855F7',
    600: '#9333EA',
    700: '#7C3AED',
  },
} as const;

// ============================================
// 2. TYPOGRAPHY SYSTEM (타이포그래피)
// ============================================

export const typography = {
  // Display - 매우 큰 통계 숫자 (R², t값 등)
  display: {
    className: 'text-4xl font-bold text-gray-900',
    size: '2.5rem',     // 40px (Apple HIG)
    weight: 700,
    lineHeight: 1.2,
  },

  // Heading 1 - 페이지/섹션 제목
  h1: {
    className: 'text-2xl font-bold text-gray-900',
    size: '1.625rem',   // 26px (Apple HIG)
    weight: 700,
    lineHeight: 1.3,
  },

  // Heading 2 - 카드 제목
  h2: {
    className: 'text-lg font-semibold text-gray-900',
    size: '1.1875rem',  // 19px (Apple HIG)
    weight: 600,
    lineHeight: 1.35,
  },

  // Heading 3 - 서브섹션 제목
  h3: {
    className: 'text-base font-semibold text-gray-900',
    size: '1.0625rem',  // 17px (Apple HIG)
    weight: 600,
    lineHeight: 1.4,
  },

  // Heading 4 - 작은 제목, 라벨
  h4: {
    className: 'text-sm font-semibold text-gray-700',
    size: '0.9375rem',  // 15px (Apple HIG)
    weight: 600,
    lineHeight: 1.4,
  },

  // Body 1 - 기본 본문
  body1: {
    className: 'text-sm text-gray-700',
    size: '0.9375rem',  // 15px (Apple HIG)
    weight: 400,
    lineHeight: 1.4,
  },

  // Body 2 - 보조 본문
  body2: {
    className: 'text-sm text-gray-600',
    size: '0.9375rem',  // 15px (Apple HIG)
    weight: 400,
    lineHeight: 1.4,
  },

  // Caption - 캡션, 메타데이터
  caption: {
    className: 'text-xs text-gray-500',
    size: '0.8125rem',  // 13px (Apple HIG)
    weight: 400,
    lineHeight: 1.4,
  },

  // Label - 폼 라벨, 버튼 텍스트
  label: {
    className: 'text-sm font-medium text-gray-700',
    size: '0.9375rem',  // 15px (Apple HIG)
    weight: 500,
    lineHeight: 1.4,
  },

  // Code - 코드, 수식, 논문 문장
  code: {
    className: 'text-sm font-mono text-gray-700',
    size: '0.9375rem',  // 15px
    weight: 400,
    lineHeight: 1.4,
  },

  // Stat Value - 통계 수치 표시
  statValue: {
    className: 'text-2xl font-bold text-gray-900',
    size: '1.625rem',   // 26px (Apple HIG)
    weight: 700,
    lineHeight: 1.3,
  },

  // Stat Label - 통계 라벨
  statLabel: {
    className: 'text-xs text-gray-500',
    size: '0.8125rem',  // 13px (Apple HIG)
    weight: 400,
    lineHeight: 1.4,
  },
} as const;

// ============================================
// 3. SPACING SYSTEM (간격)
// ============================================

export const spacing = {
  xs: '0.25rem',   // 4px
  sm: '0.5rem',    // 8px
  md: '1rem',      // 16px
  lg: '1.5rem',    // 24px
  xl: '2rem',      // 32px
  '2xl': '3rem',   // 48px
} as const;

// ============================================
// 4. COMPONENT STYLES (컴포넌트 스타일)
// ============================================

// 카드 스타일
export const cardStyles = {
  base: 'bg-white rounded-2xl border border-gray-200',
  elevated: 'bg-white rounded-2xl border border-gray-200 shadow-card',
  interactive: 'bg-white rounded-2xl border border-gray-200 hover:border-gray-300 hover:shadow-elevated transition-all',
} as const;

// 버튼 스타일
export const buttonStyles = {
  // 크기 (44px 터치 타겟 확보)
  sizes: {
    sm: 'px-3 py-2 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  },
  // 변형
  variants: {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300',
    ghost: 'text-gray-600 hover:bg-gray-100 active:bg-gray-200',
    danger: 'bg-red-600 text-white hover:bg-red-700 active:bg-red-800',
    success: 'bg-green-600 text-white hover:bg-green-700 active:bg-green-800',
  },
  // 공통
  base: 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed',
} as const;

// 알림/정보 박스 스타일
export const alertStyles = {
  info: 'bg-blue-50 border border-blue-200 text-blue-800',
  success: 'bg-green-50 border border-green-200 text-green-800',
  warning: 'bg-amber-50 border border-amber-200 text-amber-800',
  error: 'bg-red-50 border border-red-200 text-red-800',
  neutral: 'bg-gray-50 border border-gray-200 text-gray-700',
} as const;

// 입력 필드 스타일
export const inputStyles = {
  base: 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
  error: 'border-red-500 focus:ring-red-500 focus:border-red-500',
  disabled: 'bg-gray-100 text-gray-500 cursor-not-allowed',
} as const;

// 테이블 스타일
export const tableStyles = {
  container: 'w-full overflow-x-auto',
  table: 'w-full text-sm',
  header: 'bg-gray-50 border-b border-gray-200',
  headerCell: 'px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider',
  row: 'border-b border-gray-100 hover:bg-gray-50 transition-colors',
  cell: 'px-4 py-3 text-gray-700',
} as const;

// 뱃지 스타일
export const badgeStyles = {
  base: 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
  variants: {
    gray: 'bg-gray-100 text-gray-700',
    blue: 'bg-blue-100 text-blue-700',
    green: 'bg-green-100 text-green-700',
    yellow: 'bg-amber-100 text-amber-700',
    red: 'bg-red-100 text-red-700',
    purple: 'bg-purple-100 text-purple-700',
  },
} as const;

// ============================================
// 5. SHADOWS (그림자)
// ============================================

export const shadows = {
  none: 'shadow-none',
  sm: 'shadow-sm',      // 카드, 버튼
  md: 'shadow-md',      // 드롭다운
  lg: 'shadow-lg',      // 팝오버
  xl: 'shadow-xl',      // 모달
} as const;

// ============================================
// 6. BORDER RADIUS (모서리 둥글기)
// ============================================

export const borderRadius = {
  none: 'rounded-none',
  sm: 'rounded',        // 4px
  md: 'rounded-md',     // 6px
  lg: 'rounded-lg',     // 8px (기본)
  xl: 'rounded-xl',     // 12px
  full: 'rounded-full', // 원형
} as const;

// ============================================
// 7. Z-INDEX (레이어)
// ============================================

export const zIndex = {
  dropdown: 10,
  sticky: 20,
  modal: 50,
  popover: 40,
  tooltip: 60,
} as const;

// ============================================
// 유틸리티 함수
// ============================================

// 버튼 클래스 생성
export function getButtonClass(
  variant: keyof typeof buttonStyles.variants = 'primary',
  size: keyof typeof buttonStyles.sizes = 'md'
): string {
  return `${buttonStyles.base} ${buttonStyles.variants[variant]} ${buttonStyles.sizes[size]}`;
}

// 알림 클래스 생성
export function getAlertClass(variant: keyof typeof alertStyles = 'info'): string {
  return `${alertStyles[variant]} rounded-lg p-4`;
}

// 뱃지 클래스 생성
export function getBadgeClass(variant: keyof typeof badgeStyles.variants = 'gray'): string {
  return `${badgeStyles.base} ${badgeStyles.variants[variant]}`;
}
