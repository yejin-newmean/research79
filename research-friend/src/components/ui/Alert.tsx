import type { ReactNode } from 'react';
import { Info, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

type AlertVariant = 'info' | 'success' | 'warning' | 'error' | 'neutral';

interface AlertProps {
  children: ReactNode;
  variant?: AlertVariant;
  title?: string;
  icon?: boolean;
  className?: string;
}

const variantStyles: Record<AlertVariant, { container: string; icon: string; title: string }> = {
  info: {
    container: 'bg-blue-50 border border-blue-200',
    icon: 'text-blue-500',
    title: 'text-blue-800',
  },
  success: {
    container: 'bg-green-50 border border-green-200',
    icon: 'text-green-500',
    title: 'text-green-800',
  },
  warning: {
    container: 'bg-amber-50 border border-amber-200',
    icon: 'text-amber-500',
    title: 'text-amber-800',
  },
  error: {
    container: 'bg-red-50 border border-red-200',
    icon: 'text-red-500',
    title: 'text-red-800',
  },
  neutral: {
    container: 'bg-gray-50 border border-gray-200',
    icon: 'text-gray-500',
    title: 'text-gray-800',
  },
};

const iconMap: Record<AlertVariant, typeof Info> = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  error: XCircle,
  neutral: Info,
};

export function Alert({
  children,
  variant = 'info',
  title,
  icon = true,
  className = '',
}: AlertProps) {
  const styles = variantStyles[variant];
  const IconComponent = iconMap[variant];

  return (
    <div className={`rounded-lg p-4 ${styles.container} ${className}`}>
      <div className="flex gap-3">
        {icon && (
          <IconComponent className={`w-5 h-5 flex-shrink-0 mt-0.5 ${styles.icon}`} />
        )}
        <div className="flex-1">
          {title && (
            <p className={`font-semibold mb-1 ${styles.title}`}>{title}</p>
          )}
          <div className={`text-sm ${styles.title}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}
