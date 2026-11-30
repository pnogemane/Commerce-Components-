import { useId, type ReactNode } from 'react';
import { cn } from '@/src/utils/cn';

interface PanelProps {
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Panel({
  title,
  subtitle,
  headerAction,
  children,
  className,
  bodyClassName,
}: PanelProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden',
        className,
      )}
    >
      <header className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200 bg-white shrink-0">
        <div className="min-w-0">
          <h2
            id={headingId}
            className="text-sm font-semibold text-slate-900 tracking-tight truncate"
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
          ) : null}
        </div>
        {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
      </header>
      <div className={cn('flex-1 min-h-0 flex flex-col', bodyClassName)}>{children}</div>
    </section>
  );
}
