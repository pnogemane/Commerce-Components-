import { AlertCircle, CheckCircle2, Database, Loader2, WifiOff } from 'lucide-react';
import type { ConnectionStatusInfo } from '@/src/types/commerce';

interface TopBarProps {
  appName: string;
  connectionStatus: ConnectionStatusInfo;
  isMockMode: boolean;
}

export function TopBar({ appName, connectionStatus, isMockMode }: TopBarProps) {
  const renderStatusIcon = () => {
    if (connectionStatus.state === 'connected') {
      return <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-emerald-700 shrink-0" />;
    }
    if (connectionStatus.state === 'error') {
      return <AlertCircle aria-hidden="true" className="h-4 w-4 text-red-700 shrink-0" />;
    }
    if (connectionStatus.state === 'checking') {
      return (
        <Loader2
          aria-hidden="true"
          className="h-4 w-4 text-blue-700 motion-safe:animate-spin shrink-0"
        />
      );
    }
    return <WifiOff aria-hidden="true" className="h-4 w-4 text-slate-600 shrink-0" />;
  };

  return (
    <header className="border-b border-slate-200 bg-white shrink-0">
      <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <h1 className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          {appName}
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 max-w-full">
          {isMockMode ? (
            <span
              role="status"
              aria-label="Mock data mode is active"
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900 whitespace-nowrap shrink-0"
            >
              <Database aria-hidden="true" className="h-3.5 w-3.5 text-amber-700 shrink-0" />
              Mock data
            </span>
          ) : null}

          <div
            role="status"
            aria-live="polite"
            aria-label={`Connection status: ${connectionStatus.label}. ${connectionStatus.detail}`}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 whitespace-nowrap shrink-0 max-w-full overflow-hidden"
          >
            {renderStatusIcon()}
            <span className="font-medium text-slate-900 shrink-0">
              {connectionStatus.label}
            </span>
            <span aria-hidden="true" className="text-slate-400 shrink-0">
              ·
            </span>
            <span className="text-slate-600 truncate max-w-[240px] sm:max-w-[340px]">
              {connectionStatus.detail}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
