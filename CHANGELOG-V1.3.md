# RPH Smart V1.3 – Penambahan

## Kehadiran Murid
- Modul baharu dalam sidebar dan Quick Access.
- Kehadiran direkod mengikut kelas, subjek dan tarikh.
- Peratus hadir dikira automatik apabila avatar murid ditanda hadir/tidak hadir.
- Avatar murid ialah ilustrasi SVG kartun yang dijana secara setempat (bukan emoji), dengan empat gaya: Chibi Pastel, Storybook, 3D Clay dan Anime Pastel.
- Avatar murid kekal konsisten berdasarkan ID/nama murid.
- Susunan tempat duduk berbeza mengikut kelas dan boleh diubah dengan drag-and-drop.
- Pelan tempat duduk boleh dimuat naik sebagai imej; imej dikecilkan dan dimampatkan sebelum disimpan dalam browser.
- Rekod kehadiran dan susunan meja disimpan dalam localStorage browser dan dimasukkan dalam backup JSON.

## Rekod PBD
- Butang padam kelas dengan pengesahan; pemadaman turut membuang rekod PBD dan rekod kehadiran serta pelan meja kelas berkenaan pada browser.
- Butang padam SP/tajuk pentaksiran yang dipilih.
- Butang kosongkan TP individu untuk membuang tahap penguasaan yang tersalah klik tanpa membuang murid atau SP lain.
- Klik butang TP yang telah dipilih juga masih boleh membatalkan pilihan.

## Deployment
- Kekal sebagai static React + Vite site untuk Cloudflare Pages Git integration.
- Build command: `npm run build`
- Output directory: `dist`
- Tiada custom deploy command, Workers atau Cloudflare Secrets diperlukan.
- Setiap guru masih memasukkan Firebase Web Config dan Gemini API Key masing-masing dalam browser.

## Penambahbaikan praktikum — versi tambahan

- Dashboard countdown untuk Praktikum dan Internship dengan tarikh mula/tamat yang boleh diubah.
- Section Kumpulan: nama, logo bergambar, senarai ahli dan balang koin dengan kapasiti boleh laras.
- Section Dokumen Rujukan AI: ekstrak teks daripada PDF, DOCX dan TXT untuk DSKP, RPT dan buku teks; kandungan dihantar sebagai konteks ketika AI menjana RPH.
- Editor RPH menerima pautan inspirasi dan gambar rujukan; imej dihantar kepada Gemini sebagai input visual.
- Penyegerakan Firebase dan Firestore Rules diperluas untuk dokumen rujukan, kumpulan dan countdown.
- Nota had: PDF imbasan tanpa lapisan teks tidak dapat diekstrak oleh pembaca PDF terbina dalam; perlu OCR terlebih dahulu. Pautan web disimpan sebagai konteks URL, bukan diambil dan dibaca secara automatik.

## Penambahbaikan Kehadiran Murid – Avatar Clipart
- Menggantikan avatar SVG rawak dengan lapan ilustrasi PNG daripada `clipart_murid_website.zip`.
- Avatar awal dipilih secara automatik berdasarkan nama pertama (anggaran nama lazim); nama yang tidak dikenal pasti menggunakan pilihan deterministik.
- Guru boleh menukar avatar setiap murid secara individu melalui menu Avatar di bawah gambar.
- Pilihan avatar disimpan mengikut kelas dalam storan kehadiran browser dan kekal selepas refresh pada browser/peranti yang sama.
- Avatar murid tidak mengubah data kehadiran.

## V1.4 — Pengurusan Kelas
- Menambah menu Pengurusan Kelas dengan enam alat: Pemasa Aktiviti, Roda Nama, Pembahagian Kumpulan, Penjaga Suasana Kelas, Dadu Interaktif dan Isyarat Fokus.
- Pemasa menyediakan enam tema visual, masa pantas, masa tersuai, jeda, mula semula, skrin penuh dan bunyi amaran/tamat.
- Roda Nama menggunakan senarai murid daripada kelas sedia ada, dengan kesan bunyi, mod tanpa ulangan dan tetapan semula pilihan.
- Pembahagian Kumpulan menyediakan mod rawak dan mengikut turutan serta hasil kumpulan yang seimbang.
- Penjaga Suasana Kelas menyediakan enam haiwan, Bouncy Ball, Lampu Isyarat, Cuaca Kelas dan Meter Suara. Mikrofon hanya mengukur tahap bunyi; tiada audio dirakam atau disimpan. Ambang boleh dilaraskan dan bacaan asas boleh ditetapkan.
- Dadu Interaktif menyediakan mod nombor, warna, tugasan dan aksi dengan animasi serta bunyi.
- Isyarat Fokus menyediakan arahan visual terbina dalam, arahan tersuai dan frasa panggilan-respons yang boleh diubah.
- Semua alat responsif untuk paparan komputer, tablet dan telefon. Alat yang menggunakan nama mengambil senarai murid daripada kelas dalam Rekod PBD.
