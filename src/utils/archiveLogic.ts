import type {
  AuditEvent,
  BookFormInput,
  BookRecord,
  DashboardStats,
  HandoverInput,
  SearchFilters,
} from '../types/archive';

export const DEFAULT_FILTERS: SearchFilters = {
  dateFrom: '',
  dateTo: '',
  issuer: '',
  recipientEntity: '',
  status: 'الكل',
  direction: 'الكل',
  completedOnly: false,
};

export function createId(prefix = 'id'): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}

export function getLocalTodayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalNowDateTimeInput(now: Date = new Date()): string {
  const datePart = getLocalTodayIso(now);
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${datePart}T${hours}:${minutes}`;
}

export function calculateDashboardStats(
  books: BookRecord[],
  todayIso: string = getLocalTodayIso()
): DashboardStats {
  let inProgress = 0;
  let completed = 0;
  let deliveredToday = 0;
  let overdue = 0;
  let archived = 0;

  for (const book of books) {
    if (book.status === 'قيد الإجراء') {
      inProgress += 1;
    } else if (book.status === 'متأخر') {
      inProgress += 1;
      overdue += 1;
    } else if (book.status === 'مؤرشف') {
      archived += 1;
      completed += 1;
    } else if (book.status === 'تم التسليم') {
      completed += 1;
    }

    const deliveryDatePart = book.deliveryDateTime ? book.deliveryDateTime.slice(0, 10) : '';
    const hasTodayHandover = book.history.some(
      (evt) => evt.deliveredAt && evt.deliveredAt.slice(0, 10) === todayIso && evt.statusAfter === 'تم التسليم'
    );

    if ((book.status === 'تم التسليم' && deliveryDatePart === todayIso) || hasTodayHandover) {
      deliveredToday += 1;
    }
  }

  return {
    total: books.length,
    inProgress,
    completed,
    deliveredToday,
    overdue,
    archived,
  };
}

export function normalizeArabicSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '');
}

export function filterBooks(
  books: BookRecord[],
  searchQuery: string,
  filters: SearchFilters
): BookRecord[] {
  const normalizedQuery = normalizeArabicSearchText(searchQuery);

  return books.filter((book) => {
    if (filters.completedOnly && book.status !== 'مؤرشف' && book.status !== 'تم التسليم') {
      return false;
    }

    if (filters.direction !== 'الكل' && book.direction !== filters.direction) {
      return false;
    }

    if (filters.status !== 'الكل' && book.status !== filters.status) {
      return false;
    }

    if (filters.issuer && book.issuer !== filters.issuer) {
      return false;
    }

    if (filters.recipientEntity && book.recipientEntity !== filters.recipientEntity) {
      return false;
    }

    if (filters.dateFrom && book.bookDate < filters.dateFrom) {
      return false;
    }

    if (filters.dateTo && book.bookDate > filters.dateTo) {
      return false;
    }

    if (normalizedQuery) {
      const historyText = book.history
        .map((h) => `${h.fromEmployee} ${h.toEmployee} ${h.notes}`)
        .join(' ');
      const haystack = normalizeArabicSearchText(
        [
          book.bookNumber,
          book.subject,
          book.issuer,
          book.recipientEntity,
          book.receiverName,
          book.delivererName,
          book.status,
          book.direction,
          book.margin ?? '',
          book.notes,
          historyText,
        ].join(' ')
      );
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}

export interface BookCompleteness {
  isComplete: boolean;
  filledCount: number;
  totalCount: number;
  missingLabels: string[];
}

const COMPLETENESS_CHECKS: {
  key: keyof Pick<
    BookFormInput,
    | 'bookNumber'
    | 'subject'
    | 'issuer'
    | 'recipientEntity'
    | 'bookDate'
    | 'receivedDate'
    | 'deliveryDateTime'
    | 'receiverName'
    | 'delivererName'
  >;
  label: string;
}[] = [
  { key: 'bookNumber', label: 'رقم الكتاب' },
  { key: 'subject', label: 'موضوع الكتاب' },
  { key: 'issuer', label: 'الجهة الصادر منها' },
  { key: 'recipientEntity', label: 'الجهة المرسل إليها' },
  { key: 'bookDate', label: 'تاريخ الكتاب' },
  { key: 'receivedDate', label: 'تاريخ استلام الكتاب' },
  { key: 'deliveryDateTime', label: 'تاريخ ووقت التسليم' },
  { key: 'receiverName', label: 'اسم المستلم' },
  { key: 'delivererName', label: 'اسم المُسلِّم' },
];

export function getBookCompleteness(input: BookFormInput): BookCompleteness {
  const missingLabels: string[] = [];
  for (const field of COMPLETENESS_CHECKS) {
    if (!String(input[field.key] ?? '').trim()) {
      missingLabels.push(field.label);
    }
  }
  const totalCount = COMPLETENESS_CHECKS.length;
  const filledCount = totalCount - missingLabels.length;
  return {
    isComplete: missingLabels.length === 0,
    filledCount,
    totalCount,
    missingLabels,
  };
}

export function resolveBookStatus(
  input: BookFormInput
): BookFormInput['status'] {
  const { isComplete } = getBookCompleteness(input);
  if (!isComplete) {
    return input.status === 'متأخر' ? 'متأخر' : 'قيد الإجراء';
  }
  return input.status === 'تم التسليم' || input.status === 'متأخر'
    ? input.status
    : 'مؤرشف';
}

export function validateBookInput(input: BookFormInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.bookNumber.trim() && !input.subject.trim()) {
    errors.bookNumber = 'يرجى إدخال رقم الكتاب أو موضوعه على الأقل لحفظ السجل.';
    errors.subject = 'يرجى إدخال رقم الكتاب أو موضوعه على الأقل لحفظ السجل.';
  }

  return errors;
}

export function createNewBookRecord(
  input: BookFormInput,
  nowIso: string = new Date().toISOString()
): BookRecord {
  const resolvedStatus = resolveBookStatus(input);
  const { isComplete } = getBookCompleteness(input);
  const initialEvent: AuditEvent = {
    id: createId('evt'),
    actionType: 'تسجيل أولي',
    fromEmployee: input.delivererName.trim() || 'غير محدد',
    receivedAt: input.receivedDate || nowIso.slice(0, 10),
    toEmployee: input.receiverName.trim() || 'قيد المتابعة',
    deliveredAt: input.deliveryDateTime || input.receivedDate || '',
    statusAfter: resolvedStatus,
    notes:
      input.notes.trim() ||
      (isComplete
        ? 'تم استكمال جميع الحقول وأرشفة الكتاب تلقائياً.'
        : 'تم قيد الكتاب بحالة قيد الإجراء لحين استكمال بقية الحقول.'),
    recordedAt: nowIso,
  };

  return {
    id: createId('book'),
    bookNumber: input.bookNumber.trim(),
    subject: input.subject.trim(),
    direction: input.direction,
    issuer: input.issuer.trim(),
    recipientEntity: input.recipientEntity.trim(),
    bookDate: input.bookDate,
    receivedDate: input.receivedDate,
    deliveryDateTime: input.deliveryDateTime,
    receiverName: input.receiverName.trim(),
    delivererName: input.delivererName.trim(),
    status: resolvedStatus,
    margin: (input.margin ?? '').trim(),
    notes: input.notes.trim(),
    attachment: input.attachment,
    receiptAttachments: input.receiptAttachments ?? [],
    deliveryAttachment: input.deliveryAttachment ?? null,
    deliveryAttachments: input.deliveryAttachments ?? [],
    history: [initialEvent],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function updateBookRecord(
  existing: BookRecord,
  input: BookFormInput,
  nowIso: string = new Date().toISOString()
): BookRecord {
  const resolvedStatus = resolveBookStatus(input);
  const receiptAttIds = (input.receiptAttachments ?? []).map((a) => a.id).join(',');
  const existingReceiptAttIds = (existing.receiptAttachments ?? []).map((a) => a.id).join(',');
  const deliveryAttIds = (input.deliveryAttachments ?? []).map((a) => a.id).join(',');
  const existingDeliveryAttIds = (existing.deliveryAttachments ?? []).map((a) => a.id).join(',');

  const handoverChanged =
    existing.receiverName !== input.receiverName.trim() ||
    existing.delivererName !== input.delivererName.trim() ||
    existing.deliveryDateTime !== input.deliveryDateTime ||
    (existing.margin ?? '') !== (input.margin ?? '').trim() ||
    (existing.deliveryAttachment?.id ?? null) !== (input.deliveryAttachment?.id ?? null) ||
    receiptAttIds !== existingReceiptAttIds ||
    deliveryAttIds !== existingDeliveryAttIds ||
    existing.status !== resolvedStatus;

  const nextHistory = [...existing.history];

  if (handoverChanged) {
    nextHistory.push({
      id: createId('evt'),
      actionType:
        existing.receiverName !== input.receiverName.trim()
          ? 'تسليم ونقل عهدة'
          : 'تحديث بيانات',
      fromEmployee: input.delivererName.trim() || 'غير محدد',
      receivedAt: input.receivedDate || nowIso.slice(0, 10),
      toEmployee: input.receiverName.trim() || 'قيد المتابعة',
      deliveredAt: input.deliveryDateTime || nowIso.slice(0, 16),
      statusAfter: resolvedStatus,
      notes:
        input.notes.trim() ||
        (resolvedStatus === 'مؤرشف'
          ? 'اكتملت جميع الحقول وتمت أرشفة الكتاب.'
          : 'تم تحديث بيانات الكتاب وحالته.'),
      recordedAt: nowIso,
    });
  }

  return {
    ...existing,
    bookNumber: input.bookNumber.trim(),
    subject: input.subject.trim(),
    direction: input.direction,
    issuer: input.issuer.trim(),
    recipientEntity: input.recipientEntity.trim(),
    bookDate: input.bookDate,
    receivedDate: input.receivedDate,
    deliveryDateTime: input.deliveryDateTime,
    receiverName: input.receiverName.trim(),
    delivererName: input.delivererName.trim(),
    status: resolvedStatus,
    margin: (input.margin ?? '').trim(),
    notes: input.notes.trim(),
    attachment: input.attachment,
    receiptAttachments: input.receiptAttachments ?? [],
    deliveryAttachment: input.deliveryAttachment ?? null,
    deliveryAttachments: input.deliveryAttachments ?? [],
    history: nextHistory,
    updatedAt: nowIso,
  };
}

export function applyHandoverMovement(
  book: BookRecord,
  movement: HandoverInput,
  nowIso: string = new Date().toISOString()
): BookRecord {
  const newEvent: AuditEvent = {
    id: createId('evt'),
    actionType: 'تسليم ونقل عهدة',
    fromEmployee: movement.fromEmployee.trim(),
    receivedAt: movement.receivedAt || book.receivedDate,
    toEmployee: movement.toEmployee.trim(),
    deliveredAt: movement.deliveredAt,
    statusAfter: movement.statusAfter,
    notes: movement.notes.trim() || 'تم تسليم الكتاب ونقل عهدته.',
    attachment: movement.deliveryAttachment ?? undefined,
    attachments:
      movement.deliveryAttachments && movement.deliveryAttachments.length > 0
        ? movement.deliveryAttachments
        : undefined,
    recordedAt: nowIso,
  };

  return {
    ...book,
    delivererName: movement.fromEmployee.trim(),
    receiverName: movement.toEmployee.trim(),
    deliveryDateTime: movement.deliveredAt,
    status: movement.statusAfter,
    notes: movement.notes.trim() || book.notes,
    deliveryAttachment:
      movement.deliveryAttachment !== undefined
        ? movement.deliveryAttachment
        : book.deliveryAttachment ?? null,
    deliveryAttachments:
      movement.deliveryAttachments !== undefined
        ? movement.deliveryAttachments
        : book.deliveryAttachments ?? [],
    history: [...book.history, newEvent],
    updatedAt: nowIso,
  };
}

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '—';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[0]}/${parts[1]}/${parts[2]}`;
}

export function formatDateTimeDisplay(isoDateTime: string): string {
  if (!isoDateTime) return 'لم يُسلَّم بعد';
  if (isoDateTime.length <= 10) {
    return formatDateDisplay(isoDateTime);
  }
  const [datePart, timePartRaw] = isoDateTime.split('T');
  const timePart = (timePartRaw || '').slice(0, 5);
  return `${formatDateDisplay(datePart)} · ${timePart}`;
}

function escapeCsvCell(value: string): string {
  const clean = value.replace(/\r?\n/g, ' ');
  if (clean.includes(',') || clean.includes('"') || clean.includes('\n')) {
    return `"${clean.replace(/"/g, '""')}"`;
  }
  return clean;
}

export function buildExcelCsvContent(books: BookRecord[]): string {
  const headers = [
    'رقم الكتاب',
    'موضوع الكتاب',
    'الجهة الصادرة',
    'الجهة المرسل إليها',
    'تاريخ الكتاب',
    'تاريخ الاستلام',
    'تاريخ ووقت التسليم',
    'اسم المستلم',
    'اسم المُسلِّم',
    'الحالة',
    'الهامش',
    'عدد الحركات',
    'ملاحظات',
  ];

  const rows = books.map((b) => [
    b.bookNumber,
    b.subject,
    b.issuer,
    b.recipientEntity,
    b.bookDate,
    b.receivedDate,
    b.deliveryDateTime ? b.deliveryDateTime.replace('T', ' ') : '—',
    b.receiverName,
    b.delivererName,
    b.status,
    b.margin || '',
    String(b.history.length),
    b.notes || '',
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  return '\uFEFF' + lines.join('\r\n');
}
