import type { ReactNode } from 'react';

interface TypographyProps {
  children: ReactNode;
  className?: string;
}

// Display - 매우 큰 통계 숫자 (R², t값 등)
export function Display({ children, className = '' }: TypographyProps) {
  return (
    <span className={`text-4xl font-bold text-gray-900 ${className}`}>
      {children}
    </span>
  );
}

// Heading 1 - 페이지/섹션 제목
export function H1({ children, className = '' }: TypographyProps) {
  return (
    <h1 className={`text-2xl font-bold text-gray-900 ${className}`}>
      {children}
    </h1>
  );
}

// Heading 2 - 카드 제목
export function H2({ children, className = '' }: TypographyProps) {
  return (
    <h2 className={`text-lg font-semibold text-gray-800 ${className}`}>
      {children}
    </h2>
  );
}

// Heading 3 - 서브섹션 제목
export function H3({ children, className = '' }: TypographyProps) {
  return (
    <h3 className={`text-base font-semibold text-gray-800 ${className}`}>
      {children}
    </h3>
  );
}

// Heading 4 - 작은 제목, 라벨
export function H4({ children, className = '' }: TypographyProps) {
  return (
    <h4 className={`text-sm font-semibold text-gray-700 ${className}`}>
      {children}
    </h4>
  );
}

// Body 1 - 기본 본문
export function Body1({ children, className = '' }: TypographyProps) {
  return (
    <p className={`text-sm text-gray-700 leading-relaxed ${className}`}>
      {children}
    </p>
  );
}

// Body 2 - 보조 본문
export function Body2({ children, className = '' }: TypographyProps) {
  return (
    <p className={`text-sm text-gray-600 leading-relaxed ${className}`}>
      {children}
    </p>
  );
}

// Caption - 캡션, 메타데이터
export function Caption({ children, className = '' }: TypographyProps) {
  return (
    <span className={`text-xs text-gray-500 ${className}`}>
      {children}
    </span>
  );
}

// Label - 폼 라벨
export function Label({ children, className = '' }: TypographyProps) {
  return (
    <span className={`text-sm font-medium text-gray-700 ${className}`}>
      {children}
    </span>
  );
}

// Code - 코드, 수식, 논문 문장
export function Code({ children, className = '' }: TypographyProps) {
  return (
    <code className={`text-sm font-mono text-gray-700 ${className}`}>
      {children}
    </code>
  );
}

// Stat Value - 통계 수치
export function StatValue({ children, className = '' }: TypographyProps) {
  return (
    <span className={`text-2xl font-bold text-gray-900 ${className}`}>
      {children}
    </span>
  );
}

// Stat Label - 통계 라벨
export function StatLabel({ children, className = '' }: TypographyProps) {
  return (
    <span className={`text-xs text-gray-500 ${className}`}>
      {children}
    </span>
  );
}
