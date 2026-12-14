export type BookStatus = 'قيد الإجراء' | 'تم التسليم' | 'مؤرشف' | 'متأخر';

export type BookDirection = 'وارد' | 'صادر';

export type AttachmentSource = 'upload' | 'scanner' | 'camera';

export interface BookAttachmentMeta {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  source: AttachmentSource;
  /** Inline preview/data URL for small images or fallback when IndexedDB is unavailable */
  inlineDataUrl?: string;
}

export interface AuditEvent {
  id: string;
  actionType: 'تسجيل أولي' | 'تسليم ونقل عهدة' | 'تحديث بيانات';
  fromEmployee: string;
  receivedAt: string;
  toEmployee: string;
  deliveredAt: string;
  statusAfter: BookStatus;
  notes: string;
  attachment?: BookAttachmentMeta | null;
  attachments?: BookAttachmentMeta[];
  recordedAt: string;
}

export interface BookRecord {
  id: string;
  bookNumber: string;
  subject: string;
  direction: BookDirection;
  issuer: string;
  recipientEntity: string;
  bookDate: string; // YYYY-MM-DD
  receivedDate: string; // YYYY-MM-DD
  deliveryDateTime: string; // YYYY-MM-DDTHH:mm or ''
  receiverName: string;
  delivererName: string;
  status: BookStatus;
  margin?: string;
  notes: string;
  attachment: BookAttachmentMeta | null;
  receiptAttachments?: BookAttachmentMeta[];
  deliveryAttachment?: BookAttachmentMeta | null;
  deliveryAttachments?: BookAttachmentMeta[];
  history: AuditEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface BookFormInput {
  bookNumber: string;
  subject: string;
  direction: BookDirection;
  issuer: string;
  recipientEntity: string;
  bookDate: string;
  receivedDate: string;
  deliveryDateTime: string;
  receiverName: string;
  delivererName: string;
  status: BookStatus;
  margin: string;
  notes: string;
  attachment: BookAttachmentMeta | null;
  receiptAttachments: BookAttachmentMeta[];
  deliveryAttachment: BookAttachmentMeta | null;
  deliveryAttachments: BookAttachmentMeta[];
}

export interface HandoverInput {
  fromEmployee: string;
  receivedAt: string;
  toEmployee: string;
  deliveredAt: string;
  statusAfter: BookStatus;
  notes: string;
  deliveryAttachment?: BookAttachmentMeta | null;
  deliveryAttachments?: BookAttachmentMeta[];
}

export interface SearchFilters {
  dateFrom: string;
  dateTo: string;
  issuer: string;
  recipientEntity: string;
  status: BookStatus | 'الكل';
  direction: BookDirection | 'الكل';
  completedOnly?: boolean;
}

export interface DashboardStats {
  total: number;
  inProgress: number;
  completed: number;
  deliveredToday: number;
  overdue: number;
  archived: number;
}
