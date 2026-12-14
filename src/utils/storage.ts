import type { BookAttachmentMeta, BookRecord } from '../types/archive';
import { getLocalTodayIso } from './archiveLogic';

const BOOKS_STORAGE_KEY = 'archive_books_v1';
const ENTITIES_STORAGE_KEY = 'archive_entities_v1';
const IDB_NAME = 'archive_attachments_db';
const IDB_STORE = 'attachments';

export const DEFAULT_ENTITIES: string[] = [
  'الأمانة العامة لمجلس الوزراء',
  'وزارة المالية - الدائرة القانونية',
  'وزارة التخطيط والمتابعة',
  'دائرة الموارد البشرية',
  'الشؤون الإدارية والمالية',
  'مكتب المدير العام',
  'قسم التدقيق والرقابة الداخلية',
  'قسم تكنولوجيا المعلومات والأرشفة',
  'إدارة المشتريات والعقود',
];

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a realistic, high-contrast scanned official Arabic letter image (SVG data URL)
 * for seed documents and flatbed scanner simulation.
 */
export function createOfficialScanSvgDataUrl(params: {
  bookNumber: string;
  date: string;
  issuer: string;
  recipientEntity: string;
  subject: string;
  direction?: 'وارد' | 'صادر';
  scanStage?: 'استلام' | 'تسليم';
  attachmentNumber?: number;
}): string {
  const baseLabel =
    params.scanStage === 'تسليم' ? 'صورة التسليم' : 'صورة الاستلام';
  const stageBadge = params.attachmentNumber
    ? `مرفق ${params.attachmentNumber} · ${baseLabel} (سكنر من الطابعة)`
    : `${baseLabel} (سكنر من الطابعة)`;
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="840" height="1188" viewBox="0 0 840 1188" direction="rtl">
  <defs>
    <linearGradient id="paperShade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fcfcfd"/>
      <stop offset="100%" stop-color="#f3f5f8"/>
    </linearGradient>
  </defs>
  <rect width="840" height="1188" fill="url(#paperShade)"/>
  <rect x="34" y="34" width="772" height="1120" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="44" y="44" width="752" height="1100" fill="none" stroke="#1e3a8a" stroke-width="1" stroke-opacity="0.25"/>

  <!-- Official Header -->
  <text x="760" y="102" text-anchor="start" font-family="sans-serif" font-size="22" font-weight="700" fill="#0f172a">${escapeXml(params.issuer)}</text>
  <text x="760" y="134" text-anchor="start" font-family="sans-serif" font-size="15" fill="#475569">مكتب المتابعة والأرشفة المركزي · ${stageBadge}</text>

  <text x="80" y="100" direction="ltr" text-anchor="start" font-family="monospace" font-size="16" font-weight="700" fill="#1e3a8a">REF: ${escapeXml(params.bookNumber)}</text>
  <text x="80" y="130" direction="ltr" text-anchor="start" font-family="monospace" font-size="14" fill="#475569">DATE: ${escapeXml(params.date)}</text>

  <line x1="76" y1="185" x2="764" y2="185" stroke="#1e3a8a" stroke-width="2.5"/>
  <line x1="76" y1="191" x2="764" y2="191" stroke="#94a3b8" stroke-width="1"/>

  <!-- Recipient & Subject -->
  <text x="760" y="255" text-anchor="start" font-family="sans-serif" font-size="19" font-weight="700" fill="#0f172a">إلى / ${escapeXml(params.recipientEntity)} المحترمين</text>
  <text x="760" y="295" text-anchor="start" font-family="sans-serif" font-size="17" fill="#334155">تحية طيبة وبعد،،،</text>

  <rect x="76" y="330" width="688" height="66" rx="4" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1"/>
  <text x="744" y="370" text-anchor="start" font-family="sans-serif" font-size="18" font-weight="700" fill="#1e3a8a">الموضوع: ${escapeXml(params.subject)}</text>

  <!-- Body lines representing official correspondence text -->
  <text x="760" y="455" text-anchor="start" font-family="sans-serif" font-size="16" fill="#1e293b">نود إعلامكم بالإشارة إلى كتابنا المرقم أعلاه والمؤرخ في ${escapeXml(params.date)}،</text>
  <text x="760" y="495" text-anchor="start" font-family="sans-serif" font-size="16" fill="#1e293b">بضرورة استكمال إجراءات المراجعة والتدقيق الإداري وفق الأنظمة المعتمدة،</text>
  <text x="760" y="535" text-anchor="start" font-family="sans-serif" font-size="16" fill="#1e293b">وموافاتنا بالرد الرسمي مرفقاً بكافة الأوليات والمستندات المؤيدة خلال المدة المحددة.</text>
  <text x="760" y="595" text-anchor="start" font-family="sans-serif" font-size="16" fill="#1e293b">تم قيد هذه الوثيقة إلكترونياً وإحالتها لمتابعة التسليم والاستلام حسب الأصول.</text>

  <!-- Document lines -->
  <rect x="220" y="655" width="540" height="8" rx="2" fill="#e2e8f0"/>
  <rect x="300" y="680" width="460" height="8" rx="2" fill="#e2e8f0"/>
  <rect x="180" y="705" width="580" height="8" rx="2" fill="#e2e8f0"/>
  <rect x="360" y="730" width="400" height="8" rx="2" fill="#e2e8f0"/>

  <!-- Official Stamp -->
  <g transform="translate(175, 895) rotate(-8)">
    <circle cx="0" cy="0" r="68" fill="none" stroke="#1e3a8a" stroke-width="3" stroke-opacity="0.72"/>
    <circle cx="0" cy="0" r="56" fill="none" stroke="#1e3a8a" stroke-width="1.2" stroke-opacity="0.6"/>
    <text x="0" y="-12" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#1e3a8a" fill-opacity="0.82">ختم الأرشيف الرسمي</text>
    <text x="0" y="10" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="#1e3a8a" fill-opacity="0.82">${escapeXml(params.bookNumber)}</text>
    <text x="0" y="30" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#1e3a8a" fill-opacity="0.78">مُدقق ومُوثق</text>
  </g>

  <!-- Signature block -->
  <text x="690" y="885" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="#0f172a">المدير المفوض / رئيس الدائرة</text>
  <path d="M 620 935 Q 660 905 685 932 T 745 918" fill="none" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
  <text x="690" y="968" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#475569">التوقيع والختم الرسمي</text>

  <!-- Footer -->
  <line x1="76" y1="1065" x2="764" y2="1065" stroke="#cbd5e1" stroke-width="1"/>
  <text x="420" y="1095" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#64748b">نسخة رقمية مؤرشفة عبر الماسح الضوئي · شركة نيوبورت ال بي للصناعات المحدودة</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createSeedBooks(): BookRecord[] {
  const today = getLocalTodayIso();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalTodayIso(yesterdayDate);

  const threeDaysAgoDate = new Date();
  threeDaysAgoDate.setDate(threeDaysAgoDate.getDate() - 3);
  const threeDaysAgo = getLocalTodayIso(threeDaysAgoDate);

  const sevenDaysAgoDate = new Date();
  sevenDaysAgoDate.setDate(sevenDaysAgoDate.getDate() - 7);
  const sevenDaysAgo = getLocalTodayIso(sevenDaysAgoDate);

  return [
    {
      id: 'book_seed_1',
      bookNumber: '2026/1042',
      subject: 'اعتماد خطة التحول الرقمي وأرشفة السجلات الإدارية للعام الحالي',
      direction: 'وارد',
      issuer: 'الأمانة العامة لمجلس الوزراء',
      recipientEntity: 'قسم تكنولوجيا المعلومات والأرشفة',
      bookDate: yesterday,
      receivedDate: today,
      deliveryDateTime: `${today}T09:45`,
      receiverName: 'م. طارق المنصور',
      delivererName: 'نورة القحطاني',
      status: 'تم التسليم',
      margin: 'يُنفّذ حسب الأصول',
      notes: 'تم استلام النسخة الأصلية وتوثيقها إلكترونياً.',
      attachment: {
        id: 'att_seed_1',
        fileName: 'كتاب_2026_1042.svg',
        mimeType: 'image/svg+xml',
        size: 3200,
        source: 'scanner',
        inlineDataUrl: createOfficialScanSvgDataUrl({
          bookNumber: '2026/1042',
          date: yesterday,
          issuer: 'الأمانة العامة لمجلس الوزراء',
          recipientEntity: 'قسم تكنولوجيا المعلومات والأرشفة',
          subject: 'اعتماد خطة التحول الرقمي وأرشفة السجلات الإدارية',
          scanStage: 'استلام',
        }),
      },
      deliveryAttachment: {
        id: 'att_seed_1_delivery',
        fileName: 'تسليم_كتاب_2026_1042.svg',
        mimeType: 'image/svg+xml',
        size: 3250,
        source: 'scanner',
        inlineDataUrl: createOfficialScanSvgDataUrl({
          bookNumber: '2026/1042',
          date: today,
          issuer: 'الأمانة العامة لمجلس الوزراء',
          recipientEntity: 'قسم تكنولوجيا المعلومات والأرشفة',
          subject: 'إقرار استلام وتسليم خطة التحول الرقمي',
          scanStage: 'تسليم',
        }),
      },
      receiptAttachments: [
        {
          id: 'att_seed_1_att_1',
          fileName: 'مرفق_استلام_1_2026_1042.svg',
          mimeType: 'image/svg+xml',
          size: 3180,
          source: 'scanner',
          inlineDataUrl: createOfficialScanSvgDataUrl({
            bookNumber: '2026/1042',
            date: yesterday,
            issuer: 'الأمانة العامة لمجلس الوزراء',
            recipientEntity: 'قسم تكنولوجيا المعلومات والأرشفة',
            subject: 'جدول المواصفات الفنية المرفق بالكتاب',
            scanStage: 'استلام',
            attachmentNumber: 1,
          }),
        },
      ],
      deliveryAttachments: [],
      history: [
        {
          id: 'evt_seed_1_1',
          actionType: 'تسجيل أولي',
          fromEmployee: 'بريد الوارد المركزي',
          receivedAt: today,
          toEmployee: 'نورة القحطاني',
          deliveredAt: `${today}T08:30`,
          statusAfter: 'قيد الإجراء',
          notes: 'تم قيد الكتاب فور وروده ومسحه ضوئياً.',
          recordedAt: `${today}T08:30:00.000Z`,
        },
        {
          id: 'evt_seed_1_2',
          actionType: 'تسليم ونقل عهدة',
          fromEmployee: 'نورة القحطاني',
          receivedAt: `${today}T08:30`,
          toEmployee: 'م. طارق المنصور',
          deliveredAt: `${today}T09:45`,
          statusAfter: 'تم التسليم',
          notes: 'سُلِّم إلى مدير قسم تكنولوجيا المعلومات للمباشرة بالتنفيذ.',
          recordedAt: `${today}T09:45:00.000Z`,
        },
      ],
      createdAt: `${today}T08:30:00.000Z`,
      updatedAt: `${today}T09:45:00.000Z`,
    },
    {
      id: 'book_seed_2',
      bookNumber: '2026/889',
      subject: 'طلب مراجعة المخصصات المالية لعقود الصيانة السنوية',
      direction: 'صادر',
      issuer: 'الشؤون الإدارية والمالية',
      recipientEntity: 'وزارة المالية - الدائرة القانونية',
      bookDate: threeDaysAgo,
      receivedDate: threeDaysAgo,
      deliveryDateTime: '',
      receiverName: 'سالم الدوسري',
      delivererName: 'ليلى الشمري',
      status: 'قيد الإجراء',
      margin: 'للمراجعة والتدقيق القانوني',
      notes: 'بانتظار توقيع المستشار القانوني وإعادة الإرسال.',
      attachment: {
        id: 'att_seed_2',
        fileName: 'كتاب_2026_889.svg',
        mimeType: 'image/svg+xml',
        size: 3150,
        source: 'scanner',
        inlineDataUrl: createOfficialScanSvgDataUrl({
          bookNumber: '2026/889',
          date: threeDaysAgo,
          issuer: 'الشؤون الإدارية والمالية',
          recipientEntity: 'وزارة المالية - الدائرة القانونية',
          subject: 'طلب مراجعة المخصصات المالية لعقود الصيانة السنوية',
          direction: 'صادر',
        }),
      },
      history: [
        {
          id: 'evt_seed_2_1',
          actionType: 'تسجيل أولي',
          fromEmployee: 'ليلى الشمري',
          receivedAt: threeDaysAgo,
          toEmployee: 'سالم الدوسري',
          deliveredAt: `${threeDaysAgo}T11:20`,
          statusAfter: 'قيد الإجراء',
          notes: 'أُحيل للدائرة القانونية للمراجعة المالية.',
          recordedAt: `${threeDaysAgo}T11:20:00.000Z`,
        },
      ],
      createdAt: `${threeDaysAgo}T11:20:00.000Z`,
      updatedAt: `${threeDaysAgo}T11:20:00.000Z`,
    },
    {
      id: 'book_seed_3',
      bookNumber: '2026/714',
      subject: 'إشعار عاجل باستكمال ملفات التقييم الوظيفي للربع الرابع',
      direction: 'وارد',
      issuer: 'دائرة الموارد البشرية',
      recipientEntity: 'مكتب المدير العام',
      bookDate: sevenDaysAgo,
      receivedDate: sevenDaysAgo,
      deliveryDateTime: `${yesterday}T14:10`,
      receiverName: 'خالد العتيبي',
      delivererName: 'فاطمة الزهراء',
      status: 'متأخر',
      margin: 'عاجل للمتابعة الفورية',
      notes: 'تجاوز المهلة المحددة؛ يرجى المتابعة العاجلة مع مكتب المدير العام.',
      attachment: {
        id: 'att_seed_3',
        fileName: 'كتاب_2026_714.svg',
        mimeType: 'image/svg+xml',
        size: 3100,
        source: 'upload',
        inlineDataUrl: createOfficialScanSvgDataUrl({
          bookNumber: '2026/714',
          date: sevenDaysAgo,
          issuer: 'دائرة الموارد البشرية',
          recipientEntity: 'مكتب المدير العام',
          subject: 'إشعار عاجل باستكمال ملفات التقييم الوظيفي للربع الرابع',
          direction: 'وارد',
        }),
      },
      history: [
        {
          id: 'evt_seed_3_1',
          actionType: 'تسجيل أولي',
          fromEmployee: 'مكتب البريد',
          receivedAt: sevenDaysAgo,
          toEmployee: 'فاطمة الزهراء',
          deliveredAt: `${sevenDaysAgo}T10:00`,
          statusAfter: 'قيد الإجراء',
          notes: 'استلام أولي من دائرة الموارد البشرية.',
          recordedAt: `${sevenDaysAgo}T10:00:00.000Z`,
        },
        {
          id: 'evt_seed_3_2',
          actionType: 'تسليم ونقل عهدة',
          fromEmployee: 'فاطمة الزهراء',
          receivedAt: `${sevenDaysAgo}T10:00`,
          toEmployee: 'خالد العتيبي',
          deliveredAt: `${yesterday}T14:10`,
          statusAfter: 'متأخر',
          notes: 'تمت إحالة المتابعة العاجلة إلى سكرتارية المدير العام.',
          recordedAt: `${yesterday}T14:10:00.000Z`,
        },
      ],
      createdAt: `${sevenDaysAgo}T10:00:00.000Z`,
      updatedAt: `${yesterday}T14:10:00.000Z`,
    },
    {
      id: 'book_seed_4',
      bookNumber: '2026/630',
      subject: 'محضر جرد المستودعات والأصول الثابتة المعتمد',
      direction: 'صادر',
      issuer: 'قسم التدقيق والرقابة الداخلية',
      recipientEntity: 'إدارة المشتريات والعقود',
      bookDate: sevenDaysAgo,
      receivedDate: sevenDaysAgo,
      deliveryDateTime: `${yesterday}T16:00`,
      receiverName: 'عمر الحربي',
      delivererName: 'ياسمين بدر',
      status: 'مؤرشف',
      margin: 'موافق ويُحفظ في الأرشيف',
      notes: 'مكتمل الإجراءات ومحفوظ في الأرشيف الدائم.',
      attachment: null,
      history: [
        {
          id: 'evt_seed_4_1',
          actionType: 'تسجيل أولي',
          fromEmployee: 'ياسمين بدر',
          receivedAt: sevenDaysAgo,
          toEmployee: 'عمر الحربي',
          deliveredAt: `${yesterday}T16:00`,
          statusAfter: 'مؤرشف',
          notes: 'تمت المصادقة النهائية وحفظ الملف في الأرشيف المركزي.',
          recordedAt: `${yesterday}T16:00:00.000Z`,
        },
      ],
      createdAt: `${sevenDaysAgo}T09:00:00.000Z`,
      updatedAt: `${yesterday}T16:00:00.000Z`,
    },
  ];
}

export function loadBooksFromStorage(): BookRecord[] {
  try {
    const raw = localStorage.getItem(BOOKS_STORAGE_KEY);
    if (!raw) {
      const seeds = createSeedBooks();
      saveBooksToStorage(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return createSeedBooks();
  }
}

export function saveBooksToStorage(books: BookRecord[]): void {
  try {
    const stripLargeMeta = (meta: BookAttachmentMeta): BookAttachmentMeta => {
      if (meta.inlineDataUrl && meta.inlineDataUrl.length > 150000) {
        return { ...meta, inlineDataUrl: undefined };
      }
      return meta;
    };

    // Strip large inline dataUrls if an attachment is stored in IndexedDB, keeping SVG/small previews intact
    const serializable = books.map((book) => ({
      ...book,
      attachment: book.attachment ? stripLargeMeta(book.attachment) : null,
      deliveryAttachment: book.deliveryAttachment
        ? stripLargeMeta(book.deliveryAttachment)
        : null,
      receiptAttachments: book.receiptAttachments
        ? book.receiptAttachments.map(stripLargeMeta)
        : undefined,
      deliveryAttachments: book.deliveryAttachments
        ? book.deliveryAttachments.map(stripLargeMeta)
        : undefined,
    }));
    localStorage.setItem(BOOKS_STORAGE_KEY, JSON.stringify(serializable));
  } catch (err) {
    console.warn('تعذر حفظ البيانات في LocalStorage:', err);
  }
}

export function loadEntitiesFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(ENTITIES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ENTITIES_STORAGE_KEY, JSON.stringify(DEFAULT_ENTITIES));
      return DEFAULT_ENTITIES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ENTITIES;
  } catch {
    return DEFAULT_ENTITIES;
  }
}

export function saveEntitiesToStorage(entities: string[]): void {
  try {
    localStorage.setItem(ENTITIES_STORAGE_KEY, JSON.stringify(entities));
  } catch {
    // Ignore quota failure for entities list
  }
}

function openAttachmentDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveAttachmentDataUrl(id: string, dataUrl: string): Promise<void> {
  try {
    const db = await openAttachmentDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback handled by inlineDataUrl when available
  }
}

export async function loadAttachmentDataUrl(
  meta: BookAttachmentMeta | null
): Promise<string | null> {
  if (!meta) return null;
  if (meta.inlineDataUrl) return meta.inlineDataUrl;
  try {
    const db = await openAttachmentDb();
    const result = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(meta.id);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteAttachmentDataUrl(id: string): Promise<void> {
  try {
    const db = await openAttachmentDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}
