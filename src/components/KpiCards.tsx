import type { DashboardStats } from '../types/archive';

interface KpiCardsProps {
  stats: DashboardStats;
  onQuickFilter: (type: 'all' | 'inProgress' | 'completed') => void;
}

export function KpiCards({ stats, onQuickFilter }: KpiCardsProps) {
  return (
    <section aria-label="إحصائيات الكتب الرسمية" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <button
        type="button"
        onClick={() => onQuickFilter('all')}
        className="group rounded-xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-blue-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
      >
        <p className="text-sm font-medium text-slate-600">إجمالي الكتب</p>
        <div className="mt-2 flex items-baseline justify-between gap-4">
          <span
            data-testid="kpi-total"
            className="text-3xl font-bold text-slate-900 font-mono-num tabular-nums"
          >
            {stats.total}
          </span>
          <span className="text-xs text-slate-500">
            مؤرشف: <span className="font-mono-num font-semibold text-slate-700">{stats.archived}</span>
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onQuickFilter('inProgress')}
        className="group rounded-xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-blue-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
      >
        <p className="text-sm font-medium text-slate-600">الكتب قيد المتابعة</p>
        <div className="mt-2 flex items-baseline justify-between gap-4">
          <span
            data-testid="kpi-in-progress"
            className="text-3xl font-bold text-amber-700 font-mono-num tabular-nums"
          >
            {stats.inProgress}
          </span>
          <span className="text-xs text-slate-500">
            منها متأخر:{' '}
            <span
              className={`font-mono-num font-semibold ${
                stats.overdue > 0 ? 'text-rose-700' : 'text-slate-700'
              }`}
            >
              {stats.overdue}
            </span>
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onQuickFilter('completed')}
        className="group rounded-xl border border-slate-200 bg-white p-5 text-right transition-colors hover:border-blue-900/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
      >
        <p className="text-sm font-medium text-slate-600">الكتب المكتملة</p>
        <div className="mt-2 flex items-baseline justify-between gap-4">
          <span
            data-testid="kpi-completed"
            className="text-3xl font-bold text-blue-900 font-mono-num tabular-nums"
          >
            {stats.completed}
          </span>
          <span className="text-xs text-slate-500">
            مؤرشف:{' '}
            <span className="font-mono-num font-semibold text-slate-700">
              {stats.archived}
            </span>
          </span>
        </div>
      </button>
    </section>
  );
}
