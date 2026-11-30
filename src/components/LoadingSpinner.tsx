import { Loader2 } from 'lucide-react';
import { cn } from '@/src/utils/cn';

interface LoadingSpinnerProps {
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function LoadingSpinner({
  label = 'Loading',
  size = 'md',
  className,
}: LoadingSpinnerProps) {
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'inline-flex items-center justify-center gap-2.5 text-sm text-slate-600',
        className,
      )}
    >
      <Loader2
        aria-hidden="true"
        className={cn(iconSize, 'motion-safe:animate-spin text-blue-700 shrink-0')}
      />
      <span>{label}</span>
    </div>
  );
}
