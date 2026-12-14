import { useEffect, useMemo, useState } from 'react';
import { BookDetailsDrawer } from './components/BookDetailsDrawer';
import { BookFormModal } from './components/BookFormModal';
import { BooksTable } from './components/BooksTable';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { Header, type NavTab } from './components/Header';
import { KpiCards } from './components/KpiCards';
import { PrintView, type PrintTarget } from './components/PrintView';
import { ScannerPreviewModal, type PreviewScanItem } from './components/ScannerPreviewModal';
import { SearchFilterBar } from './components/SearchFilterBar';
import type {
  BookAttachmentMeta,
  BookFormInput,
  BookRecord,
  HandoverInput,
  SearchFilters,
} from './types/archive';
import {
  applyHandoverMovement,
  buildExcelCsvContent,
  calculateDashboardStats,
  createNewBookRecord,
  DEFAULT_FILTERS,
  filterBooks,
  getLocalTodayIso,
  updateBookRecord,
} from './utils/archiveLogic';
import {
  deleteAttachmentDataUrl,
  loadAttachmentDataUrl,
  loadBooksFromStorage,
  loadEntitiesFromStorage,
  saveBooksToStorage,
  saveEntitiesToStorage,
} from './utils/storage';

export default function App() {
  const [books, setBooks] = useState<BookRecord[]>(() => loadBooksFromStorage());
  const [entities, setEntities] = useState<string[]>(() => loadEntitiesFromStorage());

  const [activeTab, setActiveTab] = useState<NavTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookRecord | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [bookToDelete, setBookToDelete] = useState<BookRecord | null>(null);

  const [previewState, setPreviewState] = useState<{
    items: PreviewScanItem[];
    initialIndex?: number;
    title: string;
  } | null>(null);

  const [printTarget, setPrintTarget] = useState<PrintTarget>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  useEffect(() => {
    saveBooksToStorage(books);
  }, [books]);

  useEffect(() => {
    saveEntitiesToStorage(entities);
  }, [entities]);

  useEffect(() => {
    if (!feedbackBanner) return;
    const timer = setTimeout(() => setFeedbackBanner(null), 4000);
    return () => clearTimeout(timer);
  }, [feedbackBanner]);

  const stats = useMemo(() => calculateDashboardStats(books), [books]);

  const effectiveFilters: SearchFilters = useMemo(() => {
    const next = { ...filters };
    if (activeTab === 'inProgress' && next.status === 'الكل') {
      next.status = 'قيد الإجراء';
    } else if (activeTab === 'completed') {
      next.completedOnly = true;
    } else if (activeTab === 'archived') {
      next.status = 'مؤرشف';
    }
    return next;
  }, [activeTab, filters]);

  const filteredBooks = useMemo(
    () => filterBooks(books, searchQuery, effectiveFilters),
    [books, searchQuery, effectiveFilters]
  );

  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) ?? null,
    [books, selectedBookId]
  );

  function handleSelectTab(tab: NavTab) {
    setActiveTab(tab);
    if (tab === 'all') {
      setFilters((prev) => ({
        ...prev,
        direction: 'الكل',
        status: 'الكل',
        completedOnly: false,
      }));
    } else if (tab === 'inProgress') {
      setFilters((prev) => ({
        ...prev,
        direction: 'الكل',
        status: 'قيد الإجراء',
        completedOnly: false,
      }));
    } else if (tab === 'completed') {
      setFilters((prev) => ({
        ...prev,
        direction: 'الكل',
        status: 'الكل',
        completedOnly: true,
      }));
    } else if (tab === 'archived') {
      setFilters((prev) => ({
        ...prev,
        direction: 'الكل',
        status: 'مؤرشف',
        completedOnly: false,
      }));
    }
  }

  function handleQuickFilter(type: 'all' | 'inProgress' | 'completed') {
    setSearchQuery('');
    if (type === 'all') {
      setActiveTab('all');
      setFilters(DEFAULT_FILTERS);
    } else if (type === 'inProgress') {
      setActiveTab('inProgress');
      setFilters({ ...DEFAULT_FILTERS, status: 'قيد الإجراء' });
      setShowAdvancedFilters(true);
    } else if (type === 'completed') {
      setActiveTab('completed');
      setFilters({ ...DEFAULT_FILTERS, completedOnly: true });
    }
  }

  function handleAddEntity(newEntity: string) {
    const clean = newEntity.trim();
    if (!clean) return;
    setEntities((prev) => {
      if (prev.some((e) => e.toLowerCase() === clean.toLowerCase())) return prev;
      return [clean, ...prev];
    });
  }

  function handleFilterChange<K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function handleResetFilters() {
    setSearchQuery('');
    setFilters(DEFAULT_FILTERS);
    setActiveTab('all');
  }

  function handleSaveBook(input: BookFormInput, editingBookId?: string) {
    if (editingBookId) {
      let updatedStatus = input.status;
      setBooks((prev) =>
        prev.map((item) => {
          if (item.id !== editingBookId) return item;
          const updated = updateBookRecord(item, input);
          updatedStatus = updated.status;
          return updated;
        })
      );
      setFeedbackBanner(
        updatedStatus === 'مؤرشف'
          ? `اكتملت حقول الكتاب (${input.bookNumber || input.subject}) وتمت أرشفته بنجاح.`
          : `تم تحديث الكتاب (${input.bookNumber || input.subject}) — الحالة الحالية: ${updatedStatus}.`
      );
    } else {
      const created = createNewBookRecord(input);
      setBooks((prev) => [created, ...prev]);
      setFeedbackBanner(
        created.status === 'مؤرشف'
          ? `اكتملت جميع الحقول وتمت أرشفة الكتاب (${created.bookNumber || created.subject}) بنجاح.`
          : `تم حفظ الكتاب (${created.bookNumber || created.subject}) بحالة قيد الإجراء لحين استكمال بقية الحقول.`
      );
    }
    setIsFormOpen(false);
    setEditingBook(null);
  }

  function handleHandoverMovement(bookId: string, movement: HandoverInput) {
    setBooks((prev) =>
      prev.map((item) =>
        item.id === bookId ? applyHandoverMovement(item, movement) : item
      )
    );
    setFeedbackBanner('تم تسجيل حركة التسليم ونقل العهدة في المسار الزمني للكتاب.');
  }

  async function handlePreviewBookScanner(book: BookRecord) {
    const items: PreviewScanItem[] = [];
    if (book.attachment) {
      const url = await loadAttachmentDataUrl(book.attachment);
      if (url) {
        items.push({
          label: 'صورة الاستلام',
          attachment: book.attachment,
          dataUrl: url,
        });
      }
    }
    if (book.receiptAttachments?.length) {
      for (let i = 0; i < book.receiptAttachments.length; i += 1) {
        const att = book.receiptAttachments[i];
        const url = await loadAttachmentDataUrl(att);
        if (url) {
          items.push({
            label: `مرفق استلام ${i + 1}`,
            attachment: att,
            dataUrl: url,
          });
        }
      }
    }
    if (book.deliveryAttachment) {
      const deliveryUrl = await loadAttachmentDataUrl(book.deliveryAttachment);
      if (deliveryUrl) {
        items.push({
          label: 'صورة التسليم',
          attachment: book.deliveryAttachment,
          dataUrl: deliveryUrl,
        });
      }
    }
    if (book.deliveryAttachments?.length) {
      for (let i = 0; i < book.deliveryAttachments.length; i += 1) {
        const att = book.deliveryAttachments[i];
        const url = await loadAttachmentDataUrl(att);
        if (url) {
          items.push({
            label: `مرفق تسليم ${i + 1}`,
            attachment: att,
            dataUrl: url,
          });
        }
      }
    }

    if (items.length === 0) {
      setFeedbackBanner('تعذر تحميل ملف المرفق للمعاينة.');
      return;
    }

    setPreviewState({
      items,
      initialIndex: 0,
      title: `${book.bookNumber} — ${book.subject}`,
    });
  }

  async function handleConfirmDelete(book: BookRecord) {
    if (book.attachment) {
      await deleteAttachmentDataUrl(book.attachment.id);
    }
    if (book.receiptAttachments?.length) {
      await Promise.all(book.receiptAttachments.map((att) => deleteAttachmentDataUrl(att.id)));
    }
    if (book.deliveryAttachment) {
      await deleteAttachmentDataUrl(book.deliveryAttachment.id);
    }
    if (book.deliveryAttachments?.length) {
      await Promise.all(book.deliveryAttachments.map((att) => deleteAttachmentDataUrl(att.id)));
    }
    setBooks((prev) => prev.filter((b) => b.id !== book.id));
    if (selectedBookId === book.id) {
      setSelectedBookId(null);
    }
    setBookToDelete(null);
    setFeedbackBanner(`تم حذف الكتاب (${book.bookNumber}) من السجل.`);
  }

  function handleExportExcel() {
    const csvContent = buildExcelCsvContent(filteredBooks);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `سجل_الأرشفة_${getLocalTodayIso()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedbackBanner(`تم تصدير ${filteredBooks.length} كتاباً إلى ملف Excel بنجاح.`);
  }

  function handlePrintReport() {
    const today = getLocalTodayIso();
    setPrintTarget({
      mode: 'report',
      books: filteredBooks,
      subtitle: `تاريخ الطباعة: ${today}${searchQuery ? ` · بحث: "${searchQuery}"` : ''}`,
    });
    setTimeout(() => {
      window.print();
    }, 100);
  }

  function handlePrintScannedDocument(
    attachment: BookAttachmentMeta,
    dataUrl: string,
    title: string
  ) {
    if (attachment.mimeType === 'application/pdf') {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = attachment.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setFeedbackBanner('تم تنزيل ملف PDF للطباعة المباشرة من جهازك.');
      return;
    }

    setPrintTarget({
      mode: 'document',
      title,
      dataUrl,
      fileName: attachment.fileName,
    });
    setTimeout(() => {
      window.print();
    }, 100);
  }

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenNewBook={() => {
          setEditingBook(null);
          setIsFormOpen(true);
        }}
      />

      <main className="no-print mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        {/* Page Heading */}
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              لوحة متابعة الكتب الرسمية والأرشيف
            </h1>
          </div>
        </div>

        {feedbackBanner && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between rounded-lg border border-blue-900/20 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-950"
          >
            <span>{feedbackBanner}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-xs font-semibold text-blue-900 hover:underline"
            >
              إغلاق
            </button>
          </div>
        )}

        <KpiCards stats={stats} onQuickFilter={handleQuickFilter} />

        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filters={effectiveFilters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          showAdvanced={showAdvancedFilters}
          onToggleAdvanced={() => setShowAdvancedFilters((prev) => !prev)}
          entities={entities}
          resultCount={filteredBooks.length}
          totalCount={books.length}
          onExportExcel={handleExportExcel}
          onPrintReport={handlePrintReport}
        />

        <BooksTable
          books={filteredBooks}
          totalBooksCount={books.length}
          onViewDetails={(book) => setSelectedBookId(book.id)}
          onPreviewScanner={handlePreviewBookScanner}
          onEditOrHandover={(book) => {
            setEditingBook(book);
            setIsFormOpen(true);
          }}
          onDelete={(book) => setBookToDelete(book)}
          onOpenNewBook={() => {
            setEditingBook(null);
            setIsFormOpen(true);
          }}
          onResetFilters={handleResetFilters}
        />
      </main>

      <BookFormModal
        isOpen={isFormOpen}
        editingBook={editingBook}
        entities={entities}
        onAddEntity={handleAddEntity}
        onClose={() => {
          setIsFormOpen(false);
          setEditingBook(null);
        }}
        onSave={handleSaveBook}
        onPreviewAttachment={(attachment, dataUrl, title) =>
          setPreviewState({
            items: [{ label: title.split(' — ')[0] || 'صورة السكنر', attachment, dataUrl }],
            initialIndex: 0,
            title,
          })
        }
      />

      <BookDetailsDrawer
        book={selectedBook}
        onClose={() => setSelectedBookId(null)}
        onHandover={handleHandoverMovement}
        onOpenEdit={(book) => {
          setSelectedBookId(null);
          setEditingBook(book);
          setIsFormOpen(true);
        }}
        onPreviewAttachment={(attachment, dataUrl, title) =>
          setPreviewState({
            items: [{ label: title.split(' — ')[0] || 'صورة السكنر', attachment, dataUrl }],
            initialIndex: 0,
            title,
          })
        }
      />

      <ScannerPreviewModal
        items={previewState?.items ?? []}
        initialIndex={previewState?.initialIndex ?? 0}
        title={previewState?.title ?? ''}
        onClose={() => setPreviewState(null)}
        onPrintDocument={handlePrintScannedDocument}
      />

      <DeleteConfirmModal
        book={bookToDelete}
        onCancel={() => setBookToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      <PrintView target={printTarget} />
    </div>
  );
}
