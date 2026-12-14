import {
  ArrowLeftRight,
  FileSearch,
  History,
  Plus,
  ScanEye,
  Trash2,
} from 'lucide-react';
import type { BookRecord } from '../types/archive';
import { formatDateDisplay, formatDateTimeDisplay } from '../utils/archiveLogic';
import { StatusLabel } from './StatusLabel';

interface BooksTableProps {
  books: BookRecord[];
  totalBooksCount: number;
  onViewDetails: (book: BookRecord) => void;
  onPreviewScanner: (book: BookRecord) => void;
  onEditOrHandover: (book: BookRecord) => void;
  onDelete: (book: BookRecord) => void;
  onOpenNewBook: () => void;
  onResetFilters: () => void;
}

export function BooksTable({
  books,
  totalBooksCount,
  onViewDetails,
  onPreviewScanner,
  onEditOrHandover,
  onDelete,
  onOpenNewBook,
  onResetFilters,
}: BooksTableProps) {
  if (books.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
        <FileSearch className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
        <h3 className="mt-4 text-base font-semibold text-slate-900">
          {totalBooksCount === 0
            ? 'لا توجد كتب مسجلة في الأرشيف بعد'
            : 'لم يتم العثور على كتب مطابقة لمعايير البحث'}
        </h3>
        <div className="mt-5 flex justify-center">
          {totalBooksCount === 0 ? (
            <button
              type="button"
              onClick={onOpenNewBook}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-950"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>إضافة أول كتاب</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              إعادة ضبط البحث والفلاتر
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="جدول الكتب الرسمية"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-right text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th scope="col" className="px-3 py-3.5 whitespace-nowrap">
                رقم الكتاب
              </th>
              <th scope="col" className="px-3 py-3.5 min-w-[180px]">
                موضوع الكتاب
              </th>
              <th scope="col" className="px-3 py-3.5">
                الجهة الصادر منها / المرسل إليها
              </th>
              <th scope="col" className="px-3 py-3.5 whitespace-nowrap">
                التواريخ
              </th>
              <th scope="col" className="px-3 py-3.5 whitespace-nowrap">
                المُسلِّم والمستلم
              </th>
              <th scope="col" className="px-3 py-3.5 whitespace-nowrap">
                الحالة
              </th>
              <th scope="col" className="px-3 py-3.5 text-left whitespace-nowrap">
                الإجراءات
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {books.map((book) => (
              <tr
                key={book.id}
                data-testid={`book-row-${book.bookNumber || book.id}`}
                className="transition-colors hover:bg-slate-50/80"
              >
                {/* Book Number & Movements */}
                <td className="px-3 py-3.5 align-top whitespace-nowrap">
                  <div className="font-mono-num text-sm font-bold text-slate-900">
                    {book.bookNumber || 'بدون رقم'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    <span className="font-mono-num">{book.history.length}</span> حركات
                  </div>
                </td>

                {/* Subject */}
                <td className="px-3 py-3.5 align-top">
                  <button
                    type="button"
                    onClick={() => onViewDetails(book)}
                    className="text-right font-medium text-slate-900 hover:text-blue-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
                  >
                    {book.subject || 'بدون موضوع'}
                  </button>
                  {book.margin && (
                    <p className="mt-1 line-clamp-1 text-xs font-medium text-blue-900">
                      الهامش: {book.margin}
                    </p>
                  )}
                  {book.notes && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{book.notes}</p>
                  )}
                </td>

                {/* Entities */}
                <td className="px-3 py-3.5 align-top">
                  <div className="text-xs font-medium text-slate-800">
                    {book.issuer || 'غير محدد'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    إلى: {book.recipientEntity || 'غير محدد'}
                  </div>
                </td>

                {/* Dates */}
                <td className="px-3 py-3.5 align-top whitespace-nowrap">
                  <div className="text-xs text-slate-700">
                    الكتاب:{' '}
                    <span className="font-mono-num font-medium">
                      {formatDateDisplay(book.bookDate)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    الاستلام:{' '}
                    <span className="font-mono-num">{formatDateDisplay(book.receivedDate)}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    التسليم:{' '}
                    <span className="font-mono-num">
                      {formatDateTimeDisplay(book.deliveryDateTime)}
                    </span>
                  </div>
                </td>

                {/* Deliverer & Receiver */}
                <td className="px-3 py-3.5 align-top whitespace-nowrap">
                  <div className="text-xs font-medium text-slate-800">
                    المستلم: {book.receiverName || 'غير محدد'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    المُسلِّم: {book.delivererName || 'غير محدد'}
                  </div>
                </td>

                {/* Status */}
                <td className="px-3 py-3.5 align-top whitespace-nowrap">
                  <StatusLabel status={book.status} />
                </td>

                {/* Actions */}
                <td className="px-3 py-3.5 align-top whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onViewDetails(book)}
                      aria-label={`عرض تفاصيل ومسار الكتاب ${book.bookNumber}`}
                      title="عرض التفاصيل ومسار الكتاب"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-900 whitespace-nowrap shrink-0"
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>المسار</span>
                    </button>

                    {(() => {
                      const totalScans =
                        (book.attachment ? 1 : 0) +
                        (book.deliveryAttachment ? 1 : 0) +
                        (book.receiptAttachments?.length ?? 0) +
                        (book.deliveryAttachments?.length ?? 0);
                      return (
                        <button
                          type="button"
                          disabled={totalScans === 0}
                          onClick={() => onPreviewScanner(book)}
                          aria-label={`معاينة وطباعة السكنر للكتاب ${book.bookNumber}`}
                          title={
                            totalScans > 0
                              ? 'معاينة وطباعة صور السكنر والمرفقات'
                              : 'لا يوجد مرفق سكنر لهذا الكتاب'
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-900 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                        >
                          <ScanEye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            السكنر{totalScans > 1 ? ` (${totalScans})` : ''}
                          </span>
                        </button>
                      );
                    })()}

                    <button
                      type="button"
                      onClick={() => onEditOrHandover(book)}
                      aria-label={`تعديل أو تسليم الكتاب ${book.bookNumber}`}
                      title="تعديل أو تسليم لموظف آخر"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-900 whitespace-nowrap shrink-0"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>تعديل / تسليم</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(book)}
                      aria-label={`حذف الكتاب ${book.bookNumber}`}
                      title="حذف الكتاب"
                      className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white p-1.5 text-rose-700 hover:bg-rose-50 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
