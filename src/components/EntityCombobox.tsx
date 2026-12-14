import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';

interface EntityComboboxProps {
  label: string;
  value: string;
  entities: string[];
  onChange: (value: string) => void;
  onAddEntity: (newEntity: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
}

export function EntityCombobox({
  label,
  value,
  entities,
  onChange,
  onAddEntity,
  placeholder = '',
  error,
  required = false,
}: EntityComboboxProps) {
  const inputId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const trimmed = value.trim();
  const filtered = entities.filter((item) =>
    trimmed ? item.toLowerCase().includes(trimmed.toLowerCase()) : true
  );
  const exactExists = entities.some(
    (item) => item.trim().toLowerCase() === trimmed.toLowerCase()
  );

  function handleSelect(entity: string) {
    onChange(entity);
    setIsOpen(false);
  }

  function handleCreateAndSelect() {
    if (!trimmed) return;
    onAddEntity(trimmed);
    onChange(trimmed);
    setIsOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-800 mb-1.5">
        {label}
        {required && <span className="text-rose-600 mr-1">*</span>}
      </label>

      <div className="relative flex items-center">
        <input
          id={inputId}
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          placeholder={placeholder}
          aria-expanded={isOpen}
          aria-autocomplete="list"
          className={`w-full rounded-lg border bg-white px-3.5 py-2.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
              : 'border-slate-300 focus:border-blue-900 focus:ring-blue-900/15'
          }`}
        />
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={`فتح قائمة ${label}`}
          className="absolute left-2 p-1 text-slate-500 hover:text-slate-800 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {isOpen && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {trimmed && !exactExists && (
            <button
              type="button"
              onClick={handleCreateAndSelect}
              className="flex w-full items-center gap-2 px-3.5 py-2 text-right text-sm font-medium text-blue-900 bg-blue-50/70 hover:bg-blue-100/80 border-b border-slate-100"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>إضافة جهة جديدة: &quot;{trimmed}&quot;</span>
            </button>
          )}

          {filtered.length > 0 ? (
            filtered.map((entity) => (
              <button
                key={entity}
                type="button"
                role="option"
                aria-selected={entity === value}
                onClick={() => handleSelect(entity)}
                className={`block w-full px-3.5 py-2 text-right text-sm transition-colors ${
                  entity === value
                    ? 'bg-slate-100 font-semibold text-blue-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {entity}
              </button>
            ))
          ) : (
            <div className="px-3.5 py-2.5 text-xs text-slate-500">
              لا توجد جهات مطابقة
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
