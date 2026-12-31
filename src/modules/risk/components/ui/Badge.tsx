import type { HTMLAttributes } from 'react';
import { forwardRef } from 'react';
import type { RiskLevel } from '../../types';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'outline';
  color?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'default', color = 'default', className = '', children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full';

    const variants = {
      default: {
        default: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/25 dark:text-emerald-300',
        warning: 'bg-amber-50 text-amber-700 dark:bg-amber-900/25 dark:text-amber-300',
        danger: 'bg-red-50 text-red-700 dark:bg-red-900/25 dark:text-red-300',
        info: 'bg-blue-50 text-blue-700 dark:bg-blue-900/25 dark:text-blue-300',
      },
      outline: {
        default: 'border border-slate-200 text-slate-700',
        success: 'border border-emerald-200 dark:border-emerald-800 text-emerald-700',
        warning: 'border border-amber-200 dark:border-amber-800 text-amber-700',
        danger: 'border border-red-200 dark:border-red-800 text-red-700',
        info: 'border border-blue-200 text-blue-700',
      },
    };

    return (
      <span
        ref={ref}
        className={`${baseStyles} ${variants[variant][color]} ${className}`}
        {...props}
      >
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

// Risk-specific badge component
interface RiskBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  level: RiskLevel;
  showDot?: boolean;
}

export const RiskBadge = forwardRef<HTMLSpanElement, RiskBadgeProps>(
  ({ level, showDot = true, className = '', ...props }, ref) => {
    const styles = {
      low: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/25 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
      medium: 'bg-amber-50 text-amber-700 dark:bg-amber-900/25 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
      high: 'bg-red-50 text-red-700 dark:bg-red-900/25 dark:text-red-300 border border-red-200 dark:border-red-800',
      critical: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200 border border-red-300 dark:border-red-700',
    };

    const dotColors = {
      low: 'bg-emerald-500',
      medium: 'bg-amber-500',
      high: 'bg-red-500',
      critical: 'bg-red-600',
    };

    const labels = {
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      critical: 'Critical',
    };

    return (
      <span
        ref={ref}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-sm uppercase tracking-wide ${styles[level]} ${className}`}
        {...props}
      >
        {showDot && (
          <span className={`w-1.5 h-1.5 rounded-full ${dotColors[level]}`} />
        )}
        {labels[level]}
      </span>
    );
  }
);

RiskBadge.displayName = 'RiskBadge';
