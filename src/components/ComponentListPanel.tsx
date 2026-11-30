import { ChevronDown, Search, X } from 'lucide-react';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { LoadingSpinner } from '@/src/components/LoadingSpinner';
import { Panel } from '@/src/components/Panel';
import type { BackendComponentSummary } from '@/src/types/commerce';
import { cn } from '@/src/utils/cn';

interface ComponentListPanelProps {
  components: BackendComponentSummary[];
  totalCount: number;
  categories: string[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  previewComponentId: string | null;
  onSelectPreview: (componentId: string) => void;
  isSelectedForExport: (componentId: string) => boolean;
  onToggleExportSelection: (componentId: string) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onDismissError: () => void;
}

export function ComponentListPanel({
  components,
  totalCount,
  categories,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  previewComponentId,
  onSelectPreview,
  isSelectedForExport,
  onToggleExportSelection,
  isLoading,
  error,
  onRetry,
  onDismissError,
}: ComponentListPanelProps) {
  const hasActiveFilters = searchQuery.trim().length > 0 || selectedCategory !== 'All';

  const handleResetFilters = () => {
    onSearchChange('');
    onCategoryChange('All');
  };

  return (
    <Panel
      title="Components"
      subtitle="Backend registry catalog"
      headerAction={
        <span className="font-mono text-xs tabular-nums text-slate-500">
          {components.length}/{totalCount}
        </span>
      }
      className="min-h-[420px] lg:min-h-0"
    >
      <div className="border-b border-slate-200 px-4 py-3.5 space-y-3 shrink-0 bg-white">
        <div>
          <label
            htmlFor="component-search"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Search components
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            />
            <input
              id="component-search"
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Filter by name, slug, or ID..."
              className="w-full min-h-10 rounded-lg border border-slate-300 bg-white pl-9 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="component-category-filter"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Category
          </label>
          <div className="relative">
            <select
              id="component-category-filter"
              value={selectedCategory}
              onChange={(event) => onCategoryChange(event.target.value)}
              className="w-full min-h-10 appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3">
        {error ? (
          <ErrorBanner
            title="Unable to load components"
            message={error}
            onRetry={onRetry}
            onDismiss={onDismissError}
            className="mb-3"
          />
        ) : null}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner label="Loading components from API..." />
          </div>
        ) : components.length === 0 ? (
          <EmptyState
            title="No components found"
            description={
              hasActiveFilters
                ? 'Adjust your search query or category filter to view matching components.'
                : 'No components were returned by the backend API.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" size="sm" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  Reload catalog
                </Button>
              )
            }
          />
        ) : (
          <ul aria-label="Available components" className="space-y-1.5">
            {components.map((component) => {
              const isPreviewing = previewComponentId === component.id;
              const isChecked = isSelectedForExport(component.id);

              return (
                <li
                  key={component.id}
                  className={cn(
                    'flex items-stretch gap-2 rounded-lg border transition-colors duration-150',
                    isPreviewing
                      ? 'border-blue-600 bg-blue-50/60'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPreview(component.id)}
                    aria-pressed={isPreviewing}
                    className="flex-1 min-w-0 text-left px-3 py-2.5 rounded-l-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-inset cursor-pointer"
                  >
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {component.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                      <span>{component.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono">v{component.version}</span>
                    </p>
                  </button>

                  <div className="flex items-center pr-3 shrink-0">
                    <input
                      id={`export-select-${component.id}`}
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleExportSelection(component.id)}
                      aria-label={`Include ${component.name} in export`}
                      className="h-4 w-4 rounded border-slate-300 text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}
