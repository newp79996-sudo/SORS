import { Plus } from 'lucide-react';

export type NavTab = 'all' | 'inProgress' | 'completed' | 'archived';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenNewBook: () => void;
}

export function Header({ activeTab, onSelectTab, onOpenNewBook }: HeaderProps) {
  const navItems: { id: NavTab; label: string }[] = [
    { id: 'all', label: 'جميع الكتب' },
    { id: 'inProgress', label: 'قيد المتابعة' },
    { id: 'completed', label: 'الكتب المكتملة' },
    { id: 'archived', label: 'الأرشيف' },
  ];

  return (
    <header className="no-print md:sticky md:top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 md:gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line brand title */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('all');
          }}
          className="text-sm sm:text-base lg:text-lg font-bold tracking-tight text-slate-900 truncate min-w-0 md:shrink-0 md:whitespace-nowrap"
          title="شركة نيوبورت ال بي للصناعات المحدودة"
        >
          شركة نيوبورت ال بي للصناعات المحدودة
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${
                  isActive
                    ? 'border-blue-900 text-blue-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenNewBook}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>إضافة كتاب جديد</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="تنقل الجوال"
        className="flex md:hidden items-center gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
