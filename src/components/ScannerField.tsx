import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  FileText,
  Paperclip,
  Printer,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BookAttachmentMeta } from '../types/archive';
import { createId, getLocalTodayIso } from '../utils/archiveLogic';
import { createOfficialScanSvgDataUrl, saveAttachmentDataUrl } from '../utils/storage';

interface ScannerFieldProps {
  title: string;
  scanStage: 'استلام' | 'تسليم';
  attachment: BookAttachmentMeta | null;
  dataUrl: string | null;
  attachments?: BookAttachmentMeta[];
  attachmentDataUrls?: Record<string, string>;
  bookMeta: {
    bookNumber: string;
    date: string;
    issuer: string;
    recipientEntity: string;
    subject: string;
  };
  onChange: (meta: BookAttachmentMeta | null, dataUrl: string | null) => void;
  onAttachmentsChange?: (
    nextMetas: BookAttachmentMeta[],
    nextUrls: Record<string, string>
  ) => void;
  onPreviewAttachment: (
    meta: BookAttachmentMeta,
    dataUrl: string,
    title: string
  ) => void;
  testId?: string;
  compact?: boolean;
}

export function ScannerField({
  title,
  scanStage,
  attachment,
  dataUrl,
  attachments = [],
  attachmentDataUrls = {},
  bookMeta,
  onChange,
  onAttachmentsChange,
  onPreviewAttachment,
  testId,
  compact = false,
}: ScannerFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const extraFilesInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [scannerBusy, setScannerBusy] = useState(false);
  const [extraScannerBusy, setExtraScannerBusy] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  function stopCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(typeof reader.result === 'string' ? reader.result : '');
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const resultUrl = await readFileAsDataUrl(file);
    if (!resultUrl) {
      e.target.value = '';
      return;
    }
    const attId = createId('att');
    await saveAttachmentDataUrl(attId, resultUrl);
    const meta: BookAttachmentMeta = {
      id: attId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      source: 'upload',
      inlineDataUrl: resultUrl.length <= 120000 ? resultUrl : undefined,
    };
    onChange(meta, resultUrl);
    e.target.value = '';
  }

  async function handleScannerAcquire() {
    setScannerBusy(true);
    setCameraError(null);
    await new Promise((resolve) => setTimeout(resolve, 350));

    const generatedUrl = createOfficialScanSvgDataUrl({
      bookNumber: bookMeta.bookNumber.trim() || '2026/جديد',
      date: bookMeta.date || getLocalTodayIso(),
      issuer: bookMeta.issuer.trim() || 'الجهة الصادرة الرسمية',
      recipientEntity: bookMeta.recipientEntity.trim() || 'الجهة المستلمة',
      subject: bookMeta.subject.trim() || 'وثيقة مسحوبة عبر سكنر الطابعة',
      scanStage,
    });

    const stagePrefix = scanStage === 'تسليم' ? 'delivery_scan' : 'receipt_scan';
    const attId = createId('att');
    await saveAttachmentDataUrl(attId, generatedUrl);
    const meta: BookAttachmentMeta = {
      id: attId,
      fileName: `${stagePrefix}_${(bookMeta.bookNumber || 'doc').replace(/[^\w\u0600-\u06FF-]/g, '_')}.svg`,
      mimeType: 'image/svg+xml',
      size: generatedUrl.length,
      source: 'scanner',
      inlineDataUrl: generatedUrl,
    };

    onChange(meta, generatedUrl);
    setScannerBusy(false);
  }

  async function handleExtraScannerAcquire() {
    if (!onAttachmentsChange) return;
    setExtraScannerBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 350));

    const nextNumber = attachments.length + 1;
    const generatedUrl = createOfficialScanSvgDataUrl({
      bookNumber: bookMeta.bookNumber.trim() || '2026/جديد',
      date: bookMeta.date || getLocalTodayIso(),
      issuer: bookMeta.issuer.trim() || 'الجهة الصادرة الرسمية',
      recipientEntity: bookMeta.recipientEntity.trim() || 'الجهة المستلمة',
      subject: bookMeta.subject.trim() || 'مرفق كتاب مسحوب عبر سكنر الطابعة',
      scanStage,
      attachmentNumber: nextNumber,
    });

    const stagePrefix = scanStage === 'تسليم' ? 'delivery_att' : 'receipt_att';
    const attId = createId('att');
    await saveAttachmentDataUrl(attId, generatedUrl);
    const meta: BookAttachmentMeta = {
      id: attId,
      fileName: `${stagePrefix}_${nextNumber}_${(bookMeta.bookNumber || 'doc').replace(/[^\w\u0600-\u06FF-]/g, '_')}.svg`,
      mimeType: 'image/svg+xml',
      size: generatedUrl.length,
      source: 'scanner',
      inlineDataUrl: generatedUrl,
    };

    onAttachmentsChange(
      [...attachments, meta],
      { ...attachmentDataUrls, [attId]: generatedUrl }
    );
    setExtraScannerBusy(false);
  }

  async function handleExtraFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    if (!onAttachmentsChange) return;
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const nextMetas: BookAttachmentMeta[] = [...attachments];
    const nextUrls: Record<string, string> = { ...attachmentDataUrls };

    for (const file of files) {
      const resultUrl = await readFileAsDataUrl(file);
      if (!resultUrl) continue;
      const attId = createId('att');
      await saveAttachmentDataUrl(attId, resultUrl);
      nextMetas.push({
        id: attId,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        source: 'upload',
        inlineDataUrl: resultUrl.length <= 120000 ? resultUrl : undefined,
      });
      nextUrls[attId] = resultUrl;
    }

    onAttachmentsChange(nextMetas, nextUrls);
    e.target.value = '';
  }

  function handleRemoveExtraAttachment(attId: string) {
    if (!onAttachmentsChange) return;
    const nextMetas = attachments.filter((item) => item.id !== attId);
    const nextUrls = { ...attachmentDataUrls };
    delete nextUrls[attId];
    onAttachmentsChange(nextMetas, nextUrls);
  }

  async function handleStartCamera() {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('الكاميرا غير مدعومة في هذا المتصفح.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraError('تعذر الوصول إلى الكاميرا.');
    }
  }

  async function handleCapturePhoto() {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1200;
    canvas.height = video.videoHeight || 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const capturedUrl = canvas.toDataURL('image/jpeg', 0.9);
    const attId = createId('att');
    await saveAttachmentDataUrl(attId, capturedUrl);
    const meta: BookAttachmentMeta = {
      id: attId,
      fileName: `camera_${scanStage}_${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      size: capturedUrl.length,
      source: 'camera',
      inlineDataUrl: capturedUrl.length <= 120000 ? capturedUrl : undefined,
    };

    onChange(meta, capturedUrl);
    stopCameraStream();
  }

  const previewTitle = `${title} — ${bookMeta.subject || bookMeta.bookNumber || 'وثيقة'}`;

  return (
    <div
      data-testid={testId}
      className={`rounded-lg border border-slate-200 ${
        compact ? 'bg-white p-3 space-y-3' : 'bg-slate-50/70 p-4 space-y-3.5'
      }`}
    >
      {/* Main Scan Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h3 className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-slate-900`}>
          {title}
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={scannerBusy}
            onClick={handleScannerAcquire}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-950 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{scannerBusy ? 'جاري المسح من الطابعة...' : 'سكنر من الطابعة'}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,application/pdf"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>رفع صورة / PDF</span>
          </button>

          {!cameraActive ? (
            <button
              type="button"
              onClick={handleStartCamera}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>التقاط مباشر</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCameraStream}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 whitespace-nowrap shrink-0"
            >
              <span>إيقاف الكاميرا</span>
            </button>
          )}
        </div>
      </div>

      {cameraError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {cameraError}
        </div>
      )}

      {cameraActive && (
        <div className="space-y-3 rounded-lg border border-slate-300 bg-slate-900 p-3">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="mx-auto max-h-56 rounded bg-black object-contain"
          />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleCapturePhoto}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>التقاط صورة الوثيقة</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Scan Preview Card */}
      {attachment && dataUrl && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
          <div className="flex items-center gap-3 min-w-0">
            {attachment.mimeType === 'application/pdf' ? (
              <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-100 text-blue-900">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
            ) : (
              <img
                src={dataUrl}
                alt={attachment.fileName}
                className="h-12 w-10 shrink-0 rounded border border-slate-200 object-cover bg-slate-50"
              />
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-900">
                {attachment.fileName}
              </p>
              <p className="text-[11px] text-slate-500">
                {attachment.source === 'scanner'
                  ? 'سكنر من الطابعة'
                  : attachment.source === 'camera'
                    ? 'التقاط مباشر'
                    : 'ملف مرفوع'}{' '}
                · {(attachment.size / 1024).toFixed(1)} ك.ب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPreviewAttachment(attachment, dataUrl, previewTitle)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>معاينة</span>
            </button>
            <button
              type="button"
              onClick={() => onPreviewAttachment(attachment, dataUrl, previewTitle)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>طباعة</span>
            </button>
            <button
              type="button"
              onClick={() => onChange(null, null)}
              aria-label={`إزالة ${title}`}
              className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Additional Attachments Section */}
      {onAttachmentsChange && (
        <div
          data-testid={testId ? `${testId}-attachments` : undefined}
          className="border-t border-slate-200 pt-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Paperclip className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
              <span>
                المرفقات{attachments.length > 0 ? ` (${attachments.length})` : ''}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={extraScannerBusy}
                onClick={handleExtraScannerAcquire}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-900/25 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{extraScannerBusy ? 'جاري المسح...' : 'سكنر من الطابعة'}</span>
              </button>

              <input
                ref={extraFilesInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,application/pdf"
                onChange={handleExtraFilesSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => extraFilesInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>رفع ملفات</span>
              </button>
            </div>
          </div>

          {attachments.length > 0 && (
            <div className="space-y-2">
              {attachments.map((att, idx) => {
                const itemUrl = attachmentDataUrls[att.id] ?? att.inlineDataUrl ?? '';
                const attPreviewTitle = `مرفق ${scanStage} ${idx + 1} — ${
                  bookMeta.subject || bookMeta.bookNumber || 'وثيقة'
                }`;
                return (
                  <div
                    key={att.id}
                    className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-white p-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {att.mimeType === 'application/pdf' || !itemUrl ? (
                        <div className="flex h-10 w-8 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-100 text-blue-900">
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </div>
                      ) : (
                        <img
                          src={itemUrl}
                          alt={att.fileName}
                          className="h-10 w-8 shrink-0 rounded border border-slate-200 object-cover bg-slate-50"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-900">
                          مرفق {idx + 1}: {att.fileName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {att.source === 'scanner' ? 'سكنر من الطابعة' : 'ملف مرفوع'} ·{' '}
                          {(att.size / 1024).toFixed(1)} ك.ب
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {itemUrl && (
                        <>
                          <button
                            type="button"
                            onClick={() => onPreviewAttachment(att, itemUrl, attPreviewTitle)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>معاينة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewAttachment(att, itemUrl, attPreviewTitle)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                          >
                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>طباعة</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveExtraAttachment(att.id)}
                        aria-label={`إزالة مرفق ${idx + 1}`}
                        className="inline-flex items-center rounded-lg border border-rose-200 bg-rose-50 p-1 text-rose-700 hover:bg-rose-100 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
