export interface MosqueSettings {
  mosqueName: string;
  mosqueAddress: string;
  mosquePhone: string;
  mosqueLogo: string;
  receiptPrefix: string;
  receiptMessage: string;
  receiptPurpose: string;
  signatoryName: string;
  signatoryPosition: string;
  updatedAt?: number;
  updatedBy?: string;
}

export const DEFAULT_MOSQUE_SETTINGS: MosqueSettings = {
  mosqueName: 'Masjid Al-Taqwa',
  mosqueAddress: 'Alamat Masjid Belum Ditetapkan',
  mosquePhone: '-',
  mosqueLogo: '',
  receiptPrefix: 'MATA',
  receiptMessage:
    'Terima kasih atas sumbangan anda. Semoga sumbangan ini menjadi amal jariah dan mendapat ganjaran daripada Allah SWT.',
  receiptPurpose: 'Sumbangan Dana Pembinaan Masjid',
  signatoryName: 'Bendahari Jawatankuasa Pembinaan Masjid',
  signatoryPosition: 'Jawatankuasa Pembinaan Masjid',
};
