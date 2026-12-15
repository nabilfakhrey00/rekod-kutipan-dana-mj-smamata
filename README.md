# Sistem Rekod Sumbangan Pembinaan Masjid

Aplikasi web pengurusan rekod kutipan sumbangan pembinaan masjid (100% Bahasa Melayu) yang dibangunkan menggunakan **React + TypeScript + Vite + Tailwind CSS** dan **Firebase Authentication + Firebase Realtime Database**, dihoskan melalui **GitHub Pages**.

---

## Ciri-Ciri Utama

- **Kawalan Akses Berasaskan Peranan (RBAC):** 1 Pentadbir Utama (`ADMIN`) dan sehingga 10 akaun Ahli Jawatankuasa (`AJK`) individu melalui Firebase Authentication.
- **Rekod Sumbangan Mudah Alih (`TAMBAH SUMBANGAN`):** Tiada pendaftaran penyumbang diperlukan; penyumbang yang sama boleh menyumbang berkali-kali dengan nombor resit berasingan.
- **Penomboran Resit Automatik & Atomik (`MATA/YYYY/000001`):** Menggunakan transaksi atomik Firebase Realtime Database + indeks keunikan `/receiptIndex` dan kunci anti-penduaan `/requestIndex`.
- **Penjanaan Resit Rasmi PDF A4:** Muat turun PDF, cetak terus, dan jana semula resit sedia ada tanpa mencipta transaksi baharu.
- **Perkongsian WhatsApp Pintar:** Menyokong Web Share API (fail PDF + mesej) pada peranti mudah alih dan fallback `wa.me` + muat turun PDF automatik dengan notis lampiran manual.
- **Dashboard & Laporan Masa Nyata:** KPI aktif, carta bulanan & tren, pecahan kaedah pembayaran & jenis penyumbang, serta eksport **PDF** dan **Excel (.xlsx)**.
- **Integriti Kewangan & Audit:** Semua jumlah disimpan sebagai integer **sen** (`RM50.00` = `5000`), tiada pemadaman kekal transaksi (hanya pembatalan bersebab oleh ADMIN), dan log audit penuh.

---

## 1. Persediaan Firebase Console (Langkah Demi Langkah)

1. Pergi ke [Firebase Console](https://console.firebase.google.com/) dan cipta projek baharu (atau pilih projek sedia ada).
2. **Aktifkan Firebase Authentication:**
   - Pergi ke **Authentication → Sign-in method** → aktifkan **Email/Password**.
   - Di tab **Users**, cipta akaun **ADMIN pertama** (cth: `admin@masjid.org.my`) dan salin **User UID** akaun tersebut.
   - Di **Authentication → Settings → Authorized domains**, tambahkan domain GitHub Pages anda (`<username>.github.io`).
3. **Aktifkan Firebase Realtime Database:**
   - Pergi ke **Build → Realtime Database → Create Database** (pilih rantau `asia-southeast1` / Singapore).
   - Di tab **Rules**, salin keseluruhan kandungan fail `database.rules.json` daripada projek ini dan klik **Publish**.
4. **Daftarkan Profil ADMIN Pertama dalam RTDB:**
   - Di tab **Data** Realtime Database, tambahkan nod `/users/<ADMIN_UID>` berikut (gantikan `<ADMIN_UID>` dengan UID sebenar):
     ```json
     {
       "users": {
         "<ADMIN_UID>": {
           "name": "Pentadbir Utama Masjid",
           "email": "admin@masjid.org.my",
           "role": "ADMIN",
           "active": true,
           "createdAt": 1765770000000
         }
       },
       "settings": {
         "mosqueName": "Masjid Al-Taqwa",
         "mosqueAddress": "Alamat Penuh Masjid",
         "mosquePhone": "03-0000 0000",
         "mosqueLogo": "",
         "receiptPrefix": "MATA",
         "receiptMessage": "Terima kasih atas sumbangan anda. Semoga sumbangan ini menjadi amal jariah dan mendapat ganjaran daripada Allah SWT.",
         "receiptPurpose": "Sumbangan Dana Pembinaan Masjid",
         "signatoryName": "Bendahari Jawatankuasa Pembinaan Masjid",
         "signatoryPosition": "Jawatankuasa Pembinaan Masjid"
       }
     }
     ```
   - Selepas ini, anda boleh log masuk sebagai ADMIN di dalam aplikasi dan mencipta sehingga 10 akaun AJK melalui menu **Pengurusan Pengguna**.
5. **Dapatkan Konfigurasi Web App:**
   - Pergi ke **Project Settings → Your apps → Add app (Web)** dan salin nilai `apiKey`, `authDomain`, `databaseURL`, `projectId`, `storageBucket`, `messagingSenderId`, dan `appId`.

---

## 2. Pembangunan Tempatan (Local Development)

```bash
# 1. Pasang kebergantungan
npm install

# 2. Salin templat persekitaran dan isi konfigurasi Firebase anda
cp .env.example .env

# 3. Jalankan pelayan pembangunan
npm run dev

# 4. Jalankan ujian automatik & semakan binaan produksi
npm test
npm run build
```

---

## 3. Deployment Automatik ke GitHub Pages (GitHub Actions)

1. Cipta repositori GitHub baharu (cawangan utama `main`) dan sambungkan projek ini:
   ```bash
   git remote add origin https://github.com/<USERNAME>/<NAMA-REPO>.git
   git push -u origin main
   ```
2. Dalam repositori GitHub anda, pergi ke **Settings → Secrets and variables → Actions → New repository secret**, dan masukkan 7 rahsia berikut:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_DATABASE_URL`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Pergi ke **Settings → Pages → Build and deployment → Source** dan pilih **GitHub Actions**.
4. Setiap kali kod ditolak (*push*) ke cawangan `main`, aliran kerja `.github/workflows/deploy.yml` akan:
   - Menjalankan ujian automatik (`npm test`),
   - Membina aplikasi produksi dengan laluan asas `/<NAMA-REPO>/`,
   - Menerbitkan aplikasi ke `https://<USERNAME>.github.io/<NAMA-REPO>/`.

> **Peringatan Keselamatan:** Jangan sekali-kali komit fail `.env` atau sebarang kunci akaun perkhidmatan (*service account*) Firebase ke dalam GitHub.
