import { useEffect, useId, useState } from 'react';
import {
  ArrowLeftRight,
  Edit3,
  FileText,
  Printer,
  ScanEye,
  Send,
  X,
} from 'lucide-react';
import type {
  BookAttachmentMeta,
  BookRecord,
  BookStatus,
  HandoverInput,
} from '../types/archive';
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  getLocalNowDateTimeInput,
} from '../utils/archiveLogic';
import { loadAttachmentDataUrl } from '../utils/storage';
import { ScannerField } from './ScannerField';
import { StatusLabel } from './StatusLabel';

interface BookDetailsDrawerProps {
  book: BookRecord | null;
  onClose: () => void;
  onHandover: (bookId: string, movement: HandoverInput) => void;
  onOpenEdit: (book: BookRecord) => void;
  onPreviewAttachment: (
    meta: BookAttachmentMeta,
    dataUrl: string,
    title: string
  ) => void;
}

export function BookDetailsDrawer({
  book,
  onClose,
  onHandover,
  onOpenEdit,
  onPreviewAttachment,
}: BookDetailsDrawerProps) {
  const headingId = useId();
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [receiptAttachmentUrls, setReceiptAttachmentUrls] = useState<Record<string, string>>({});
  const [deliveryAttachmentUrl, setDeliveryAttachmentUrl] = useState<string | null>(null);
  const [deliveryAttachmentUrls, setDeliveryAttachmentUrls] = useState<Record<string, string>>({});
  const [showHandoverForm, setShowHandoverForm] = useState(false);

  const [fromEmployee, setFromEmployee] = useState('');
  const [receivedAt, setReceivedAt] = useState('');
  const [toEmployee, setToEmployee] = useState('');
  const [deliveredAt, setDeliveredAt] = useState('');
  const [statusAfter, setStatusAfter] = useState<BookStatus>('تم التسليم');
  const [notes, setNotes] = useState('');
  const [handoverScanMeta, setHandoverScanMeta] = useState<BookAttachmentMeta | null>(null);
  const [handoverScanUrl, setHandoverScanUrl] = useState<string | null>(null);
  const [handoverAttachments, setHandoverAttachments] = useState<BookAttachmentMeta[]>([]);
  const [handoverAttachmentUrls, setHandoverAttachmentUrls] = useState<Record<string, string>>({});
  const [handoverError, setHandoverError] = useState<string | null>(null);

  useEffect(() => {
    if (!book) return;
    setShowHandoverForm(false);
    setFromEmployee(book.receiverName);
    setReceivedAt(book.deliveryDateTime || book.receivedDate);
    setToEmployee('');
    setDeliveredAt(getLocalNowDateTimeInput());
    setStatusAfter('تم التسليم');
    setNotes('');
    setHandoverScanMeta(null);
    setHandoverScanUrl(null);
    setHandoverAttachments([]);
    setHandoverAttachmentUrls({});
    setHandoverError(null);

    let active = true;
    if (book.attachment) {
      loadAttachmentDataUrl(book.attachment).then((url) => {
        if (active) setAttachmentUrl(url);
      });
    } else {
      setAttachmentUrl(null);
    }

    if (book.receiptAttachments?.length) {
      Promise.all(
        book.receiptAttachments.map(async (att) => [att.id, await loadAttachmentDataUrl(att)] as const)
      ).then((entries) => {
        if (!active) return;
        const map: Record<string, string> = {};
        entries.forEach(([id, url]) => {
          if (url) map[id] = url;
        });
        setReceiptAttachmentUrls(map);
      });
    } else {
      setReceiptAttachmentUrls({});
    }

    if (book.deliveryAttachment) {
      loadAttachmentDataUrl(book.deliveryAttachment).then((url) => {
        if (active) setDeliveryAttachmentUrl(url);
      });
    } else {
      setDeliveryAttachmentUrl(null);
    }

    if (book.deliveryAttachments?.length) {
      Promise.all(
        book.deliveryAttachments.map(async (att) => [att.id, await loadAttachmentDataUrl(att)] as const)
      ).then((entries) => {
        if (!active) return;
        const map: Record<string, string> = {};
        entries.forEach(([id, url]) => {
          if (url) map[id] = url;
        });
        setDeliveryAttachmentUrls(map);
      });
    } else {
      setDeliveryAttachmentUrls({});
    }

    return () => {
      active = false;
    };
  }, [book]);

  if (!book) return null;

  const receiptAttachments = book.receiptAttachments ?? [];
  const deliveryAttachments = book.deliveryAttachments ?? [];

  function handleHandoverSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fromEmployee.trim() || !toEmployee.trim() || !deliveredAt) {
      setHandoverError('يرجى إدخال اسم المُسلِّم واسم المستلم الجديد وتاريخ ووقت التسليم.');
      return;
    }

    onHandover(book!.id, {
      fromEmployee: fromEmployee.trim(),
      receivedAt: receivedAt.trim() || book!.receivedDate,
      toEmployee: toEmployee.trim(),
      deliveredAt,
      statusAfter,
      notes: notes.trim(),
      deliveryAttachment: handoverScanMeta ?? undefined,
      deliveryAttachments: handoverAttachments,
    });

    setShowHandoverForm(false);
    setToEmployee('');
    setNotes('');
    setHandoverScanMeta(null);
    setHandoverScanUrl(null);
    setHandoverAttachments([]);
    setHandoverAttachmentUrls({});
    setHandoverError(null);
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-r border-slate-200">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono-num font-bold text-blue-900">{book.bookNumber}</span>
              <span aria-hidden="true">·</span>
              <StatusLabel status={book.status} />
            </div>
            <h2 id={headingId} className="mt-1.5 text-lg font-bold text-slate-900 leading-snug">
              {book.subject}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تفاصيل الكتاب"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowHandoverForm((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-950 whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              <span>تسليم لموظف آخر</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenEdit(book)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span>تعديل البيانات</span>
            </button>

            {book.attachment && attachmentUrl && (
              <button
                type="button"
                onClick={() =>
                  onPreviewAttachment(
                    book.attachment!,
                    attachmentUrl,
                    `صورة الاستلام — ${book.subject || book.bookNumber}`
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <ScanEye className="h-4 w-4 text-blue-900" aria-hidden="true" />
                <span>صورة الاستلام</span>
              </button>
            )}

            {book.deliveryAttachment && deliveryAttachmentUrl && (
              <button
                type="button"
                onClick={() =>
                  onPreviewAttachment(
                    book.deliveryAttachment!,
                    deliveryAttachmentUrl,
                    `صورة التسليم — ${book.subject || book.bookNumber}`
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <ScanEye className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>صورة التسليم</span>
              </button>
            )}
          </div>

          {/* Inline Handover / Transfer Form */}
          {showHandoverForm && (
            <form
              onSubmit={handleHandoverSubmit}
              className="rounded-xl border border-blue-900/20 bg-blue-50/40 p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  تسجيل حركة تسليم ونقل عهدة جديدة
                </h3>
                <button
                  type="button"
                  onClick={() => setShowHandoverForm(false)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  إلغاء
                </button>
              </div>

              {handoverError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {handoverError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="handover-from"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    اسم المُسلِّم (الحائز الحالي)
                  </label>
                  <input
                    id="handover-from"
                    type="text"
                    value={fromEmployee}
                    onChange={(e) => setFromEmployee(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="handover-to"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    اسم المستلم الجديد <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="handover-to"
                    type="text"
                    value={toEmployee}
                    onChange={(e) => setToEmployee(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="handover-datetime"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    تاريخ ووقت التسليم <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="handover-datetime"
                    type="datetime-local"
                    value={deliveredAt}
                    onChange={(e) => setDeliveredAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-num text-slate-900 focus:border-blue-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="handover-status"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    حالة الكتاب بعد الحركة
                  </label>
                  <select
                    id="handover-status"
                    value={statusAfter}
                    onChange={(e) => setStatusAfter(e.target.value as BookStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
                  >
                    <option value="تم التسليم">تم التسليم</option>
                    <option value="قيد الإجراء">قيد الإجراء</option>
                    <option value="مؤرشف">مؤرشف</option>
                    <option value="متأخر">متأخر</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="handover-notes"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  ملاحظات الحركة
                </label>
                <input
                  id="handover-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
                />
              </div>

              <ScannerField
                compact
                testId="handover-scanner-delivery"
                title="صورة التسليم"
                scanStage="تسليم"
                attachment={handoverScanMeta}
                dataUrl={handoverScanUrl}
                attachments={handoverAttachments}
                attachmentDataUrls={handoverAttachmentUrls}
                bookMeta={{
                  bookNumber: book.bookNumber,
                  date: deliveredAt ? deliveredAt.slice(0, 10) : book.bookDate,
                  issuer: book.issuer,
                  recipientEntity: book.recipientEntity,
                  subject: book.subject,
                }}
                onChange={(meta, url) => {
                  setHandoverScanMeta(meta);
                  setHandoverScanUrl(url);
                }}
                onAttachmentsChange={(nextMetas, nextUrls) => {
                  setHandoverAttachments(nextMetas);
                  setHandoverAttachmentUrls(nextUrls);
                }}
                onPreviewAttachment={onPreviewAttachment}
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-950"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تأكيد التسليم وحفظ السجل</span>
                </button>
              </div>
            </form>
          )}

          {/* Metadata Summary Grid */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">الجهة الصادر منها</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {book.issuer || 'غير محدد'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">الجهة المرسل إليها</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {book.recipientEntity || 'غير محدد'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">تاريخ الكتاب / تاريخ الاستلام</p>
              <p className="mt-0.5 text-sm font-mono-num text-slate-800">
                {formatDateDisplay(book.bookDate)} · استلام {formatDateDisplay(book.receivedDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">آخر تسليم مسجل</p>
              <p className="mt-0.5 text-sm font-mono-num text-slate-800">
                {formatDateTimeDisplay(book.deliveryDateTime)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">المستلم الحالي</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {book.receiverName || 'غير محدد'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">الموظف المُسلِّم</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {book.delivererName || 'غير محدد'}
              </p>
            </div>
            {book.margin && (
              <div className="sm:col-span-2 border-t border-slate-200 pt-3">
                <p className="text-xs text-slate-500">الهامش</p>
                <p className="mt-0.5 text-sm font-medium text-blue-950">{book.margin}</p>
              </div>
            )}
            {book.notes && (
              <div className="sm:col-span-2 border-t border-slate-200 pt-3">
                <p className="text-xs text-slate-500">ملاحظات عامة</p>
                <p className="mt-0.5 text-sm text-slate-700">{book.notes}</p>
              </div>
            )}
          </div>

          {/* Attachment Thumbnail Cards (Receipt & Delivery Scans + Attachments) */}
          {(book.attachment && attachmentUrl) ||
          receiptAttachments.length > 0 ||
          (book.deliveryAttachment && deliveryAttachmentUrl) ||
          deliveryAttachments.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {((book.attachment && attachmentUrl) || receiptAttachments.length > 0) && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">صورة الاستلام</h3>
                    {book.attachment && attachmentUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onPreviewAttachment(
                            book.attachment!,
                            attachmentUrl,
                            `صورة الاستلام — ${book.subject || book.bookNumber}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>فتح وطباعة</span>
                      </button>
                    )}
                  </div>

                  {book.attachment &&
                    attachmentUrl &&
                    (book.attachment.mimeType === 'application/pdf' ? (
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <FileText className="h-7 w-7 text-blue-900 shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-900">
                            {book.attachment.fileName}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onPreviewAttachment(
                            book.attachment!,
                            attachmentUrl,
                            `صورة الاستلام — ${book.subject || book.bookNumber}`
                          )
                        }
                        className="block w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-900/40 transition-colors"
                      >
                        <img
                          src={attachmentUrl}
                          alt={`صورة الاستلام ${book.bookNumber}`}
                          className="mx-auto max-h-48 w-full object-contain bg-slate-50 p-2"
                        />
                      </button>
                    ))}

                  {receiptAttachments.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        المرفقات ({receiptAttachments.length})
                      </p>
                      <div className="space-y-1.5">
                        {receiptAttachments.map((att, idx) => {
                          const attUrl = receiptAttachmentUrls[att.id] ?? att.inlineDataUrl ?? '';
                          return (
                            <div
                              key={att.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                            >
                              <span className="truncate text-xs text-slate-800">
                                مرفق {idx + 1}: {att.fileName}
                              </span>
                              {attUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPreviewAttachment(
                                      att,
                                      attUrl,
                                      `مرفق استلام ${idx + 1} — ${book.subject || book.bookNumber}`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 shrink-0"
                                >
                                  <Printer className="h-3 w-3" aria-hidden="true" />
                                  <span>فتح وطباعة</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {((book.deliveryAttachment && deliveryAttachmentUrl) ||
                deliveryAttachments.length > 0) && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">صورة التسليم</h3>
                    {book.deliveryAttachment && deliveryAttachmentUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onPreviewAttachment(
                            book.deliveryAttachment!,
                            deliveryAttachmentUrl,
                            `صورة التسليم — ${book.subject || book.bookNumber}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>فتح وطباعة</span>
                      </button>
                    )}
                  </div>

                  {book.deliveryAttachment &&
                    deliveryAttachmentUrl &&
                    (book.deliveryAttachment.mimeType === 'application/pdf' ? (
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <FileText className="h-7 w-7 text-emerald-700 shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-900">
                            {book.deliveryAttachment.fileName}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onPreviewAttachment(
                            book.deliveryAttachment!,
                            deliveryAttachmentUrl,
                            `صورة التسليم — ${book.subject || book.bookNumber}`
                          )
                        }
                        className="block w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-900/40 transition-colors"
                      >
                        <img
                          src={deliveryAttachmentUrl}
                          alt={`صورة التسليم ${book.bookNumber}`}
                          className="mx-auto max-h-48 w-full object-contain bg-slate-50 p-2"
                        />
                      </button>
                    ))}

                  {deliveryAttachments.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        المرفقات ({deliveryAttachments.length})
                      </p>
                      <div className="space-y-1.5">
                        {deliveryAttachments.map((att, idx) => {
                          const attUrl = deliveryAttachmentUrls[att.id] ?? att.inlineDataUrl ?? '';
                          return (
                            <div
                              key={att.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                            >
                              <span className="truncate text-xs text-slate-800">
                                مرفق {idx + 1}: {att.fileName}
                              </span>
                              {attUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPreviewAttachment(
                                      att,
                                      attUrl,
                                      `مرفق تسليم ${idx + 1} — ${book.subject || book.bookNumber}`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 shrink-0"
                                >
                                  <Printer className="h-3 w-3" aria-hidden="true" />
                                  <span>فتح وطباعة</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}

          {/* Chronological Audit Trail Timeline */}
          <div data-testid="audit-timeline">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                سجل حركة الكتاب والمسار الزمني (Audit Trail)
              </h3>
              <span className="text-xs text-slate-500 font-mono-num">
                {book.history.length} قيود مسجلة
              </span>
            </div>

            <ol className="relative space-y-4 border-r border-slate-200 pr-5 mr-2">
              {[...book.history].reverse().map((event, revIdx) => {
                const stepNum = book.history.length - revIdx;
                const isLatest = revIdx === 0;
                return (
                  <li key={event.id} className="relative">
                    <span
                      className={`absolute -right-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                        isLatest ? 'bg-blue-900' : 'bg-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          <span className="font-mono-num text-blue-900">#{stepNum}</span>{' '}
                          {event.actionType}
                        </span>
                        <StatusLabel status={event.statusAfter} />
                      </div>

                    <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-slate-600 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-400">من (المُسلِّم): </span>
                        <span className="font-medium text-slate-800">{event.fromEmployee}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">تاريخ الاستلام: </span>
                        <span className="font-mono-num text-slate-800">
                          {formatDateTimeDisplay(event.receivedAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">إلى (المستلم): </span>
                        <span className="font-medium text-slate-800">{event.toEmployee}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">تاريخ ووقت التسليم: </span>
                        <span className="font-mono-num text-slate-800">
                          {formatDateTimeDisplay(event.deliveredAt)}
                        </span>
                      </div>
                    </div>

                    {event.notes && (
                      <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                        ملاحظة: {event.notes}
                      </p>
                    )}

                    {event.attachments && event.attachments.length > 0 && (
                      <p className="mt-1 text-[11px] font-medium text-blue-900">
                        مرفقات التسليم المسجلة: {event.attachments.length}
                      </p>
                    )}
                  </div>
                </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
