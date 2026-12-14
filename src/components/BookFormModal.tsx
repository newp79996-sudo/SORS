import { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';
import type {
  BookAttachmentMeta,
  BookFormInput,
  BookRecord,
  BookStatus,
} from '../types/archive';
import {
  getBookCompleteness,
  getLocalTodayIso,
  resolveBookStatus,
  validateBookInput,
} from '../utils/archiveLogic';
import { loadAttachmentDataUrl } from '../utils/storage';
import { EntityCombobox } from './EntityCombobox';
import { ScannerField } from './ScannerField';

interface BookFormModalProps {
  isOpen: boolean;
  editingBook: BookRecord | null;
  entities: string[];
  onAddEntity: (entity: string) => void;
  onClose: () => void;
  onSave: (input: BookFormInput, editingBookId?: string) => void;
  onPreviewAttachment: (
    meta: BookAttachmentMeta,
    dataUrl: string,
    title: string
  ) => void;
}

function buildInitialForm(editingBook: BookRecord | null): BookFormInput {
  if (editingBook) {
    return {
      bookNumber: editingBook.bookNumber,
      subject: editingBook.subject,
      direction: editingBook.direction,
      issuer: editingBook.issuer,
      recipientEntity: editingBook.recipientEntity,
      bookDate: editingBook.bookDate,
      receivedDate: editingBook.receivedDate,
      deliveryDateTime: editingBook.deliveryDateTime,
      receiverName: editingBook.receiverName,
      delivererName: editingBook.delivererName,
      status: editingBook.status,
      margin: editingBook.margin ?? '',
      notes: editingBook.notes,
      attachment: editingBook.attachment,
      receiptAttachments: editingBook.receiptAttachments ?? [],
      deliveryAttachment: editingBook.deliveryAttachment ?? null,
      deliveryAttachments: editingBook.deliveryAttachments ?? [],
    };
  }

  const today = getLocalTodayIso();
  return {
    bookNumber: '',
    subject: '',
    direction: 'وارد',
    issuer: '',
    recipientEntity: '',
    bookDate: today,
    receivedDate: '',
    deliveryDateTime: '',
    receiverName: '',
    delivererName: '',
    status: 'قيد الإجراء',
    margin: '',
    notes: '',
    attachment: null,
    receiptAttachments: [],
    deliveryAttachment: null,
    deliveryAttachments: [],
  };
}

export function BookFormModal({
  isOpen,
  editingBook,
  entities,
  onAddEntity,
  onClose,
  onSave,
  onPreviewAttachment,
}: BookFormModalProps) {
  const headingId = useId();

  const [form, setForm] = useState<BookFormInput>(() => buildInitialForm(editingBook));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | null>(null);
  const [receiptAttachmentUrls, setReceiptAttachmentUrls] = useState<Record<string, string>>({});
  const [deliveryDataUrl, setDeliveryDataUrl] = useState<string | null>(null);
  const [deliveryAttachmentUrls, setDeliveryAttachmentUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setForm(buildInitialForm(editingBook));
    setErrors({});

    let active = true;
    if (editingBook?.attachment) {
      loadAttachmentDataUrl(editingBook.attachment).then((url) => {
        if (active) setReceiptDataUrl(url);
      });
    } else {
      setReceiptDataUrl(null);
    }

    if (editingBook?.receiptAttachments?.length) {
      Promise.all(
        editingBook.receiptAttachments.map(async (att) => [att.id, await loadAttachmentDataUrl(att)] as const)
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

    if (editingBook?.deliveryAttachment) {
      loadAttachmentDataUrl(editingBook.deliveryAttachment).then((url) => {
        if (active) setDeliveryDataUrl(url);
      });
    } else {
      setDeliveryDataUrl(null);
    }

    if (editingBook?.deliveryAttachments?.length) {
      Promise.all(
        editingBook.deliveryAttachments.map(async (att) => [att.id, await loadAttachmentDataUrl(att)] as const)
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
  }, [isOpen, editingBook]);

  if (!isOpen) return null;

  function updateField<K extends keyof BookFormInput>(key: K, value: BookFormInput[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'status') {
        const comp = getBookCompleteness(next);
        if (!comp.isComplete && value === 'مؤرشف') {
          next.status = 'قيد الإجراء';
        }
      } else {
        next.status = resolveBookStatus(next);
      }
      return next;
    });
    if (errors[key] || errors.bookNumber || errors.subject) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        if (key === 'bookNumber' || key === 'subject') {
          delete copy.bookNumber;
          delete copy.subject;
        }
        return copy;
      });
    }
  }

  const completeness = getBookCompleteness(form);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validation = validateBookInput(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    if (form.issuer.trim()) onAddEntity(form.issuer.trim());
    if (form.recipientEntity.trim()) onAddEntity(form.recipientEntity.trim());

    onSave(form, editingBook?.id);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <h2 id={headingId} className="text-lg font-bold text-slate-900">
            {editingBook ? `تعديل بيانات الكتاب (${editingBook.bookNumber})` : 'إضافة وأرشفة كتاب رسمي جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة إضافة الكتاب"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Book Number & Status Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="book-number" className="block text-sm font-medium text-slate-800 mb-1.5">
                رقم الكتاب
              </label>
              <input
                id="book-number"
                type="text"
                value={form.bookNumber}
                onChange={(e) => updateField('bookNumber', e.target.value)}
                className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:outline-none focus:ring-2 ${
                  errors.bookNumber
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                    : 'border-slate-300 focus:border-blue-900 focus:ring-blue-900/15'
                }`}
              />
              {errors.bookNumber && <p className="mt-1 text-xs text-rose-600">{errors.bookNumber}</p>}
            </div>

            <div>
              <label htmlFor="book-status" className="block text-sm font-medium text-slate-800 mb-1.5">
                حالة الكتاب
              </label>
              <select
                id="book-status"
                value={form.status}
                onChange={(e) => updateField('status', e.target.value as BookStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              >
                <option value="قيد الإجراء">قيد الإجراء</option>
                <option value="مؤرشف" disabled={!completeness.isComplete}>
                  مؤرشف
                </option>
                <option value="تم التسليم" disabled={!completeness.isComplete}>
                  تم التسليم
                </option>
                <option value="متأخر">متأخر</option>
              </select>
            </div>
          </div>

          {/* Subject */}
          <div>
            <label htmlFor="book-subject" className="block text-sm font-medium text-slate-800 mb-1.5">
              موضوع الكتاب
            </label>
            <input
              id="book-subject"
              type="text"
              value={form.subject}
              onChange={(e) => updateField('subject', e.target.value)}
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.subject
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                  : 'border-slate-300 focus:border-blue-900 focus:ring-blue-900/15'
              }`}
            />
            {errors.subject && <p className="mt-1 text-xs text-rose-600">{errors.subject}</p>}
          </div>

          {/* Entities */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <EntityCombobox
              label="الجهة الصادر منها الكتاب"
              value={form.issuer}
              entities={entities}
              onChange={(val) => updateField('issuer', val)}
              onAddEntity={onAddEntity}
              error={errors.issuer}
            />
            <EntityCombobox
              label="الجهة المرسل إليها الكتاب"
              value={form.recipientEntity}
              entities={entities}
              onChange={(val) => updateField('recipientEntity', val)}
              onAddEntity={onAddEntity}
              error={errors.recipientEntity}
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="book-date" className="block text-sm font-medium text-slate-800 mb-1.5">
                تاريخ الكتاب
              </label>
              <input
                id="book-date"
                type="date"
                value={form.bookDate}
                onChange={(e) => updateField('bookDate', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>

            <div>
              <label htmlFor="received-date" className="block text-sm font-medium text-slate-800 mb-1.5">
                تاريخ استلام الكتاب
              </label>
              <input
                id="received-date"
                type="date"
                value={form.receivedDate}
                onChange={(e) => updateField('receivedDate', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>

            <div>
              <label htmlFor="delivery-datetime" className="block text-sm font-medium text-slate-800 mb-1.5">
                تاريخ ووقت التسليم
              </label>
              <input
                id="delivery-datetime"
                type="datetime-local"
                value={form.deliveryDateTime}
                onChange={(e) => updateField('deliveryDateTime', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono-num text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>
          </div>

          {/* Receiver & Deliverer */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="receiver-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                اسم المستلم
              </label>
              <input
                id="receiver-name"
                type="text"
                value={form.receiverName}
                onChange={(e) => updateField('receiverName', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>

            <div>
              <label htmlFor="deliverer-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                اسم المُسلِّم
              </label>
              <input
                id="deliverer-name"
                type="text"
                value={form.delivererName}
                onChange={(e) => updateField('delivererName', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>
          </div>

          {/* Margin & Notes */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="book-margin" className="block text-sm font-medium text-slate-800 mb-1.5">
                الهامش
              </label>
              <textarea
                id="book-margin"
                rows={2}
                value={form.margin}
                onChange={(e) => updateField('margin', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>

            <div>
              <label htmlFor="book-notes" className="block text-sm font-medium text-slate-800 mb-1.5">
                ملاحظات
              </label>
              <textarea
                id="book-notes"
                rows={2}
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>
          </div>

          {/* Receipt & Delivery Scanner Sections */}
          <div className="grid grid-cols-1 gap-4">
            <ScannerField
              testId="scanner-receipt"
              title="صورة الاستلام"
              scanStage="استلام"
              attachment={form.attachment}
              dataUrl={receiptDataUrl}
              attachments={form.receiptAttachments}
              attachmentDataUrls={receiptAttachmentUrls}
              bookMeta={{
                bookNumber: form.bookNumber,
                date: form.receivedDate || form.bookDate,
                issuer: form.issuer,
                recipientEntity: form.recipientEntity,
                subject: form.subject,
              }}
              onChange={(meta, url) => {
                setReceiptDataUrl(url);
                updateField('attachment', meta);
              }}
              onAttachmentsChange={(nextMetas, nextUrls) => {
                setReceiptAttachmentUrls(nextUrls);
                updateField('receiptAttachments', nextMetas);
              }}
              onPreviewAttachment={onPreviewAttachment}
            />

            <ScannerField
              testId="scanner-delivery"
              title="صورة التسليم"
              scanStage="تسليم"
              attachment={form.deliveryAttachment}
              dataUrl={deliveryDataUrl}
              attachments={form.deliveryAttachments}
              attachmentDataUrls={deliveryAttachmentUrls}
              bookMeta={{
                bookNumber: form.bookNumber,
                date: form.deliveryDateTime ? form.deliveryDateTime.slice(0, 10) : form.bookDate,
                issuer: form.issuer,
                recipientEntity: form.recipientEntity,
                subject: form.subject,
              }}
              onChange={(meta, url) => {
                setDeliveryDataUrl(url);
                updateField('deliveryAttachment', meta);
              }}
              onAttachmentsChange={(nextMetas, nextUrls) => {
                setDeliveryAttachmentUrls(nextUrls);
                updateField('deliveryAttachments', nextMetas);
              }}
              onPreviewAttachment={onPreviewAttachment}
            />
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
            >
              {editingBook ? 'حفظ التعديلات' : 'حفظ وأرشفة الكتاب'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
