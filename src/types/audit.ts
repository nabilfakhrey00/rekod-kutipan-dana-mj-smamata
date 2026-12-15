export type AuditAction =
  | 'DONATION_CREATED'
  | 'DONATION_VERIFIED'
  | 'DONATION_CANCELLED'
  | 'DONATION_UPDATED'
  | 'DONATION_DELETED'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'USER_STATUS_CHANGED'
  | 'PASSWORD_RESET_SENT'
  | 'SETTINGS_UPDATED';

export interface AuditLogEntry {
  id: string;
  action: AuditAction;
  transactionId?: string;
  receiptNo?: string;
  performedBy: string;
  performedByName: string;
  timestamp: number;
  details: string;
}
