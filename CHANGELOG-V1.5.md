# Changelog V1.5

## Kalendar Praktikum
- Pilihan negeri dan pengesanan automatik Kumpulan A/B.
- Cuti Penggal 1, cuti pertengahan tahun, cuti Penggal 2 dan cuti akhir persekolahan 2027 mengikut Kalendar Akademik KPM.
- Paparan cuti umum utama dan cuti tambahan perayaan KPM 2027.
- Paparan beberapa cuti negeri/perayaan khusus seperti Kelantan, Kaamatan dan Gawai.
- Kategori cuti menggunakan warna berbeza daripada aktiviti yang direkod sendiri.

## Rekod PBD
- Bahagian Hasil Kerja Murid.
- Muat naik imej dan mampatkan imej sebelum simpan.
- Rekod boleh ditandakan sebagai bahan umum atau dikaitkan dengan kelas dan nama murid.
- Data disimpan dalam ruang kerja dan disegerakkan ke koleksi Firebase `workSamples` apabila akaun disambungkan.

## Pembaikan
- Tetapkan nama aplikasi Firebase (`APP_NAME`) untuk mengelakkan ralat TypeScript.
- Tetapkan jenis parameter kemas kini senarai arahan dalam Pengurusan Kelas.

## Nota
- Data cuti automatik dalam keluaran ini meliputi tahun 2027 sahaja. Cuti umum tertentu boleh berubah tertakluk kepada pengumuman rasmi.
- Jika menggunakan Firebase, terbitkan `firestore.rules` yang disertakan untuk membenarkan pemilik akaun membaca dan menulis koleksi `workSamples`.
