import { useEffect, useId, useState } from 'react';
import { Download, Printer, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { BookAttachmentMeta } from '../types/archive';

export interface PreviewScanItem {
  label: string;
  attachment: BookAttachmentMeta;
  dataUrl: string;
}

interface ScannerPreviewModalProps {
  items: PreviewScanItem[];
  initialIndex?: number;
  title: string;
  onClose: () => void;
  onPrintDocument: (attachment: BookAttachmentMeta, dataUrl: string, title: string) => void;
}

export function ScannerPreviewModal({
  items,
  initialIndex = 0,
  title,
  onClose,
  onPrintDocument,
}: ScannerPreviewModalProps) {
  const headingId = useId();
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    setActiveIndex(initialIndex);
    setZoom(1);
    setRotation(0);
  }, [initialIndex, items]);

  if (items.length === 0) return null;

  const currentItem = items[activeIndex] ?? items[0];
  const { attachment, dataUrl, label } = currentItem;
  const isPdf = attachment.mimeType === 'application/pdf';

  function handleDownload() {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = attachment.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
    >
      <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-5 py-3.5 text-white">
          <div className="min-w-0">
            <h2 id={headingId} className="truncate text-sm font-bold text-white">
              معاينة الوثيقة: {title}
            </h2>
            <p className="text-xs text-slate-400 truncate">
              {label} · {attachment.fileName}
            </p>
          </div>

          {items.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 p-1">
              {items.map((item, idx) => (
                <button
                  key={item.attachment.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setZoom(1);
                    setRotation(0);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                    idx === activeIndex
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {!isPdf && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  aria-label="تصغير الصورة"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[48px] text-center font-mono-num text-xs text-slate-300">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  aria-label="تكبير الصورة"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  aria-label="تدوير الصورة"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setRotation(0);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  إعادة ضبط
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تنزيل</span>
            </button>

            <button
              type="button"
              onClick={() => onPrintDocument(attachment, dataUrl, `${title} (${label})`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>طباعة الوثيقة</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المعاينة"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div className="flex-1 overflow-auto bg-slate-950 p-6 flex items-center justify-center">
          {isPdf ? (
            <iframe
              src={dataUrl}
              title={attachment.fileName}
              className="h-full w-full rounded-lg bg-white"
            />
          ) : (
            <div className="flex items-center justify-center p-4">
              <img
                src={dataUrl}
                alt={`${title} — ${label}`}
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transition: 'transform 160ms ease-out',
                }}
                className="max-h-[74vh] max-w-full rounded bg-white shadow-xl origin-center"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
