# RPH Smart V1.3 — Elegant Multi-Pastel Workspace

RPH Smart is a React + Vite web application for teacher practicum planning. It is deployed as a static site on Cloudflare Pages. Each teacher configures their own Firebase project and Gemini API key in the browser; the project owner does not provide shared API credentials.

## Modules

- Dashboard: practicum overview, progress, quick access, recent work and calendar preview.
- RPH Akademik: Bahasa Melayu (portrait, numbered sections) and Pendidikan Seni Visual (landscape).
- RPH Kokurikulum: separate landscape activity plan.
- Jurnal: weekly reflective journal.
- Rekod PBD: classes, students, multiple SP/assessment topics, TP1–TP6 buttons and CSV export. Includes confirmation-protected deletion for classes, assessment records and students; removing a class also removes its browser attendance records and seating plan.
- Kalendar Praktikum: date/category/note records sorted by activity date.
- Kehadiran Murid: attendance by class, subject and date; illustrated vector student avatars in four visual themes; automatic attendance percentage; per-class seating layout with drag-and-drop; optional uploaded seating-plan image. Attendance and seating plans are saved in browser localStorage and included in JSON backup.
- Template & Analisis AI: browser-side extraction of PDF/DOCX text and Gemini-based template analysis.
- Tetapan: each user enters their own Firebase Web App config and Gemini API key.

## Per-user setup model

Every teacher who opens the public website must:

1. Create or use their own Firebase project.
2. Register a Firebase Web App and copy its web configuration into **Tetapan → Firebase Project Sendiri**.
3. Enable Firebase Authentication with Email/Password, then add the deployed RPH Smart domain under Authentication → Settings → Authorized domains.
4. Create a Cloud Firestore database and publish `firestore.rules` from this repository in their own Firebase project.
5. Get their own Gemini API key from Google AI Studio and enter it in **Tetapan → Gemini AI**.
6. Test and save both configurations, then register/sign in to their own Firebase Authentication account.

The Firebase config and Gemini key are saved in that browser's `localStorage`. They are not included in the GitHub repository, Cloudflare environment variables, Cloudflare Secrets, or the application's shared deployment configuration. A different browser/device must be configured separately.

## Security and privacy notes

- A Firebase Web App config is client-side configuration, not a database password. Firestore Security Rules and Firebase Authentication are what protect user records.
- Gemini API keys entered in the browser can be inspected by anyone with access to that browser profile or its developer tools. Each teacher must use their own key and should not configure it on public/shared computers.
- Do not commit personal API keys or Firebase configuration values into source code or GitHub.
- Each teacher's records are stored in the Firestore project they configured and under their Firebase Authentication UID. Different Firebase projects keep teachers' cloud data separate.
- Without Firebase setup/sign-in, the app can still use local browser storage, but it will not sync between devices.

## Run locally

```bash
npm install
npm run dev
```

No `.env` file is required. Configure Firebase and Gemini from the app's Settings page in the browser.

## Build

```bash
npm run build
npm run preview
```

## Deploy to Cloudflare Pages

Create a Cloudflare Pages project connected to this GitHub repository.

- Framework preset: Vite
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`
- Production branch: `main` (or the branch used by the repository)
- Leave custom deploy command empty when using Git integration.

This is a static Pages deployment. There is no Pages Function or Worker AI binding required for Gemini requests. Do not use `npx wrangler deploy`, and do not add Gemini/Firebase settings as Cloudflare Secrets or build environment variables.

## Firebase Firestore rules

Publish the included `firestore.rules` to each teacher's own Firebase project. These rules allow each signed-in user to access only documents beneath their own UID path (`users/{uid}/...`). Enable Email/Password sign-in and create Firestore before using cloud sync.

## AI generation behaviour

- Gemini is the only AI provider in this version.
- The objective field may be left blank; AI generates 2–3 measurable objectives aligned to the supplied Standard Pembelajaran.
- AI also generates Sistem Bahasa, Pengisian Kurikulum/EMK, Strategi Pengajaran dan Pembelajaran, Pengetahuan Sedia Ada, lesson phases, content, teacher/student activities and relevant notes.
- BBM is optional. If the teacher enters BBM items and quantities, Gemini uses those exact items in the activities and notes. If BBM is blank, Gemini avoids depending on specialised materials and does not invent a BBM list.
- Generated content remains editable and must be checked by the teacher before saving.

## Ciri tambahan praktikum

**Dokumen Rujukan AI:** buka menu *Dokumen Rujukan AI*, pilih kategori DSKP/RPT/Buku Teks dan muat naik PDF, DOCX atau TXT. Teks yang berjaya diekstrak akan disimpan dan digunakan sebagai konteks AI apabila RPH dijana. PDF yang merupakan imej imbasan tanpa teks perlu diproses OCR terlebih dahulu.

**Kumpulan:** buka menu *Kumpulan* untuk menamakan kumpulan, memuat naik logo, menyenaraikan ahli dan mengurus balang ganjaran. Koin boleh ditambah satu atau lima pada satu masa dan kapasiti boleh diubah.

**Countdown:** dua kad countdown tersedia pada Dashboard. Tetapkan nama fasa, tarikh mula dan tarikh tamat mengikut jadual sebenar. Tarikh tidak dikunci dan boleh diedit.

**Idea aktiviti RPH:** pada editor RPH, tambah pautan inspirasi atau gambar. Gemini boleh menganalisis gambar yang dimuat naik. Pautan disertakan sebagai rujukan teks; kandungan laman web tidak diambil secara automatik.

Ciri data baharu disimpan bersama workspace setempat dan disegerakkan melalui Firebase apabila log masuk. Pastikan Firestore Rules yang dibekalkan dalam pakej ini dipasang pada projek Firebase anda.

## Kemas kini V1.5 — Kalendar KPM & Hasil Kerja Murid

- Kalendar memaparkan cuti penggal KPM 2027 secara automatik mengikut negeri dan Kumpulan A/B.
- Cuti umum utama, cuti tambahan perayaan KPM dan beberapa cuti negeri/perayaan wilayah dipaparkan dengan kategori warna berbeza.
- Modul Rekod PBD mempunyai ruang Hasil Kerja Murid untuk memuat naik imej, mengaitkannya dengan kelas dan murid tertentu atau menyimpannya sebagai bahan umum.
- Imej dikecilkan sebelum disimpan. Untuk akaun Firebase, koleksi `workSamples` turut disegerakkan; kemas kini `firestore.rules` diperlukan jika rules lama digunakan.
- Tahun cuti yang dimasukkan secara automatik dalam versi ini ialah 2027. Tarikh cuti tertakluk kepada pengumuman rasmi kerajaan dan perubahan takwim.

Rujukan takwim: Kalendar Akademik Tahun 2027, Kementerian Pendidikan Malaysia, Lampiran A, B dan C: https://www.kabinet.gov.my/storage/2026/12/Kalendar-Akademik-Tahun-2027.pdf
