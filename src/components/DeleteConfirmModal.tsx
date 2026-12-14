import { useId } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { BookRecord } from '../types/archive';

interface DeleteConfirmModalProps {
  book: BookRecord | null;
  onCancel: () => void;
  onConfirm: (book: BookRecord) => void;
}

export function DeleteConfirmModal({
  book,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const headingId = useId();
  if (!book) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={headingId} className="text-base font-bold text-slate-900">
              تأكيد حذف الكتاب الرسمي
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              هل أنت متأكد من رغبتك في حذف الكتاب رقم{' '}
              <span className="font-mono-num font-bold text-slate-900">{book.bookNumber}</span>{' '}
              ({book.subject})؟ سيتم حذف السجل ومرفق السكنر نهائياً.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            تراجع
          </button>
          <button
            type="button"
            onClick={() => onConfirm(book)}
            className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800"
          >
            نعم، احذف الكتاب
          </button>
        </div>
      </div>
    </div>
  );
}
