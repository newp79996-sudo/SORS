import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHandoverMovement,
  buildExcelCsvContent,
  calculateDashboardStats,
  createNewBookRecord,
  DEFAULT_FILTERS,
  filterBooks,
  getBookCompleteness,
  resolveBookStatus,
  updateBookRecord,
  validateBookInput,
} from './archiveLogic';
import type { BookFormInput } from '../types/archive';

const sampleInput: BookFormInput = {
  bookNumber: '2026/1045',
  subject: 'الموافقة على توريد أجهزة المسح الضوئي للأرشيف',
  direction: 'وارد',
  issuer: 'وزارة المالية',
  recipientEntity: 'قسم تكنولوجيا المعلومات',
  bookDate: '2026-12-10',
  receivedDate: '2026-12-11',
  deliveryDateTime: '2026-12-13T09:30',
  receiverName: 'أحمد العلي',
  delivererName: 'سارة محمود',
  status: 'تم التسليم',
  margin: 'يُنفّذ حسب الأصول',
  notes: 'نسخة أصلية موقعة',
  attachment: null,
  receiptAttachments: [],
  deliveryAttachment: null,
  deliveryAttachments: [],
};

test('createNewBookRecord initializes history timeline with initial event', () => {
  const book = createNewBookRecord(sampleInput, '2026-12-13T09:35:00.000Z');
  assert.equal(book.bookNumber, '2026/1045');
  assert.equal(book.history.length, 1);
  assert.equal(book.history[0].actionType, 'تسجيل أولي');
  assert.equal(book.history[0].fromEmployee, 'سارة محمود');
  assert.equal(book.history[0].toEmployee, 'أحمد العلي');
});

test('incomplete book saves without error and automatically gets status قيد الإجراء', () => {
  const partialInput: BookFormInput = {
    bookNumber: '2026/3010',
    subject: 'كتاب مبدئي قيد المتابعة',
    direction: 'وارد',
    issuer: '',
    recipientEntity: '',
    bookDate: '',
    receivedDate: '',
    deliveryDateTime: '',
    receiverName: '',
    delivererName: '',
    status: 'مؤرشف',
    margin: '',
    notes: '',
    attachment: null,
    receiptAttachments: [],
    deliveryAttachment: null,
    deliveryAttachments: [],
  };

  assert.deepEqual(validateBookInput(partialInput), {});
  const completeness = getBookCompleteness(partialInput);
  assert.equal(completeness.isComplete, false);
  assert.equal(completeness.filledCount, 2);
  assert.equal(completeness.totalCount, 9);
  assert.equal(resolveBookStatus(partialInput), 'قيد الإجراء');

  const saved = createNewBookRecord(partialInput, '2026-12-13T10:00:00.000Z');
  assert.equal(saved.status, 'قيد الإجراء');
});

test('completing all fields automatically archives the book as مؤرشف', () => {
  const partialInput: BookFormInput = {
    bookNumber: '2026/3011',
    subject: 'تعميم إداري',
    direction: 'صادر',
    issuer: '',
    recipientEntity: '',
    bookDate: '',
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

  const initialBook = createNewBookRecord(partialInput, '2026-12-13T10:00:00.000Z');
  assert.equal(initialBook.status, 'قيد الإجراء');

  const completedInput: BookFormInput = {
    ...partialInput,
    issuer: 'وزارة المالية',
    recipientEntity: 'قسم التدقيق',
    bookDate: '2026-12-13',
    receivedDate: '2026-12-13',
    deliveryDateTime: '2026-12-13T12:00',
    receiverName: 'سعد الدوسري',
    delivererName: 'نورة القحطاني',
    status: 'قيد الإجراء',
  };

  const updated = updateBookRecord(initialBook, completedInput, '2026-12-13T12:05:00.000Z');
  assert.equal(getBookCompleteness(completedInput).isComplete, true);
  assert.equal(updated.status, 'مؤرشف');
  assert.equal(updated.history.length, 2);
});

test('applyHandoverMovement appends chronological event without losing prior trail', () => {
  const book = createNewBookRecord(sampleInput, '2026-12-13T09:35:00.000Z');
  const updated = applyHandoverMovement(
    book,
    {
      fromEmployee: 'أحمد العلي',
      receivedAt: '2026-12-13T09:30',
      toEmployee: 'خالد المنصور',
      deliveredAt: '2026-12-13T14:15',
      statusAfter: 'قيد الإجراء',
      notes: 'محال للتدقيق الفني',
    },
    '2026-12-13T14:16:00.000Z'
  );

  assert.equal(updated.history.length, 2);
  assert.equal(updated.receiverName, 'خالد المنصور');
  assert.equal(updated.delivererName, 'أحمد العلي');
  assert.equal(updated.status, 'قيد الإجراء');
});

test('calculateDashboardStats computes total, inProgress (including overdue), and deliveredToday', () => {
  const b1 = createNewBookRecord(sampleInput); // تم التسليم on 2026-12-13
  const b2 = createNewBookRecord({
    ...sampleInput,
    bookNumber: '2026/1046',
    status: 'قيد الإجراء',
    deliveryDateTime: '',
  });
  const b3 = createNewBookRecord({
    ...sampleInput,
    bookNumber: '2026/1047',
    status: 'متأخر',
    deliveryDateTime: '',
  });
  const b4 = createNewBookRecord({
    ...sampleInput,
    bookNumber: '2026/1048',
    status: 'مؤرشف',
    deliveryDateTime: '2026-12-10T10:00',
  });

  const stats = calculateDashboardStats([b1, b2, b3, b4], '2026-12-13');
  assert.equal(stats.total, 4);
  assert.equal(stats.inProgress, 2);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.completed, 2);
  assert.equal(stats.deliveredToday, 1);
  assert.equal(stats.archived, 1);
});

test('filterBooks searches across all fields with Arabic normalization and date/entity filters', () => {
  const b1 = createNewBookRecord(sampleInput);
  const b2 = createNewBookRecord({
    ...sampleInput,
    bookNumber: '2026/2088',
    subject: 'تعميم إداري بشأن الدوام الرسمي',
    direction: 'صادر',
    issuer: 'الامانة العامة',
    recipientEntity: 'جميع المديريات',
    bookDate: '2026-12-01',
    receiverName: 'محمد كريم',
    status: 'قيد الإجراء',
    deliveryDateTime: '',
  });

  assert.equal(filterBooks([b1, b2], 'احمد', DEFAULT_FILTERS).length, 1);
  assert.equal(filterBooks([b1, b2], '2026/2088', DEFAULT_FILTERS).length, 1);
  assert.equal(filterBooks([b1, b2], 'الامانة', DEFAULT_FILTERS).length, 1);

  assert.equal(
    filterBooks([b1, b2], '', {
      ...DEFAULT_FILTERS,
      dateFrom: '2026-12-05',
      dateTo: '2026-12-12',
    }).length,
    1
  );

  assert.equal(
    filterBooks([b1, b2], '', { ...DEFAULT_FILTERS, status: 'قيد الإجراء' }).length,
    1
  );
});

test('validateBookInput requires at least bookNumber or subject when both are blank', () => {
  const errors = validateBookInput({
    ...sampleInput,
    bookNumber: '  ',
    subject: '',
  });
  assert.ok(errors.bookNumber);
  assert.ok(errors.subject);
});

test('buildExcelCsvContent includes UTF-8 BOM and properly escaped Arabic headers', () => {
  const b1 = createNewBookRecord({
    ...sampleInput,
    subject: 'كتاب "عاجل"، بخصوص التوريد',
  });
  const csv = buildExcelCsvContent([b1]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('رقم الكتاب,موضوع الكتاب,الجهة الصادرة'));
  assert.ok(csv.includes('الهامش'));
  assert.ok(csv.includes('"كتاب ""عاجل""، بخصوص التوريد"'));
});

test('margin (الهامش) is persisted, searchable with Arabic normalization, and exported', () => {
  const created = createNewBookRecord({
    ...sampleInput,
    bookNumber: '2026/5555',
    margin: 'إحالة عاجلة لأمين الصندوق',
  });
  assert.equal(created.margin, 'إحالة عاجلة لأمين الصندوق');

  assert.equal(filterBooks([created], 'احاله عاجله', DEFAULT_FILTERS).length, 1);

  const csv = buildExcelCsvContent([created]);
  assert.ok(csv.includes('إحالة عاجلة لأمين الصندوق'));
});

test('supports separate receipt scan and delivery scan on creation and handover', () => {
  const receiptScan = {
    id: 'att_r1',
    fileName: 'receipt.svg',
    mimeType: 'image/svg+xml',
    size: 1200,
    source: 'scanner' as const,
  };
  const deliveryScan = {
    id: 'att_d1',
    fileName: 'delivery.svg',
    mimeType: 'image/svg+xml',
    size: 1300,
    source: 'scanner' as const,
  };

  const created = createNewBookRecord({
    ...sampleInput,
    attachment: receiptScan,
  });
  assert.equal(created.attachment?.id, 'att_r1');
  assert.equal(created.deliveryAttachment, null);

  const handedOver = applyHandoverMovement(created, {
    fromEmployee: 'أحمد العلي',
    receivedAt: '2026-12-13T10:00',
    toEmployee: 'منى سعيد',
    deliveredAt: '2026-12-13T15:00',
    statusAfter: 'تم التسليم',
    notes: 'تم التسليم مع سكنر التوقيع',
    deliveryAttachment: deliveryScan,
  });

  assert.equal(handedOver.attachment?.id, 'att_r1');
  assert.equal(handedOver.deliveryAttachment?.id, 'att_d1');
  assert.equal(handedOver.history[1].attachment?.id, 'att_d1');
});

test('supports multiple receiptAttachments and deliveryAttachments on creation, edit, and handover', () => {
  const rAtt1 = {
    id: 'att_ra1',
    fileName: 'receipt_att_1.svg',
    mimeType: 'image/svg+xml',
    size: 800,
    source: 'scanner' as const,
  };
  const rAtt2 = {
    id: 'att_ra2',
    fileName: 'receipt_att_2.pdf',
    mimeType: 'application/pdf',
    size: 1600,
    source: 'upload' as const,
  };
  const dAtt1 = {
    id: 'att_da1',
    fileName: 'delivery_att_1.svg',
    mimeType: 'image/svg+xml',
    size: 950,
    source: 'scanner' as const,
  };

  const created = createNewBookRecord({
    ...sampleInput,
    receiptAttachments: [rAtt1, rAtt2],
  });
  assert.equal(created.receiptAttachments?.length, 2);
  assert.equal(created.deliveryAttachments?.length, 0);

  const handedOver = applyHandoverMovement(created, {
    fromEmployee: 'أحمد العلي',
    receivedAt: '2026-12-13T10:00',
    toEmployee: 'سلمان فهد',
    deliveredAt: '2026-12-13T16:00',
    statusAfter: 'تم التسليم',
    notes: 'تم تسليم الكتاب ومرفقاته',
    deliveryAttachments: [dAtt1],
  });

  assert.equal(handedOver.receiptAttachments?.length, 2);
  assert.equal(handedOver.deliveryAttachments?.length, 1);
  assert.equal(handedOver.deliveryAttachments?.[0].id, 'att_da1');
  assert.equal(handedOver.history[1].attachments?.length, 1);
});
