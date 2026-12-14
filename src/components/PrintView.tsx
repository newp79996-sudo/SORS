import type { BookRecord } from '../types/archive';
import { formatDateDisplay, formatDateTimeDisplay } from '../utils/archiveLogic';

export type PrintTarget =
  | { mode: 'report'; books: BookRecord[]; subtitle: string }
  | { mode: 'document'; title: string; dataUrl: string; fileName: string }
  | null;

interface PrintViewProps {
  target: PrintTarget;
}

export function PrintView({ target }: PrintViewProps) {
  if (!target) return null;

  if (target.mode === 'document') {
    return (
      <div className="hidden print-only p-4 text-center" dir="rtl">
        <div className="mb-4 border-b border-slate-300 pb-2 text-right">
          <h1 className="text-base font-bold text-slate-900">{target.title}</h1>
          <p className="text-xs text-slate-600">{target.fileName}</p>
        </div>
        <img
          src={target.dataUrl}
          alt={target.title}
          className="mx-auto max-h-[250mm] max-w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className="hidden print-only p-2" dir="rtl">
      <div className="mb-5 border-b-2 border-slate-800 pb-3 flex items-baseline justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            شركة نيوبورت ال بي للصناعات المحدودة — سجل حركة الكتب الرسمية
          </h1>
          <p className="mt-1 text-xs text-slate-600">{target.subtitle}</p>
        </div>
        <div className="text-xs font-mono-num text-slate-600">
          العدد الإجمالي: {target.books.length}
        </div>
      </div>

      <table className="w-full border-collapse text-right text-xs">
        <thead>
          <tr className="border-b border-slate-400 bg-slate-100">
            <th className="border border-slate-300 px-2 py-2">رقم الكتاب</th>
            <th className="border border-slate-300 px-2 py-2">الموضوع</th>
            <th className="border border-slate-300 px-2 py-2">الجهة الصادرة</th>
            <th className="border border-slate-300 px-2 py-2">الجهة المرسل إليها</th>
            <th className="border border-slate-300 px-2 py-2">تاريخ الكتاب</th>
            <th className="border border-slate-300 px-2 py-2">تاريخ التسليم</th>
            <th className="border border-slate-300 px-2 py-2">المستلم</th>
            <th className="border border-slate-300 px-2 py-2">الهامش</th>
            <th className="border border-slate-300 px-2 py-2">الحالة</th>
          </tr>
        </thead>
        <tbody>
          {target.books.map((book) => (
            <tr key={book.id}>
              <td className="border border-slate-300 px-2 py-1.5 font-mono-num font-bold">
                {book.bookNumber}
              </td>
              <td className="border border-slate-300 px-2 py-1.5">{book.subject}</td>
              <td className="border border-slate-300 px-2 py-1.5">{book.issuer}</td>
              <td className="border border-slate-300 px-2 py-1.5">{book.recipientEntity}</td>
              <td className="border border-slate-300 px-2 py-1.5 font-mono-num">
                {formatDateDisplay(book.bookDate)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 font-mono-num">
                {formatDateTimeDisplay(book.deliveryDateTime)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5">{book.receiverName}</td>
              <td className="border border-slate-300 px-2 py-1.5">{book.margin || '—'}</td>
              <td className="border border-slate-300 px-2 py-1.5 font-semibold">{book.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
