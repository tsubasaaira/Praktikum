import { AlignmentType, Document, Packer, PageOrientation, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
import { saveAs } from 'file-saver';
import type { Journal, Koko, Rph } from './types';

const para = (text: string, bold = false, size = 22) => new Paragraph({
  children: [new TextRun({ text: text || '-', bold, font: 'Arial', size })],
  spacing: { after: 100, line: 360 },
});
const heading = (text: string) => new Paragraph({
  children: [new TextRun({ text, bold: true, font: 'Arial', size: 24 })],
  spacing: { before: 220, after: 100, line: 360 },
});
const cell = (text: string, header = false) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text: text || '-', bold: header, font: 'Arial', size: 22 })], spacing: { line: 360 } })],
  margins: { top: 90, bottom: 90, left: 100, right: 100 },
});
const table = (headers: string[], rows: string[][]) => new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [new TableRow({ children: headers.map(h => cell(h, true)) }), ...rows.map(row => new TableRow({ children: row.map(v => cell(v)) }))],
});
const list = (text: string) => (text || '-').split('\n').filter(Boolean).map(line => para(line));

export async function exportRphWord(r: Rph) {
  const children: any[] = [
    new Paragraph({ children: [new TextRun({ text: 'RANCANGAN PENGAJARAN HARIAN', bold: true, font: 'Arial', size: 28 })], alignment: AlignmentType.CENTER, spacing: { after: 220 } }),
  ];
  const isBM = r.subject === 'Bahasa Melayu';
  if (isBM) {
    const details = [
      ['1. Mata Pelajaran', r.subject], ['2. Tahun', `${r.year} ${r.className}`.trim()], ['3. Bilangan Murid', `${r.pupils} orang${r.absent ? `\nTidak hadir: ${r.absent}` : ''}`],
      ['4. Tarikh', r.date], ['5. Hari', r.day], ['6. Masa', `${r.startTime} – ${r.endTime}`],
      ['7. Tema', r.theme], ['8. Tajuk', r.topic], ['9. Kemahiran Fokus', r.focus],
    ];
    details.forEach(([label, value]) => children.push(para(`${label.padEnd(28)} : ${value}`)));
    children.push(heading('10. Standard Kandungan'), ...list(r.standardContent));
    children.push(heading('11. Standard Pembelajaran'), ...list(r.standardLearning));
    children.push(heading('12. Objektif Pembelajaran'), para('Pada akhir pengajaran dan pembelajaran ini, murid dapat:'), ...list(r.objectives));
    children.push(heading('13. Sistem Bahasa'), ...list(r.languageSystem));
    children.push(heading('14. Pengisian Kurikulum (Elemen Merentas Kurikulum)'), ...list(r.curriculum));
    children.push(heading('15. Strategi Pengajaran dan Pembelajaran (Kepelbagaian Kaedah dan Teknik)'), ...list(r.strategies));
    const enteredAids = r.aids.filter(a => a.item.trim() || a.quantity.trim());
    children.push(heading('16. Bahan Bantu Mengajar'), table(['Bil.', 'Perkara', 'Kuantiti'], enteredAids.length ? enteredAids.map((a, i) => [String(i + 1), a.item, a.quantity]) : [['-', 'Tidak dinyatakan', '-']]));
    children.push(heading('17. Pengetahuan Sedia Ada'), ...list(r.priorKnowledge));
    children.push(heading('18. Jadual Langkah PdP'), table(['Langkah/Masa', 'Isi Pelajaran', 'Aktiviti PdP', 'Catatan'], r.steps.map(s => [`${s.phase}\n${s.time}`, s.content, s.activity, s.notes])));
  } else {
    children.push(table(['MATA PELAJARAN', 'TARIKH (HARI) & MASA', 'KELAS', 'BILANGAN MURID'], [[r.subject, `${r.date} (${r.day})\n${r.startTime} – ${r.endTime}`, r.className || r.year, r.pupils]]));
    children.push(table(['BIDANG', 'AKTIVITI'], [[r.field, r.activity], ['UNIT', r.unit], ['TAJUK', r.topic]]));
    children.push(heading('STANDARD KANDUNGAN'), ...list(r.standardContent));
    children.push(heading('STANDARD PEMBELAJARAN'), ...list(r.standardLearning));
    children.push(heading('OBJEKTIF PEMBELAJARAN'), ...list(r.objectives));
    children.push(heading('LANGKAH / MASA'), table(['LANGKAH / MASA', 'ILUSTRASI', 'CADANGAN PELAKSANAAN PdP', 'CATATAN'], r.steps.map(s => [`${s.phase}\n${s.time}`, s.illustration || '', s.activity || s.content, s.notes])));
  }
  children.push(heading('Refleksi'), ...list(r.reflection));
  children.push(heading('Kekuatan'), ...list(r.strengths));
  children.push(heading('Kelemahan'), ...list(r.weaknesses));
  children.push(heading('Cadangan Penambahbaikan'), ...list(r.improvements));
  children.push(heading('Ulasan Guru Pembimbing / Pensyarah Penyelia'), ...list(r.supervisor));
  const doc = new Document({ sections: [{ properties: { page: { size: { orientation: isBM ? PageOrientation.PORTRAIT : PageOrientation.LANDSCAPE } } }, children }] });
  saveAs(await Packer.toBlob(doc), `RPH_${isBM ? 'BM' : 'PSV'}_${r.date || 'baharu'}.docx`);
}

export async function exportKokoWord(k: Koko) {
  const children: any[] = [new Paragraph({ children: [new TextRun({ text: 'RANCANGAN PENGAJARAN HARIAN KOKURIKULUM', bold: true, font: 'Arial', size: 28 })], alignment: AlignmentType.CENTER })];
  [['Mata Pelajaran', k.type], ['Unit / Pasukan', k.unit], ['Kelas', k.className], ['Bilangan Murid', k.pupils], ['Tarikh', k.date], ['Masa', k.time], ['Tempat', k.place], ['Tajuk', k.topic]].forEach(([a,b]) => children.push(para(`${a} : ${b}`)));
  [['Objektif Pembelajaran', k.objectives], ['Pengetahuan Sedia Ada', k.priorKnowledge], ['Kemahiran Insaniah', k.softSkills], ['Nilai', k.values], ['Bahan Bantu Mengajar', k.aids]].forEach(([a,b]) => { children.push(heading(a)); children.push(...list(b)); });
  children.push(heading('Langkah Aktiviti'), table(['Langkah / Masa', 'Isi Pelajaran', 'Aktiviti PdP', 'Catatan'], k.steps.map(s => [`${s.phase}\n${s.time}`, s.content, s.activity, s.notes])));
  children.push(heading('Refleksi Pelajar'), ...list(k.reflection), heading('Ulasan Pensyarah Penyelia / Guru Pembimbing'), ...list(k.supervisor));
  const doc = new Document({ sections: [{ properties: { page: { size: { orientation: PageOrientation.LANDSCAPE } } }, children }] });
  saveAs(await Packer.toBlob(doc), `RPH_Kokurikulum_${k.date || 'baharu'}.docx`);
}

export async function exportJournalWord(j: Journal) {
  const children: any[] = [new Paragraph({ children: [new TextRun({ text: 'JURNAL REFLEKTIF MINGGUAN PRAKTIKUM', bold: true, font: 'Arial', size: 28 })], alignment: AlignmentType.CENTER })];
  const sections: [string, string][] = [
    ['Minggu Praktikum', j.week], ['Tarikh', j.date], ['Tajuk Jurnal', j.title],
    ['1. Isu Yang Difokuskan', j.issue], ['2. Analisis Isu Yang Difokuskan (Punca dan Kesan Isu)', j.analysis],
    ['3. Kajian Lampau (Literature Review) Terhadap Isu', j.literature], ['4. Cadangan dan Idea Penyelesaian Masalah', j.solution],
    ['5. Tempoh Masa Penyelesaian', j.duration], ['6. Tindakan Susulan', j.followUp],
    ['7. Tarikh Tindakan Susulan Dilaksanakan', j.followUpDate], ['8. Keberkesanan Langkah Yang Dicadangkan', j.effectiveness],
    ['9. Kesimpulan / Refleksi', j.conclusion], ['Rujukan', j.references],
  ];
  sections.forEach(([label, value]) => { children.push(heading(label)); children.push(...list(value)); });
  const doc = new Document({ sections: [{ children }] });
  saveAs(await Packer.toBlob(doc), `Jurnal_Minggu_${j.week || 'baharu'}.docx`);
}

export function exportPbdCsv(className: string, subject: string, students: { id: string; name: string }[], assessments: { title: string; sp: string; records: Record<string, number | null> }[]) {
  const rows = [['Bil', 'Nama Murid', ...assessments.map(a => `${a.sp} - ${a.title}`)]];
  students.forEach((student, i) => rows.push([String(i + 1), student.name, ...assessments.map(a => a.records[student.id] ? `TP${a.records[student.id]}` : '')]));
  const csv = rows.map(row => row.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
  saveAs(blob, `Rekod_PBD_${className.replace(/\s+/g, '_')}_${subject.replace(/\s+/g, '_')}.csv`);
}
