import { AlertTriangle, Archive, CheckCircle2, Clock } from 'lucide-react';
import type { BookStatus } from '../types/archive';

interface StatusLabelProps {
  status: BookStatus;
}

export function StatusLabel({ status }: StatusLabelProps) {
  switch (status) {
    case 'تم التسليم':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>تم التسليم</span>
        </span>
      );
    case 'قيد الإجراء':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>قيد الإجراء</span>
        </span>
      );
    case 'متأخر':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>متأخر</span>
        </span>
      );
    case 'مؤرشف':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap">
          <Archive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>مؤرشف</span>
        </span>
      );
  }
}
