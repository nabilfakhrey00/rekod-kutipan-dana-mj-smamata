export type DonorType = 'Individu' | 'Syarikat' | 'Organisasi';

export type PaymentMethod =
  | 'QR DuitNow'
  | 'Bank Transfer'
  | 'Tunai'
  | 'Cek'
  | 'Lain-lain';

export type DonationStatus = 'PENDING' | 'ACTIVE' | 'CANCELLED';

export const DONOR_TYPES: DonorType[] = ['Individu', 'Syarikat', 'Organisasi'];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'QR DuitNow',
  'Bank Transfer',
  'Tunai',
  'Cek',
  'Lain-lain',
];

export interface DonationRecord {
  id: string;
  receiptNo: string;
  receiptYear: number;
  receiptSequence: number;
  donorName: string;
  donorNameNormalized: string;
  donorType: DonorType;
  phone?: string;
  amountSen: number;
  paymentMethod: PaymentMethod;
  donationDate: string; // YYYY-MM-DD (Asia/Kuala_Lumpur)
  note?: string;
  status: DonationStatus;
  clientRequestId: string;
  createdAt: number;
  createdBy: string;
  recorderName: string;
  verifiedAt?: number;
  verifiedBy?: string;
  verifiedByName?: string;
  updatedAt?: number;
  updatedBy?: string;
  updatedByName?: string;
  cancellationReason?: string;
  modificationReason?: string;
}

export interface NewDonationInput {
  donorName: string;
  donorType: DonorType;
  phone?: string;
  amountSen: number;
  paymentMethod: PaymentMethod;
  donationDate: string; // YYYY-MM-DD
  note?: string;
  clientRequestId: string;
}
