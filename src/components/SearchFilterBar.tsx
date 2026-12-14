import { Download, Printer, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import type { BookStatus, SearchFilters } from '../types/archive';

interface SearchFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filters: SearchFilters;
  onFilterChange: <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => void;
  onResetFilters: () => void;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
  entities: string[];
  resultCount: number;
  totalCount: number;
  onExportExcel: () => void;
  onPrintReport: () => void;
}

export function SearchFilterBar({
  searchQuery,
  onSearchChange,
  filters,
  onFilterChange,
  onResetFilters,
  showAdvanced,
  onToggleAdvanced,
  entities,
  resultCount,
  totalCount,
  onExportExcel,
  onPrintReport,
}: SearchFilterBarProps) {
  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    Boolean(filters.issuer) ||
    Boolean(filters.recipientEntity) ||
    filters.status !== 'الكل' ||
    Boolean(filters.completedOnly);

  return (
    <section
      aria-label="البحث والتصفية والتصدير"
      className="no-print rounded-xl border border-slate-200 bg-white p-4 space-y-4"
    >
      {/* Top Search & Action Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Global Instant Search */}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="global-search" className="sr-only">
            بحث شامل في الكتب الرسمية
          </label>
          <input
            id="global-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث برقم الكتاب، الموضوع، الجهة، المستلم..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50/60 py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="مسح نص البحث"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Filter Toggle & Export/Print Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAdvanced}
            aria-expanded={showAdvanced}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showAdvanced
                ? 'border-blue-900 bg-blue-50 text-blue-900'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>فلاتر متقدمة</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مسح الفلاتر</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>تصدير Excel</span>
          </button>

          <button
            type="button"
            onClick={onPrintReport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4 text-blue-900" aria-hidden="true" />
            <span>طباعة التقرير</span>
          </button>
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      {showAdvanced && (
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-date-from" className="block text-xs font-medium text-slate-600 mb-1">
              من تاريخ الكتاب
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={filters.dateFrom}
              onChange={(e) => onFilterChange('dateFrom', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-num text-slate-900 focus:border-blue-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-date-to" className="block text-xs font-medium text-slate-600 mb-1">
              إلى تاريخ الكتاب
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={filters.dateTo}
              onChange={(e) => onFilterChange('dateTo', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-num text-slate-900 focus:border-blue-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-issuer" className="block text-xs font-medium text-slate-600 mb-1">
              الجهة الصادرة
            </label>
            <select
              id="filter-issuer"
              value={filters.issuer}
              onChange={(e) => onFilterChange('issuer', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
            >
              <option value="">جميع الجهات الصادرة</option>
              {entities.map((ent) => (
                <option key={ent} value={ent}>
                  {ent}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-recipient" className="block text-xs font-medium text-slate-600 mb-1">
              الجهة المرسل إليها
            </label>
            <select
              id="filter-recipient"
              value={filters.recipientEntity}
              onChange={(e) => onFilterChange('recipientEntity', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
            >
              <option value="">جميع الجهات المستلمة</option>
              {entities.map((ent) => (
                <option key={ent} value={ent}>
                  {ent}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600 mb-1">
              حالة الكتاب
            </label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => onFilterChange('status', e.target.value as BookStatus | 'الكل')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
            >
              <option value="الكل">جميع الحالات</option>
              <option value="قيد الإجراء">قيد الإجراء</option>
              <option value="تم التسليم">تم التسليم</option>
              <option value="مؤرشف">مؤرشف</option>
              <option value="متأخر">متأخر</option>
            </select>
          </div>
        </div>
      )}

      {/* Results count summary */}
      <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-3">
        <span>
          عرض{' '}
          <strong className="font-mono-num text-slate-900">{resultCount}</strong> من أصل{' '}
          <strong className="font-mono-num text-slate-900">{totalCount}</strong> كتاب رسمي
        </span>
        {hasActiveFilters && (
          <span className="text-blue-900 font-medium">تم تطبيق تصفية البحث</span>
        )}
      </div>
    </section>
  );
}
