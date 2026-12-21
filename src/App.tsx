import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, ArrowDownToLine, ArrowRight, Bell, BookOpen, CalendarDays, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Cloud, FilePlus2,
  FileText, GraduationCap, Heart, LayoutDashboard, LogIn, LogOut, Menu, MessageCircle,
  NotebookPen, Palette, Plus, Search, Settings, Sparkles, Target, Trash2, Upload, Users,
  WandSparkles, X, Zap,
} from 'lucide-react';
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { auth, firebaseReady, loadCloudData, saveCloudData } from './lib/firebase';
import { askAI, getAiStatus } from './lib/ai';
import { exportJournalWord, exportKokoWord, exportPbdCsv, exportRphWord } from './lib/export';
import { emptyData, type AppData, type CalendarEvent, type Journal, type Koko, type PbdAssessment, type PbdClass, type Rph, type Step, type Subject, type TemplateGuide } from './lib/types';

(pdfjs as any).GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const STORAGE_KEY = 'rph-smart-elegant-v1';
const BUILTIN_TEMPLATES: TemplateGuide[] = [
  { id: 'builtin-bm', name: 'Template RPH Bahasa Melayu (Bernombor)', category: 'akademik', orientation: 'portrait', sections: ['1. Mata Pelajaran','2. Tahun','3. Bilangan Murid','4. Tarikh','5. Hari','6. Masa','7. Tema','8. Tajuk','9. Kemahiran Fokus','10. Standard Kandungan','11. Standard Pembelajaran','12. Objektif Pembelajaran','13. Sistem Bahasa','14. Pengisian Kurikulum (EMK)','15. Strategi Pengajaran dan Pembelajaran','16. Bahan Bantu Mengajar','17. Pengetahuan Sedia Ada','18. Jadual Langkah PdP'], tables: ['Bahan Bantu Mengajar: Bil. | Perkara | Kuantiti','Jadual Langkah PdP: Langkah/Masa | Isi Pelajaran | Aktiviti PdP | Catatan'], instructions: 'Maklumat am menggunakan pernomboran, bukan jadual. BBM dan Jadual Langkah PdP menggunakan jadual.' },
  { id: 'builtin-psv', name: 'Template RPH Pendidikan Seni Visual (Landskap)', category: 'akademik', orientation: 'landscape', sections: ['Mata Pelajaran, Tarikh (Hari) & Masa, Kelas, Bilangan Murid','Bidang, Aktiviti, Unit, Tajuk','Standard Kandungan','Standard Pembelajaran','Objektif Pembelajaran','Langkah/Masa, Ilustrasi, Cadangan Pelaksanaan PdP, Catatan','Refleksi','Kekuatan','Kelemahan','Cadangan Penambahbaikan','Ulasan Guru Pembimbing / Pensyarah Penyelia'], tables: ['Maklumat asas berpasangan dalam jadual','Jadual PdP empat lajur: Langkah/Masa | Ilustrasi | Cadangan Pelaksanaan PdP | Catatan'], instructions: 'Dokumen landskap. Kekalkan jadual maklumat berpasangan dan jadual PdP empat lajur.' },
  { id: 'builtin-koko', name: 'Template RPH Kokurikulum (Landskap)', category: 'kokurikulum', orientation: 'landscape', sections: ['Mata Pelajaran / Jenis Unit','Kelas','Bilangan Murid','Tarikh','Masa','Tajuk','Objektif Pembelajaran (Psikomotor, Kognitif, Afektif jika sesuai)','Pengetahuan Sedia Ada','Kemahiran Insaniah','Nilai','Bahan Bantu Mengajar','Langkah/Masa, Isi Pelajaran, Aktiviti PdP, Catatan (Nilai/BBM)','Refleksi Pelajar','Ulasan Pensyarah Penyelia / Guru Pembimbing'], tables: ['Jadual langkah aktiviti empat lajur'], instructions: 'Dokumen landskap. Susun maklumat asas sebagai label dan nilai, kemudian jadual langkah aktiviti.' },
  { id: 'builtin-journal', name: 'Template Jurnal Reflektif Mingguan', category: 'jurnal', orientation: 'portrait', sections: ['Minggu Praktikum','Tarikh','Tajuk Jurnal','1. Isu Yang Difokuskan','2. Analisis Isu Yang Difokuskan (Punca dan Kesan Isu)','3. Kajian Lampau (Literature Review) Terhadap Isu','4. Cadangan dan Idea Penyelesaian Masalah','5. Tempoh Masa Penyelesaian','6. Tindakan Susulan','7. Tarikh Tindakan Susulan Dilaksanakan','8. Keberkesanan Langkah Yang Dicadangkan','9. Kesimpulan / Refleksi','Rujukan'], tables: [], instructions: 'Dokumen portrait dengan seksyen bernombor dan perenggan refleksi.' },
];
const makeId = () => crypto.randomUUID();
const today = () => new Date().toISOString().slice(0, 10);
const dayName = (date: string) => date ? new Date(`${date}T12:00:00`).toLocaleDateString('ms-MY', { weekday: 'long' }) : '';
const initialSteps = (subject: Subject): Step[] => subject === 'Bahasa Melayu' ? [
  { phase: 'Pengurusan Bilik Darjah', time: '2 minit', content: 'Kebersihan kelas dan persediaan murid untuk belajar', activity: '', notes: 'Peralatan yang sesuai' },
  { phase: 'Set Induksi', time: '5 minit', content: '', activity: '', notes: '' },
  { phase: 'Langkah 1', time: '15 minit', content: '', activity: '', notes: '' },
  { phase: 'Langkah 2', time: '20 minit', content: '', activity: '', notes: '' },
  { phase: 'Langkah 3', time: '15 minit', content: '', activity: '', notes: '' },
  { phase: 'Penutup', time: '5 minit', content: '', activity: '', notes: '' },
] : [
  { phase: 'Set Induksi', time: '5 minit', content: '', activity: '', notes: '', illustration: '' },
  { phase: 'Langkah 1', time: '30 minit', content: '', activity: '', notes: '', illustration: '' },
  { phase: 'Langkah 2', time: '20 minit', content: '', activity: '', notes: '', illustration: '' },
  { phase: 'Penutup', time: '5 minit', content: '', activity: '', notes: '', illustration: '' },
];
const newRph = (subject: Subject = 'Bahasa Melayu'): Rph => ({
  id: makeId(), subject, year: 'Tahun 3', className: '', pupils: '', absent: '', date: today(), day: dayName(today()),
  startTime: '8:00 pagi', endTime: '9:00 pagi', theme: '', topic: '', focus: '', field: '', unit: '', activity: '',
  standardContent: '', standardLearning: '', objectives: '', languageSystem: '', curriculum: '', strategies: '', priorKnowledge: '',
  steps: initialSteps(subject), aids: [{ item: '', quantity: '' }], reflection: '___ / ___ orang murid mencapai objektif pembelajaran.\n___ orang murid belum mencapai objektif dan akan diberikan bimbingan susulan.', strengths: '', weaknesses: '', improvements: '', supervisor: '',
  createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
});
const newKoko = (): Koko => ({
  id: makeId(), type: 'Unit Beruniform', unit: '', className: '', pupils: '', date: today(), time: '2:00 – 3:00 petang', place: '', topic: '',
  objectives: '', priorKnowledge: '', softSkills: '', values: '', aids: '', steps: [
    { phase: 'Permulaan / Set Induksi', time: '5 minit', content: '', activity: '', notes: '' },
    { phase: 'Perkembangan', time: '15 minit', content: '', activity: '', notes: '' },
    { phase: 'Kemuncak', time: '25 minit', content: '', activity: '', notes: '' },
    { phase: 'Penilaian', time: '10 minit', content: '', activity: '', notes: '' },
    { phase: 'Penutup', time: '5 minit', content: '', activity: '', notes: '' },
  ], reflection: '', supervisor: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
});
const newJournal = (): Journal => ({ id: makeId(), week: '', date: today(), title: '', issue: '', analysis: '', literature: '', solution: '', duration: '', followUp: '', followUpDate: '', effectiveness: '', conclusion: '', references: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
const readLocal = (): AppData => {
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); return { ...emptyData, ...saved, templates: Array.isArray(saved.templates) ? saved.templates : BUILTIN_TEMPLATES }; }
  catch { return { ...emptyData, templates: BUILTIN_TEMPLATES }; }
};

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, tone: 'blue' },
  { id: 'academic', label: 'RPH Akademik', icon: BookOpen, tone: 'blue' },
  { id: 'koko', label: 'RPH Kokurikulum', icon: Users, tone: 'peach' },
  { id: 'journal', label: 'Jurnal', icon: NotebookPen, tone: 'pink' },
  { id: 'pbd', label: 'Rekod PBD', icon: ClipboardList, tone: 'mint' },
  { id: 'calendar', label: 'Kalendar', icon: CalendarDays, tone: 'yellow' },
];
const categoryColors: Record<string, string> = { 'Pengajaran': 'blue', 'Aktiviti Sekolah': 'peach', 'Kokurikulum': 'pink', 'Mesyuarat': 'purple', 'Peribadi': 'mint', 'Lain-lain': 'yellow' };

function Field({ label, value, onChange, placeholder = '', type = 'text', rows = 3 }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: React.HTMLInputTypeAttribute | 'textarea'; rows?: number }) {
  return <label className="field"><span>{label}</span>{type === 'textarea' ? <textarea rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} /> : <input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}</label>;
}
function SectionTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return <div className="section-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>;
}
function Empty({ title, text }: { title: string; text: string }) { return <div className="empty-state"><div className="empty-icon"><Sparkles size={23}/></div><b>{title}</b><p>{text}</p></div>; }

export default function App() {
  const [data, setData] = useState<AppData>(readLocal);
  const [page, setPage] = useState('dashboard');
  const [subject, setSubject] = useState<Subject>('Bahasa Melayu');
  const [rph, setRph] = useState<Rph>(newRph());
  const [koko, setKoko] = useState<Koko>(newKoko());
  const [journal, setJournal] = useState<Journal>(newJournal());
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState('');
  const [eventDate, setEventDate] = useState(today());
  const [eventCategory, setEventCategory] = useState('Pengajaran');
  const [eventNote, setEventNote] = useState('');
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState({ gemini: false, groq: false, cloudflare: false });
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [templateCategory, setTemplateCategory] = useState('akademik');
  const [selectedTemplateId, setSelectedTemplateId] = useState('builtin-bm');
  const [selectedKokoTemplateId, setSelectedKokoTemplateId] = useState('builtin-koko');
  const [selectedJournalTemplateId, setSelectedJournalTemplateId] = useState('builtin-journal');
  const [templateName, setTemplateName] = useState('');
  const [templateText, setTemplateText] = useState('');
  const [templateFileName, setTemplateFileName] = useState('');
  const [templateAnalysis, setTemplateAnalysis] = useState<TemplateGuide | null>(null);
  const [newClassName, setNewClassName] = useState('');
  const [newClassSubject, setNewClassSubject] = useState('Bahasa Melayu');
  const [newStudentNames, setNewStudentNames] = useState('');
  const [newAssessmentTitle, setNewAssessmentTitle] = useState('');
  const [newAssessmentSp, setNewAssessmentSp] = useState('');

  const activeClass = data.classes.find(c => c.id === selectedClass) || data.classes[0];
  const activeAssessment = activeClass?.assessments.find(a => a.id === selectedAssessment) || activeClass?.assessments[0];
  const pageTitle = navItems.find(n => n.id === page)?.label || 'Tetapan';
  const sortedEvents = useMemo(() => [...data.events].sort((a, b) => a.date.localeCompare(b.date)), [data.events]);
  const filteredRph = useMemo(() => data.rph.filter(x => `${x.subject} ${x.topic} ${x.year}`.toLowerCase().includes(search.toLowerCase())), [data.rph, search]);

  const commit = (next: AppData) => {
    setData(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (user) saveCloudData(user.uid, next).catch(() => setNotice('Data disimpan pada laptop, tetapi penyegerakan Firebase gagal. Semak sambungan dan Firestore Rules.'));
  };

  useEffect(() => { getAiStatus().then(setAiStatus); }, []);
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, async current => {
      setUser(current);
      if (current) {
        try {
          const cloud = await loadCloudData(current.uid);
          if (cloud) { const next = { ...emptyData, ...cloud } as AppData; setData(next); localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } else { await saveCloudData(current.uid, readLocal()); }
        } catch { setNotice('Tidak dapat memuatkan data Firebase. Data setempat masih tersedia.'); }
      }
    });
  }, []);
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 4200); return () => clearTimeout(timer); } }, [notice]);
  useEffect(() => { if (!selectedClass && data.classes[0]) setSelectedClass(data.classes[0].id); }, [data.classes, selectedClass]);
  useEffect(() => { if (activeClass && !selectedAssessment && activeClass.assessments[0]) setSelectedAssessment(activeClass.assessments[0].id); }, [activeClass, selectedAssessment]);

  const go = (id: string) => { setPage(id); setMobileNav(false); setSearch(''); };
  const updateRph = (key: keyof Rph, value: any) => setRph(prev => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));
  const updateKoko = (key: keyof Koko, value: any) => setKoko(prev => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));
  const updateJournal = (key: keyof Journal, value: string) => setJournal(prev => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));

  const saveRph = () => {
    if (!rph.topic.trim() || !rph.standardLearning.trim()) { setNotice('Isi sekurang-kurangnya Tajuk dan Standard Pembelajaran sebelum menyimpan RPH.'); return; }
    const exists = data.rph.some(x => x.id === rph.id);
    const next = { ...data, rph: exists ? data.rph.map(x => x.id === rph.id ? rph : x) : [rph, ...data.rph] };
    commit(next); setNotice('RPH akademik berjaya disimpan.');
  };
  const editRph = (item: Rph) => { setRph(item); setSubject(item.subject); go('academic'); };
  const saveKoko = () => {
    if (!koko.topic.trim()) { setNotice('Isi tajuk aktiviti kokurikulum dahulu.'); return; }
    const exists = data.koko.some(x => x.id === koko.id);
    commit({ ...data, koko: exists ? data.koko.map(x => x.id === koko.id ? koko : x) : [koko, ...data.koko] });
    setNotice('RPH kokurikulum berjaya disimpan.');
  };
  const saveJournal = () => {
    if (!journal.week.trim() || !journal.title.trim()) { setNotice('Isi minggu praktikum dan tajuk jurnal dahulu.'); return; }
    const exists = data.journals.some(x => x.id === journal.id);
    commit({ ...data, journals: exists ? data.journals.map(x => x.id === journal.id ? journal : x) : [journal, ...data.journals] });
    setNotice('Jurnal berjaya disimpan.');
  };

  const runRphAi = async (fillOnlyEmpty = false) => {
    if (!rph.standardLearning.trim() || !rph.objectives.trim()) { setNotice('Masukkan SP dan objektif pembelajaran sebelum meminta AI mencadangkan aktiviti.'); return; }
    setBusy(true);
    try {
      const result: any = await askAI(fillOnlyEmpty ? 'suggest-activities' : 'generate-rph', { subject: rph.subject, year: rph.year, topic: rph.topic, standardContent: rph.standardContent, standardLearning: rph.standardLearning, objectives: rph.objectives, duration: `${rph.startTime} – ${rph.endTime}`, steps: rph.steps, fillOnlyEmpty, templateGuide: data.templates.find(t => t.id === selectedTemplateId) || null });
      setRph(prev => {
        const generated = Array.isArray(result.steps) ? result.steps as Step[] : [];
        const mergedSteps = fillOnlyEmpty
          ? prev.steps.map((step, index) => {
              const suggestion = generated.find(item => item.phase === step.phase) || generated[index];
              if (!suggestion) return step;
              return { ...step, content: step.content || suggestion.content || '', activity: step.activity || suggestion.activity || '', notes: step.notes || suggestion.notes || '', illustration: step.illustration || suggestion.illustration || '' };
            })
          : (generated.length ? generated : prev.steps);
        return { ...prev, objectives: result.objectives || prev.objectives, steps: mergedSteps, languageSystem: result.languageSystem || prev.languageSystem, curriculum: result.curriculum || prev.curriculum, strategies: result.strategies || prev.strategies, priorKnowledge: result.priorKnowledge || prev.priorKnowledge };
      });
      setNotice('Cadangan AI berjaya dijana. Semak dan ubah suai sebelum simpan.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'AI tidak dapat menjana aktiviti.'); }
    finally { setBusy(false); }
  };
  const runKokoAi = async () => {
    if (!koko.topic.trim()) { setNotice('Masukkan tajuk aktiviti kokurikulum dahulu.'); return; }
    setBusy(true);
    try { const result: any = await askAI('generate-koko', { ...koko, templateGuide: data.templates.find(t => t.id === selectedKokoTemplateId) || null }); setKoko(prev => ({ ...prev, ...result })); setNotice('Cadangan RPH kokurikulum berjaya dijana.'); }
    catch (e) { setNotice(e instanceof Error ? e.message : 'AI tidak dapat menjana aktiviti.'); }
    finally { setBusy(false); }
  };
  const runJournalAi = async () => {
    if (!journal.issue.trim()) { setNotice('Isi isu yang difokuskan dahulu.'); return; }
    setBusy(true);
    try { const result: any = await askAI('generate-journal', { ...journal, templateGuide: data.templates.find(t => t.id === selectedJournalTemplateId) || null }); setJournal(prev => ({ ...prev, ...result })); setNotice('Cadangan jurnal berjaya dijana. Semak kandungan dan rujukan.'); }
    catch (e) { setNotice(e instanceof Error ? e.message : 'AI tidak dapat menjana jurnal.'); }
    finally { setBusy(false); }
  };

  const extractFileText = async (file: File) => {
    const buffer = await file.arrayBuffer();
    if (file.name.toLowerCase().endsWith('.docx')) {
      const result = await mammoth.extractRawText({ arrayBuffer: buffer });
      return result.value;
    }
    if (file.name.toLowerCase().endsWith('.pdf')) {
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
      const pages: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i); const content = await page.getTextContent();
        pages.push((content.items as any[]).map(item => item.str || '').join(' '));
      }
      return pages.join('\n\n');
    }
    return await file.text();
  };
  const analyzeTemplate = async (file?: File) => {
    setBusy(true);
    try {
      let text = templateText;
      if (file) { text = await extractFileText(file); setTemplateFileName(file.name); setTemplateText(text); }
      if (!text.trim()) throw new Error('Pilih fail PDF/DOCX atau tampal teks template dahulu.');
      const result: any = await askAI('analyze-template', { text, category: templateCategory });
      const guide: TemplateGuide = { id: makeId(), name: templateName || result.name || file?.name || 'Template Saya', category: result.category || templateCategory, orientation: result.orientation || 'portrait', sections: result.sections || [], tables: result.tables || [], instructions: result.instructions || '', extractedText: text.slice(0, 30000) };
      setTemplateAnalysis(guide); setNotice('AI selesai menganalisis struktur template. Semak analisis sebelum menyimpan.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Analisis template gagal.'); }
    finally { setBusy(false); }
  };
  const saveTemplate = () => {
    if (!templateAnalysis) return;
    commit({ ...data, templates: [templateAnalysis, ...data.templates.filter(t => t.id !== templateAnalysis.id)] });
    setNotice('Panduan template disimpan.'); setTemplateAnalysis(null); setTemplateText(''); setTemplateFileName(''); setTemplateName('');
  };

  const addEvent = () => {
    if (!eventDate || !eventNote.trim()) { setNotice('Pilih tarikh dan masukkan catatan aktiviti.'); return; }
    const event: CalendarEvent = { id: makeId(), date: eventDate, category: eventCategory, note: eventNote.trim(), createdAt: new Date().toISOString() };
    commit({ ...data, events: [...data.events, event] }); setEventNote(''); setNotice('Aktiviti kalendar disimpan mengikut tarikh.');
  };
  const deleteEvent = (id: string) => commit({ ...data, events: data.events.filter(e => e.id !== id) });

  const createClass = () => {
    if (!newClassName.trim()) { setNotice('Masukkan nama kelas.'); return; }
    const names = newStudentNames.split('\n').map(s => s.trim()).filter(Boolean);
    const klass: PbdClass = { id: makeId(), name: newClassName.trim(), subject: newClassSubject, year: newClassName.trim().split(' ')[0], students: names.map(name => ({ id: makeId(), name })), assessments: [], updatedAt: new Date().toISOString() };
    commit({ ...data, classes: [...data.classes, klass] }); setSelectedClass(klass.id); setNewClassName(''); setNewStudentNames(''); setNotice('Kelas baharu berjaya ditambah. Kelas sedia ada dikekalkan.');
  };
  const addStudents = (classId: string) => {
    const names = newStudentNames.split('\n').map(s => s.trim()).filter(Boolean);
    if (!names.length) return;
    commit({ ...data, classes: data.classes.map(c => c.id === classId ? { ...c, students: [...c.students, ...names.map(name => ({ id: makeId(), name }))], updatedAt: new Date().toISOString() } : c) });
    setNewStudentNames(''); setNotice('Nama murid ditambah ke kelas sedia ada.');
  };
  const addAssessment = () => {
    if (!activeClass || !newAssessmentSp.trim()) { setNotice('Pilih kelas dan masukkan Standard Pembelajaran.'); return; }
    const assessment: PbdAssessment = { id: makeId(), title: newAssessmentTitle.trim() || newAssessmentSp.trim(), sp: newAssessmentSp.trim(), records: {} };
    const next = { ...data, classes: data.classes.map(c => c.id === activeClass.id ? { ...c, assessments: [...c.assessments, assessment], updatedAt: new Date().toISOString() } : c) };
    commit(next); setSelectedAssessment(assessment.id); setNewAssessmentSp(''); setNewAssessmentTitle(''); setNotice('SP / tajuk pentaksiran ditambah. Rekod lama tidak dipadam.');
  };
  const setTp = (studentId: string, tp: number) => {
    if (!activeClass || !activeAssessment) return;
    const nextClasses = data.classes.map(c => c.id === activeClass.id ? { ...c, assessments: c.assessments.map(a => a.id === activeAssessment.id ? { ...a, records: { ...a.records, [studentId]: a.records[studentId] === tp ? null : tp } } : a), updatedAt: new Date().toISOString() } : c);
    commit({ ...data, classes: nextClasses });
  };

  const signIn = async () => {
    if (!auth) { setNotice('Konfigurasi Firebase belum dimasukkan dalam .env.'); return; }
    try { if (isSignup) await createUserWithEmailAndPassword(auth, email, password); else await signInWithEmailAndPassword(auth, email, password); setAuthOpen(false); setPassword(''); setNotice('Akaun Firebase berjaya disambungkan.'); }
    catch (e: any) { setNotice(e.message || 'Log masuk gagal.'); }
  };
  const logout = async () => { if (auth) await signOut(auth); setUser(null); setNotice('Anda telah log keluar. Data setempat kekal pada laptop ini.'); };
  const backup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `RPH-Smart-Backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try { const restored = { ...emptyData, ...JSON.parse(await file.text()) } as AppData; commit(restored); setNotice('Backup berjaya dipulihkan.'); }
    catch { setNotice('Fail backup tidak sah.'); }
  };

  const renderDashboard = () => {
    const progress = Math.min(100, Math.round((data.rph.length + data.koko.length + data.journals.length) / 30 * 100));
    const monthEvents = sortedEvents.filter(e => e.date.slice(0, 7) === `${year}-${String(month + 1).padStart(2, '0')}`);
    const nextEvents = sortedEvents.filter(e => e.date >= today()).slice(0, 4);
    const stats = [
      { label: 'RPH Akademik', value: data.rph.length, sub: 'Dokumen pengajaran', tone: 'blue', icon: BookOpen, action: 'academic' },
      { label: 'RPH Kokurikulum', value: data.koko.length, sub: 'Rancangan aktiviti', tone: 'peach', icon: Users, action: 'koko' },
      { label: 'Jurnal', value: data.journals.length, sub: 'Entri mingguan', tone: 'pink', icon: NotebookPen, action: 'journal' },
      { label: 'Rekod PBD', value: data.classes.length, sub: 'Kelas aktif', tone: 'mint', icon: ClipboardList, action: 'pbd' },
      { label: 'Kalendar', value: data.events.length, sub: 'Aktiviti direkod', tone: 'yellow', icon: CalendarDays, action: 'calendar' },
    ];
    return <>
      <div className="welcome-hero">
        <div className="hero-copy"><div className="eyebrow">YOUR PRACTICUM SPACE <Sparkles size={14}/></div><h2>Selamat datang ke<br/><em>RPH Smart</em> <Heart size={24} className="heart-icon"/></h2><p>Semua urusan praktikum anda, tersusun di satu tempat.</p><div className="hero-pills"><span><CheckCircle2 size={14}/> Rancang</span><span><BookOpen size={14}/> Mengajar</span><span><Target size={14}/> Refleksi</span></div></div>
        <div className="hero-art"><div className="art-sun"/><div className="art-book book-one"/><div className="art-book book-two"/><div className="art-laptop"><GraduationCap size={34}/><b>RPH Smart</b></div><div className="art-plant">✿</div><div className="art-flower">✿</div></div>
        <div className="hero-progress"><div className="progress-ring" style={{ '--progress': `${progress}%` } as React.CSSProperties}><b>{progress}%</b></div><div><b>Kemajuan praktikum</b><span>{progress}% berdasarkan dokumen yang disimpan</span><small><Sparkles size={13}/> Teruskan momentum anda</small></div></div>
      </div>
      <div className="stats-grid">{stats.map(s => <button className={`stat-card ${s.tone}`} key={s.label} onClick={() => go(s.action)}><div className="stat-top"><span>{s.label}</span><s.icon size={23}/></div><strong>{s.value.toString().padStart(2, '0')}</strong><div className="stat-bottom"><small>{s.sub}</small><span className="round-arrow"><ArrowRight size={15}/></span></div></button>)}</div>
      <div className="quick-panel"><div className="quick-title"><Zap size={21}/><b>Quick Access</b></div><button onClick={() => { setRph(newRph('Bahasa Melayu')); setSubject('Bahasa Melayu'); go('academic'); }}>＋ RPH Akademik</button><button onClick={() => { setKoko(newKoko()); go('koko'); }}>＋ RPH Kokurikulum</button><button onClick={() => { setJournal(newJournal()); go('journal'); }}>＋ Jurnal</button><button onClick={() => go('pbd')}>＋ Rekod PBD</button><button onClick={() => go('calendar')}>＋ Aktiviti Kalendar</button></div>
      <div className="dashboard-columns"><div className="panel activity-panel"><div className="panel-heading"><div><span className="panel-icon lavender"><Activity size={19}/></span><div><h3>Aktiviti Terkini</h3><p>Aktiviti akan datang & terkini anda.</p></div></div><button className="text-button" onClick={() => go('calendar')}>Lihat semua <ArrowRight size={14}/></button></div>{nextEvents.length ? <div className="activity-list">{nextEvents.map(e => <div className="activity-row" key={e.id}><div className={`date-tile ${categoryColors[e.category] || 'blue'}`}><b>{new Date(`${e.date}T12:00:00`).getDate()}</b><small>{new Date(`${e.date}T12:00:00`).toLocaleDateString('ms-MY', { month: 'short' })}</small></div><div className="activity-copy"><b>{e.note}</b><small>{new Date(`${e.date}T12:00:00`).toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small></div><span className={`tag ${categoryColors[e.category] || 'blue'}`}>{e.category}</span></div>)}</div> : <Empty title="Belum ada aktiviti" text="Tambah catatan pada kalendar untuk melihat aktiviti di sini."/>}</div>
        <div className="panel mini-calendar"><div className="panel-heading"><div><span className="panel-icon peach"><CalendarDays size={19}/></span><div><h3>Kalendar</h3><p>{new Date(year, month).toLocaleDateString('ms-MY', { month: 'long', year: 'numeric' })}</p></div></div><div className="month-actions"><button onClick={() => { const d = new Date(year, month - 1); setMonth(d.getMonth()); setYear(d.getFullYear()); }}><ChevronLeft size={16}/></button><button onClick={() => { const d = new Date(year, month + 1); setMonth(d.getMonth()); setYear(d.getFullYear()); }}><ChevronRight size={16}/></button></div></div><CalendarGrid year={year} month={month} events={monthEvents} onPick={date => { setEventDate(date); go('calendar'); }}/><div className="calendar-legend"><span><i className="dot blue"/> Pengajaran</span><span><i className="dot purple"/> Mesyuarat</span><span><i className="dot peach"/> Sekolah</span></div></div>
        <div className="panel recent-panel"><div className="panel-heading"><div><span className="panel-icon blue"><FileText size={19}/></span><div><h3>Dokumen Terkini</h3><p>RPH dan jurnal yang disimpan baru-baru ini.</p></div></div><button className="text-button" onClick={() => go('academic')}>Lihat semua <ArrowRight size={14}/></button></div>{[...data.rph.map(x => ({ id: x.id, title: `RPH ${x.subject} – ${x.topic}`, date: x.updatedAt, tag: x.subject === 'Bahasa Melayu' ? 'BM' : 'PSV', action: () => editRph(x) })), ...data.koko.map(x => ({ id: x.id, title: `RPH Kokurikulum – ${x.topic}`, date: x.updatedAt, tag: 'Koko', action: () => { setKoko(x); go('koko'); } })), ...data.journals.map(x => ({ id: x.id, title: `Jurnal Minggu ${x.week} – ${x.title}`, date: x.updatedAt, tag: 'Jurnal', action: () => { setJournal(x); go('journal'); } }))].sort((a,b) => b.date.localeCompare(a.date)).slice(0,4).map(x => <button className="doc-row" key={x.id} onClick={x.action}><FileText size={17}/><span><b>{x.title}</b><small>Dikemas kini {new Date(x.date).toLocaleDateString('ms-MY')}</small></span><em>{x.tag}</em><ArrowRight size={14}/></button>)}</div>
        <div className="panel tip-panel"><div className="tip-illustration"><BookOpen size={38}/><Sparkles size={17}/></div><div><h3><Heart size={16}/> Tip Praktikum</h3><p>Lengkapkan RPH, kemas kini PBD dan catat refleksi jurnal secara konsisten untuk praktikum yang lebih tersusun.</p></div></div>
      </div>
    </>;
  };

  const renderAcademic = () => <>
    <SectionTitle eyebrow="PERANCANGAN PENGAJARAN" title="RPH Akademik" description="Bina RPH Bahasa Melayu atau Pendidikan Seni Visual mengikut struktur template asal." action={<button className="btn primary" onClick={() => { setRph(newRph(subject)); setSelectedTemplateId(subject==='Bahasa Melayu'?'builtin-bm':'builtin-psv'); }}><Plus size={16}/> RPH Baharu</button>}/>
    <div className="module-tabs"><button className={subject === 'Bahasa Melayu' ? 'active' : ''} onClick={() => { setSubject('Bahasa Melayu'); setSelectedTemplateId('builtin-bm'); setRph(newRph('Bahasa Melayu')); }}><BookOpen size={16}/> Bahasa Melayu</button><button className={subject === 'Pendidikan Seni Visual' ? 'active' : ''} onClick={() => { setSubject('Pendidikan Seni Visual'); setSelectedTemplateId('builtin-psv'); setRph(newRph('Pendidikan Seni Visual')); }}><Palette size={16}/> Pendidikan Seni Visual</button><button onClick={() => { setTemplateCategory('akademik'); setPage('templates'); }}><Upload size={16}/> Template & Analisis AI</button></div>
    <div className="editor-layout"><div className="editor-form">
      <div className="panel template-select-panel"><div className="panel-heading"><div><span className="panel-icon lavender"><FileText size={18}/></span><div><h3>Template RPH</h3><p>Pilih panduan format yang telah dianalisis atau gunakan format contoh asal.</p></div></div></div><label className="field"><span>Template panduan</span><select value={selectedTemplateId} onChange={e=>setSelectedTemplateId(e.target.value)}><option value="">Format contoh {subject==='Bahasa Melayu'?'BM bernombor':'PSV landskap'}</option>{data.templates.filter(t=>t.category==='akademik').map(t=><option value={t.id} key={t.id}>{t.name} · {t.orientation}</option>)}</select></label><button className="text-button" onClick={()=>{setTemplateCategory('akademik');go('templates')}}><Upload size={14}/> Muat naik / analisis template lain</button></div>
      <div className="panel"><div className="panel-heading"><div><span className="panel-icon blue"><FileText size={18}/></span><div><h3>Maklumat Am RPH</h3><p>Format {subject === 'Bahasa Melayu' ? 'berpenomboran (1–18)' : 'jadual landskap PSV'}.</p></div></div><span className="tag blue">{subject === 'Bahasa Melayu' ? 'Portrait' : 'Landscape'}</span></div>
        <div className="form-grid two"><Field label="Tahun" value={rph.year} onChange={v=>updateRph('year',v)} placeholder="Contoh: Tahun 5"/><Field label="Kelas" value={rph.className} onChange={v=>updateRph('className',v)} placeholder="Contoh: 5 Setia"/><Field label="Bilangan murid" value={rph.pupils} onChange={v=>updateRph('pupils',v)} placeholder="25 orang"/><Field label="Tidak hadir" value={rph.absent} onChange={v=>updateRph('absent',v)} placeholder="Nama murid (jika ada)"/><Field label="Tarikh" type="date" value={rph.date} onChange={v=>{updateRph('date',v);updateRph('day',dayName(v));}}/><Field label="Hari" value={rph.day} onChange={v=>updateRph('day',v)}/><Field label="Masa mula" value={rph.startTime} onChange={v=>updateRph('startTime',v)}/><Field label="Masa tamat" value={rph.endTime} onChange={v=>updateRph('endTime',v)}/>
        {subject === 'Bahasa Melayu' ? <><Field label="Tema" value={rph.theme} onChange={v=>updateRph('theme',v)}/><Field label="Tajuk" value={rph.topic} onChange={v=>updateRph('topic',v)}/><Field label="Kemahiran fokus" value={rph.focus} onChange={v=>updateRph('focus',v)}/></> : <><Field label="Bidang" value={rph.field} onChange={v=>updateRph('field',v)}/><Field label="Unit" value={rph.unit} onChange={v=>updateRph('unit',v)}/><Field label="Aktiviti" value={rph.activity} onChange={v=>updateRph('activity',v)}/><Field label="Tajuk" value={rph.topic} onChange={v=>updateRph('topic',v)}/></>}
        <Field label="Standard Kandungan" value={rph.standardContent} onChange={v=>updateRph('standardContent',v)} type="textarea"/><Field label="Standard Pembelajaran" value={rph.standardLearning} onChange={v=>updateRph('standardLearning',v)} type="textarea"/><Field label="Objektif Pembelajaran" value={rph.objectives} onChange={v=>updateRph('objectives',v)} type="textarea" rows={4}/>
      </div></div>
      {subject === 'Bahasa Melayu' && <div className="panel"><h3>Maklumat Pedagogi</h3><Field label="13. Sistem Bahasa" value={rph.languageSystem} onChange={v=>updateRph('languageSystem',v)} type="textarea"/><Field label="14. Pengisian Kurikulum / EMK" value={rph.curriculum} onChange={v=>updateRph('curriculum',v)} type="textarea"/><Field label="15. Strategi Pengajaran dan Pembelajaran" value={rph.strategies} onChange={v=>updateRph('strategies',v)} type="textarea"/><Field label="17. Pengetahuan Sedia Ada" value={rph.priorKnowledge} onChange={v=>updateRph('priorKnowledge',v)} type="textarea"/></div>}
      {subject === 'Bahasa Melayu' && <div className="panel"><div className="panel-heading"><h3>16. Bahan Bantu Mengajar</h3><button className="btn small secondary" onClick={()=>updateRph('aids',[...rph.aids,{item:'',quantity:''}])}><Plus size={14}/> Tambah item</button></div>{rph.aids.map((a,i)=><div className="form-grid two aid-row" key={i}><Field label={`Perkara ${i+1}`} value={a.item} onChange={v=>updateRph('aids',rph.aids.map((x,j)=>j===i?{...x,item:v}:x))}/><div className="inline-field"><Field label="Kuantiti" value={a.quantity} onChange={v=>updateRph('aids',rph.aids.map((x,j)=>j===i?{...x,quantity:v}:x))}/><button className="icon-btn danger" onClick={()=>updateRph('aids',rph.aids.filter((_,j)=>j!==i))}><Trash2 size={15}/></button></div></div>)}</div>}
      <div className="panel"><div className="panel-heading"><div><span className="panel-icon lavender"><WandSparkles size={18}/></span><div><h3>{subject === 'Bahasa Melayu' ? '18. Jadual Langkah PdP' : 'Langkah / Masa – Cadangan Pelaksanaan PdP'}</h3><p>Isi aktiviti sendiri atau minta AI melengkapkan langkah yang kosong.</p></div></div></div><div className="ai-actions"><button className="btn ai" disabled={busy} onClick={()=>runRphAi(false)}><Sparkles size={16}/>{busy?'Sedang menjana…':'AI jana semua aktiviti'}</button><button className="btn secondary" disabled={busy} onClick={()=>runRphAi(true)}><WandSparkles size={16}/> Cadangkan ruang kosong sahaja</button></div>
        {rph.steps.map((s,i)=><div className="step-card" key={i}><div className="step-head"><b>{s.phase}</b><span>{s.time}</span><button className="icon-btn danger" onClick={()=>updateRph('steps',rph.steps.filter((_,j)=>j!==i))}><Trash2 size={14}/></button></div><div className="form-grid two"><Field label="Fasa / langkah" value={s.phase} onChange={v=>updateRph('steps',rph.steps.map((x,j)=>j===i?{...x,phase:v}:x))}/><Field label="Masa" value={s.time} onChange={v=>updateRph('steps',rph.steps.map((x,j)=>j===i?{...x,time:v}:x))}/><Field label="Isi pelajaran" value={s.content} onChange={v=>updateRph('steps',rph.steps.map((x,j)=>j===i?{...x,content:v}:x))} type="textarea"/><Field label="Aktiviti PdP (guru & murid)" value={s.activity} onChange={v=>updateRph('steps',rph.steps.map((x,j)=>j===i?{...x,activity:v}:x))} type="textarea"/><Field label="Catatan (BBM, KP, KB, Teknik, Nilai, PAK21, PBD...)" value={s.notes} onChange={v=>updateRph('steps',rph.steps.map((x,j)=>j===i?{...x,notes:v}:x))} type="textarea" rows={4}/>{subject==='Pendidikan Seni Visual'&&<Field label="Ilustrasi / pautan bahan visual" value={s.illustration||''} onChange={v=>updateRph('steps',rph.steps.map((x,j)=>j===i?{...x,illustration:v}:x))}/>}</div></div>)}<button className="btn secondary" onClick={()=>updateRph('steps',[...rph.steps,{phase:`Langkah ${rph.steps.length}`,time:'10 minit',content:'',activity:'',notes:''}])}><Plus size={15}/> Tambah langkah</button>
      </div>
      <div className="panel"><h3>Refleksi dan Ulasan</h3><Field label="Refleksi" value={rph.reflection} onChange={v=>updateRph('reflection',v)} type="textarea" placeholder="*/ * mencapai objektif dan ..."/><div className="form-grid two"><Field label="Kekuatan" value={rph.strengths} onChange={v=>updateRph('strengths',v)} type="textarea"/><Field label="Kelemahan" value={rph.weaknesses} onChange={v=>updateRph('weaknesses',v)} type="textarea"/><Field label="Cadangan Penambahbaikan" value={rph.improvements} onChange={v=>updateRph('improvements',v)} type="textarea"/><Field label="Ulasan Guru Pembimbing / Pensyarah Penyelia" value={rph.supervisor} onChange={v=>updateRph('supervisor',v)} type="textarea"/></div></div>
      <div className="form-footer"><button className="btn primary" onClick={saveRph}><Check size={16}/> Simpan RPH</button><button className="btn secondary" onClick={()=>exportRphWord(rph)}><ArrowDownToLine size={16}/> Eksport Word</button><button className="btn secondary" onClick={()=>window.print()}>Cetak / PDF</button></div>
    </div><div className="preview-sticky"><div className="preview-toolbar"><b>Pratonton Dokumen</b><span className="tag blue">{subject==='Bahasa Melayu'?'Portrait':'Landscape'}</span></div><RphPreview rph={rph}/></div></div>
    <div className="panel saved-docs"><div className="panel-heading"><div><h3>RPH Tersimpan</h3><p>Dokumen boleh dibuka semula, dikemas kini atau dieksport.</p></div><span className="count-pill">{filteredRph.length} dokumen</span></div>{filteredRph.length ? filteredRph.slice(0,8).map(item=><div className="saved-row" key={item.id}><div className="file-badge"><FileText size={17}/></div><div><b>{item.subject} – {item.topic}</b><small>{item.year} · {item.date}</small></div><button className="btn small secondary" onClick={()=>editRph(item)}>Buka</button><button className="icon-btn danger" onClick={()=>commit({...data,rph:data.rph.filter(x=>x.id!==item.id)})}><Trash2 size={15}/></button></div>) : <Empty title="Belum ada RPH disimpan" text="RPH yang disimpan akan muncul di sini."/>}</div>
  </>;

  const renderKoko = () => <>
    <SectionTitle eyebrow="AKTIVITI KOKURIKULUM" title="RPH Kokurikulum" description="Modul khusus untuk merancang aktiviti unit beruniform, kelab dan persatuan, serta sukan dan permainan." action={<button className="btn primary" onClick={()=>setKoko(newKoko())}><Plus size={16}/> RPH Baharu</button>}/>
    <div className="editor-layout"><div className="editor-form"><div className="panel template-select-panel"><div className="panel-heading"><div><span className="panel-icon lavender"><FileText size={18}/></span><div><h3>Template Kokurikulum</h3><p>Pilih template landskap atau analisis template sendiri.</p></div></div></div><label className="field"><span>Template panduan</span><select value={selectedKokoTemplateId} onChange={e=>setSelectedKokoTemplateId(e.target.value)}>{data.templates.filter(t=>t.category==='kokurikulum').map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label><button className="text-button" onClick={()=>{setTemplateCategory('kokurikulum');go('templates')}}><Upload size={14}/> Muat naik template koko</button></div><div className="panel"><h3>Maklumat Aktiviti</h3><div className="form-grid two"><label className="field"><span>Jenis kokurikulum</span><select value={koko.type} onChange={e=>updateKoko('type',e.target.value)}><option>Unit Beruniform</option><option>Kelab dan Persatuan</option><option>Sukan dan Permainan</option></select></label><Field label="Nama unit / pasukan" value={koko.unit} onChange={v=>updateKoko('unit',v)}/><Field label="Kelas / kumpulan" value={koko.className} onChange={v=>updateKoko('className',v)}/><Field label="Bilangan murid" value={koko.pupils} onChange={v=>updateKoko('pupils',v)}/><Field label="Tarikh" type="date" value={koko.date} onChange={v=>updateKoko('date',v)}/><Field label="Masa" value={koko.time} onChange={v=>updateKoko('time',v)}/><Field label="Tempat" value={koko.place} onChange={v=>updateKoko('place',v)}/><Field label="Tajuk" value={koko.topic} onChange={v=>updateKoko('topic',v)}/></div><Field label="Objektif pembelajaran / aktiviti" value={koko.objectives} onChange={v=>updateKoko('objectives',v)} type="textarea"/><div className="form-grid two"><Field label="Pengetahuan sedia ada" value={koko.priorKnowledge} onChange={v=>updateKoko('priorKnowledge',v)} type="textarea"/><Field label="Kemahiran insaniah" value={koko.softSkills} onChange={v=>updateKoko('softSkills',v)} type="textarea"/><Field label="Nilai" value={koko.values} onChange={v=>updateKoko('values',v)} type="textarea"/><Field label="Bahan bantu mengajar" value={koko.aids} onChange={v=>updateKoko('aids',v)} type="textarea"/></div></div>
      <div className="panel"><div className="panel-heading"><h3>Langkah Aktiviti</h3><button className="btn small ai" disabled={busy} onClick={runKokoAi}><Sparkles size={15}/>{busy?'Menjana…':'Jana dengan AI'}</button></div>{koko.steps.map((s,i)=><div className="step-card" key={i}><div className="step-head"><b>{s.phase}</b><span>{s.time}</span></div><div className="form-grid two"><Field label="Fasa" value={s.phase} onChange={v=>updateKoko('steps',koko.steps.map((x,j)=>j===i?{...x,phase:v}:x))}/><Field label="Masa" value={s.time} onChange={v=>updateKoko('steps',koko.steps.map((x,j)=>j===i?{...x,time:v}:x))}/><Field label="Isi pelajaran" value={s.content} onChange={v=>updateKoko('steps',koko.steps.map((x,j)=>j===i?{...x,content:v}:x))} type="textarea"/><Field label="Aktiviti PdP" value={s.activity} onChange={v=>updateKoko('steps',koko.steps.map((x,j)=>j===i?{...x,activity:v}:x))} type="textarea"/><Field label="Catatan (BBM, nilai, KP, EMK...)" value={s.notes} onChange={v=>updateKoko('steps',koko.steps.map((x,j)=>j===i?{...x,notes:v}:x))} type="textarea"/></div></div>)}<button className="btn secondary" onClick={()=>updateKoko('steps',[...koko.steps,{phase:'Langkah baharu',time:'10 minit',content:'',activity:'',notes:''}])}><Plus size={15}/> Tambah langkah</button></div>
      <div className="panel"><h3>Refleksi dan Ulasan</h3><Field label="Refleksi pelajar" value={koko.reflection} onChange={v=>updateKoko('reflection',v)} type="textarea"/><Field label="Ulasan pensyarah penyelia / guru pembimbing" value={koko.supervisor} onChange={v=>updateKoko('supervisor',v)} type="textarea"/></div><div className="form-footer"><button className="btn primary" onClick={saveKoko}><Check size={16}/> Simpan RPH Koko</button><button className="btn secondary" onClick={()=>exportKokoWord(koko)}><ArrowDownToLine size={16}/> Eksport Word</button><button className="btn secondary" onClick={()=>window.print()}>Cetak / PDF</button></div></div><div className="preview-sticky"><div className="preview-toolbar"><b>Pratonton RPH Kokurikulum</b><span className="tag peach">Landscape</span></div><KokoPreview item={koko}/></div></div>
    <div className="panel saved-docs"><h3>RPH Kokurikulum Tersimpan</h3>{data.koko.length ? data.koko.map(item=><div className="saved-row" key={item.id}><div className="file-badge peach"><Users size={17}/></div><div><b>{item.unit} – {item.topic}</b><small>{item.type} · {item.date}</small></div><button className="btn small secondary" onClick={()=>setKoko(item)}>Buka</button><button className="icon-btn danger" onClick={()=>commit({...data,koko:data.koko.filter(x=>x.id!==item.id)})}><Trash2 size={15}/></button></div>) : <Empty title="Belum ada RPH kokurikulum" text="Rancangan aktiviti yang disimpan akan disenaraikan di sini."/>}</div>
  </>;

  const renderJournal = () => <>
    <SectionTitle eyebrow="REFLEKSI PROFESIONAL" title="Jurnal Praktikum" description="Dokumentasikan isu, analisis, kajian lampau dan tindakan susulan sepanjang praktikum." action={<button className="btn primary" onClick={()=>setJournal(newJournal())}><Plus size={16}/> Jurnal Baharu</button>}/>
    <div className="editor-layout"><div className="editor-form"><div className="panel template-select-panel"><div className="panel-heading"><div><span className="panel-icon lavender"><FileText size={18}/></span><div><h3>Template Jurnal</h3><p>Gunakan format jurnal mingguan atau template sendiri.</p></div></div></div><label className="field"><span>Template panduan</span><select value={selectedJournalTemplateId} onChange={e=>setSelectedJournalTemplateId(e.target.value)}>{data.templates.filter(t=>t.category==='jurnal').map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label><button className="text-button" onClick={()=>{setTemplateCategory('jurnal');go('templates')}}><Upload size={14}/> Muat naik template jurnal</button></div><div className="panel"><div className="panel-heading"><div><span className="panel-icon pink"><NotebookPen size={18}/></span><div><h3>Jurnal Reflektif Mingguan</h3><p>Struktur berdasarkan contoh jurnal praktikum yang diberikan.</p></div></div><button className="btn ai small" disabled={busy} onClick={runJournalAi}><Sparkles size={15}/>{busy?'Menjana…':'Bantu dengan AI'}</button></div><div className="form-grid two"><Field label="Minggu praktikum" value={journal.week} onChange={v=>updateJournal('week',v)} placeholder="Contoh: 2"/><Field label="Tarikh" type="date" value={journal.date} onChange={v=>updateJournal('date',v)}/><Field label="Tajuk jurnal" value={journal.title} onChange={v=>updateJournal('title',v)}/><Field label="Tempoh masa penyelesaian" value={journal.duration} onChange={v=>updateJournal('duration',v)}/></div><Field label="1. Isu yang difokuskan" value={journal.issue} onChange={v=>updateJournal('issue',v)} type="textarea" rows={4}/><Field label="2. Analisis isu yang difokuskan (punca dan kesan)" value={journal.analysis} onChange={v=>updateJournal('analysis',v)} type="textarea" rows={5}/><Field label="3. Kajian lampau (Literature Review) terhadap isu" value={journal.literature} onChange={v=>updateJournal('literature',v)} type="textarea" rows={5}/><Field label="4. Cadangan dan idea penyelesaian masalah" value={journal.solution} onChange={v=>updateJournal('solution',v)} type="textarea" rows={5}/><Field label="6. Tindakan susulan" value={journal.followUp} onChange={v=>updateJournal('followUp',v)} type="textarea" rows={4}/><Field label="7. Tarikh tindakan susulan dilaksanakan" type="date" value={journal.followUpDate} onChange={v=>updateJournal('followUpDate',v)}/><Field label="8. Keberkesanan langkah yang dicadangkan" value={journal.effectiveness} onChange={v=>updateJournal('effectiveness',v)} type="textarea" rows={4}/><Field label="9. Kesimpulan / refleksi" value={journal.conclusion} onChange={v=>updateJournal('conclusion',v)} type="textarea" rows={4}/><Field label="Rujukan" value={journal.references} onChange={v=>updateJournal('references',v)} type="textarea" rows={3}/><div className="form-footer"><button className="btn primary" onClick={saveJournal}><Check size={16}/> Simpan Jurnal</button><button className="btn secondary" onClick={()=>exportJournalWord(journal)}><ArrowDownToLine size={16}/> Eksport Word</button><button className="btn secondary" onClick={()=>window.print()}>Cetak / PDF</button></div></div></div><div className="preview-sticky"><div className="preview-toolbar"><b>Pratonton Jurnal</b><span className="tag pink">Portrait</span></div><JournalPreview item={journal}/></div></div>
    <div className="panel saved-docs"><h3>Jurnal Tersimpan</h3>{data.journals.length ? data.journals.map(item=><div className="saved-row" key={item.id}><div className="file-badge pink"><NotebookPen size={17}/></div><div><b>Minggu {item.week} – {item.title}</b><small>{item.date}</small></div><button className="btn small secondary" onClick={()=>setJournal(item)}>Buka</button><button className="icon-btn danger" onClick={()=>commit({...data,journals:data.journals.filter(x=>x.id!==item.id)})}><Trash2 size={15}/></button></div>) : <Empty title="Belum ada jurnal" text="Jurnal yang disimpan akan muncul di sini."/>}</div>
  </>;

  const renderPbd = () => <>
    <SectionTitle eyebrow="PENTAKSIRAN BILIK DARJAH" title="Rekod Perkembangan Murid" description="Urus kelas, senarai murid, Standard Pembelajaran dan Tahap Penguasaan secara berterusan." action={<button className="btn secondary" onClick={()=>activeClass&&activeAssessment&&exportPbdCsv(activeClass.name,activeClass.subject,activeClass.students,activeClass.assessments)} disabled={!activeClass?.students.length}><ArrowDownToLine size={16}/> Eksport CSV (Format A)</button>}/>
    <div className="pbd-layout"><div className="panel pbd-main"><div className="pbd-controls"><label className="field"><span>Pilih kelas</span><select value={activeClass?.id || ''} onChange={e=>{setSelectedClass(e.target.value);setSelectedAssessment('');}}><option value="">Pilih kelas</option>{data.classes.map(c=><option value={c.id} key={c.id}>{c.name} · {c.subject}</option>)}</select></label><div className="pbd-class-info"><b>{activeClass?.name || 'Belum pilih kelas'}</b><span>{activeClass?.students.length || 0} orang murid</span></div></div>
      {activeClass ? <><div className="assessment-bar"><label className="field"><span>Standard Pembelajaran / Tajuk Pentaksiran</span><select value={activeAssessment?.id || ''} onChange={e=>setSelectedAssessment(e.target.value)}><option value="">Pilih SP</option>{activeClass.assessments.map(a=><option value={a.id} key={a.id}>{a.sp} · {a.title}</option>)}</select></label><div className="form-grid two assessment-add"><Field label="Standard Pembelajaran baharu" value={newAssessmentSp} onChange={setNewAssessmentSp} placeholder="Contoh: 2.1.1"/><Field label="Tajuk pentaksiran" value={newAssessmentTitle} onChange={setNewAssessmentTitle} placeholder="Contoh: Membaca petikan"/><button className="btn small primary" onClick={addAssessment}><Plus size={14}/> Tambah SP</button></div></div>
      {activeAssessment ? <div className="pbd-table-wrap"><table className="pbd-table"><thead><tr><th>Bil.</th><th>Nama Murid</th><th>TP1</th><th>TP2</th><th>TP3</th><th>TP4</th><th>TP5</th><th>TP6</th></tr></thead><tbody>{activeClass.students.map((student,i)=><tr key={student.id}><td>{i+1}</td><td className="student-name">{student.name}</td>{[1,2,3,4,5,6].map(tp=><td key={tp}><button className={`tp-button ${activeAssessment.records[student.id]===tp?'selected tp'+tp:''}`} onClick={()=>setTp(student.id,tp)} aria-label={`${student.name} TP${tp}`}>{activeAssessment.records[student.id]===tp?<Check size={14}/>:`TP${tp}`}</button></td>)}</tr>)}</tbody></table></div> : <Empty title="Tambah Standard Pembelajaran" text="Tambah SP atau tajuk pentaksiran untuk mula merekod TP murid."/>}</> : <Empty title="Belum ada kelas" text="Cipta kelas dan masukkan nama murid untuk mula menggunakan Rekod PBD."/>}
      <div className="note-strip"><AlertCircle size={16}/> Paparan laman web menggunakan butang TP1–TP6 (Format B). Eksport CSV disusun sebagai matriks murid × SP (Format A).</div>
    </div><div className="pbd-side"><div className="panel"><div className="panel-heading"><div><span className="panel-icon mint"><Users size={18}/></span><div><h3>Tambah Kelas</h3><p>Setiap kelas disimpan berasingan.</p></div></div></div><Field label="Nama kelas" value={newClassName} onChange={setNewClassName} placeholder="Contoh: Tahun 4 Arif"/><label className="field"><span>Mata pelajaran</span><select value={newClassSubject} onChange={e=>setNewClassSubject(e.target.value)}><option>Bahasa Melayu</option><option>Pendidikan Seni Visual</option></select></label><Field label="Nama murid (satu nama setiap baris)" value={newStudentNames} onChange={setNewStudentNames} type="textarea" rows={5} placeholder={'Ahmad Danish\nNur Aisyah\nMuhammad Harith'}/><button className="btn primary full" onClick={createClass}><Plus size={15}/> Simpan Kelas Baharu</button></div>
      {activeClass && <div className="panel"><h3>Tambah Murid ke Kelas</h3><Field label="Nama murid (satu nama setiap baris)" value={newStudentNames} onChange={setNewStudentNames} type="textarea" rows={4}/><button className="btn secondary full" onClick={()=>addStudents(activeClass.id)}><Users size={15}/> Tambah Murid</button></div>}
      <div className="panel"><h3>Senarai Kelas</h3>{data.classes.length ? data.classes.map(c=><button className={`class-list-row ${activeClass?.id===c.id?'active':''}`} key={c.id} onClick={()=>{setSelectedClass(c.id);setSelectedAssessment('');}}><span className="class-dot"/><span><b>{c.name}</b><small>{c.students.length} murid · {c.assessments.length} SP</small></span><ChevronRight size={15}/></button>) : <p className="muted">Belum ada kelas disimpan.</p>}</div></div></div>
  </>;

  const renderCalendar = () => {
    const monthEvents = sortedEvents.filter(e => e.date.slice(0,7) === `${year}-${String(month+1).padStart(2,'0')}`);
    return <><SectionTitle eyebrow="PENGURUSAN PRAKTIKUM" title="Kalendar Praktikum" description="Pilih tarikh, tetapkan kategori dan tulis catatan. Aktiviti disusun mengikut tarikh, bukan masa dimasukkan."/><div className="calendar-layout"><div className="panel calendar-large"><div className="panel-heading"><div><span className="panel-icon peach"><CalendarDays size={20}/></span><div><h3>{new Date(year,month).toLocaleDateString('ms-MY',{month:'long',year:'numeric'})}</h3><p>{monthEvents.length} aktiviti bulan ini</p></div></div><div className="month-actions"><button onClick={()=>{const d=new Date(year,month-1);setMonth(d.getMonth());setYear(d.getFullYear());}}><ChevronLeft/></button><button onClick={()=>{const d=new Date(year,month+1);setMonth(d.getMonth());setYear(d.getFullYear());}}><ChevronRight/></button></div></div><CalendarGrid year={year} month={month} events={monthEvents} onPick={setEventDate} large/><div className="calendar-legend"><span><i className="dot blue"/> Pengajaran</span><span><i className="dot peach"/> Aktiviti Sekolah</span><span><i className="dot pink"/> Kokurikulum</span><span><i className="dot purple"/> Mesyuarat</span><span><i className="dot mint"/> Peribadi</span></div></div><div className="calendar-side"><div className="panel"><div className="panel-heading"><div><span className="panel-icon pink"><Plus size={19}/></span><div><h3>Tambah Aktiviti</h3><p>Rekod peristiwa mengikut tarikh sebenar.</p></div></div></div><Field label="Tarikh aktiviti" type="date" value={eventDate} onChange={setEventDate}/><label className="field"><span>Kategori</span><select value={eventCategory} onChange={e=>setEventCategory(e.target.value)}>{Object.keys(categoryColors).map(c=><option key={c}>{c}</option>)}</select></label><Field label="Catatan aktiviti" value={eventNote} onChange={setEventNote} type="textarea" rows={4} placeholder="Contoh: Sambutan Hari Raya sekolah"/><button className="btn primary full" onClick={addEvent}><Plus size={15}/> Simpan Catatan</button></div><div className="panel"><div className="panel-heading"><div><h3>Senarai Aktiviti</h3><p>Disusun mengikut tarikh menaik.</p></div><span className="count-pill">{sortedEvents.length}</span></div>{sortedEvents.length ? sortedEvents.map(e=><div className="event-row" key={e.id}><div className={`event-date ${categoryColors[e.category]||'blue'}`}>{new Date(`${e.date}T12:00:00`).toLocaleDateString('ms-MY',{day:'2-digit',month:'short'})}</div><div><b>{e.note}</b><small>{e.category} · {new Date(`${e.date}T12:00:00`).toLocaleDateString('ms-MY',{weekday:'long',year:'numeric'})}</small></div><button className="icon-btn danger" onClick={()=>deleteEvent(e.id)}><Trash2 size={15}/></button></div>) : <Empty title="Belum ada catatan" text="Aktiviti yang direkod akan muncul di sini."/>}</div></div></div></>;
  };

  const renderTemplates = () => <><SectionTitle eyebrow="TEMPLATE & DOKUMEN" title="Analisis Template AI" description="Muat naik template RPH atau jurnal anda. AI akan membaca susunan seksyen, medan dan jadual untuk dijadikan panduan format." action={<button className="btn secondary" onClick={()=>go('academic')}><ArrowRight size={15}/> Kembali ke RPH</button>}/><div className="template-layout"><div className="panel"><div className="panel-heading"><div><span className="panel-icon lavender"><Upload size={19}/></span><div><h3>Muat naik template</h3><p>Fail PDF atau DOCX.</p></div></div></div><Field label="Nama template" value={templateName} onChange={setTemplateName} placeholder="Contoh: Template RPH BM saya"/><label className="field"><span>Kategori</span><select value={templateCategory} onChange={e=>setTemplateCategory(e.target.value)}><option value="akademik">RPH Akademik</option><option value="kokurikulum">RPH Kokurikulum</option><option value="jurnal">Jurnal</option></select></label><label className="upload-box"><Upload size={25}/><b>{templateFileName || 'Pilih fail template'}</b><span>PDF / DOCX · Kandungan akan diekstrak untuk analisis AI</span><input type="file" accept=".pdf,.docx,.txt" onChange={e=>e.target.files?.[0]&&analyzeTemplate(e.target.files[0])}/></label><div className="or-divider">atau tampal teks template</div><Field label="Teks template" value={templateText} onChange={setTemplateText} type="textarea" rows={8}/><button className="btn ai full" disabled={busy} onClick={()=>analyzeTemplate()}><Sparkles size={16}/>{busy?'Sedang menganalisis…':'Analisis Struktur dengan AI'}</button></div><div className="panel"><h3>Hasil analisis</h3>{templateAnalysis ? <><div className="analysis-result"><span className="tag purple">{templateAnalysis.orientation}</span><h4>{templateAnalysis.name}</h4><b>Seksyen dikesan</b><ol>{templateAnalysis.sections.map((s,i)=><li key={i}>{s}</li>)}</ol><b>Jadual dikesan</b><ul>{templateAnalysis.tables.map((s,i)=><li key={i}>{s}</li>)}</ul><p>{templateAnalysis.instructions}</p></div><button className="btn primary full" onClick={saveTemplate}><Check size={16}/> Simpan Panduan Template</button></> : <Empty title="Belum ada analisis" text="Pilih template untuk melihat struktur yang dikenal pasti oleh AI."/>}</div></div><div className="panel saved-docs"><h3>Template Dianalisis</h3>{data.templates.length ? data.templates.map(t=><div className="saved-row" key={t.id}><div className="file-badge lavender"><FileText size={17}/></div><div><b>{t.name}</b><small>{t.category} · {t.orientation} · {t.sections.length} seksyen</small></div><button className="icon-btn danger" onClick={()=>commit({...data,templates:data.templates.filter(x=>x.id!==t.id)})}><Trash2 size={15}/></button></div>) : <Empty title="Belum ada template tersimpan" text="Template yang dianalisis akan disenaraikan di sini."/>}</div></>;

  const renderSettings = () => <><SectionTitle eyebrow="PREFERENCES" title="Tetapan & Backup" description="Urus profil praktikum, sambungan awan dan sandaran data."/><div className="settings-grid"><div className="panel"><div className="panel-heading"><div><span className="panel-icon blue"><GraduationCap size={19}/></span><div><h3>Profil Praktikum</h3><p>Maklumat untuk dokumen dan ruang kerja.</p></div></div></div><Field label="Nama guru pelatih" value={data.profile.name} onChange={v=>commit({...data,profile:{...data.profile,name:v}})} placeholder="Nama penuh"/><Field label="Sekolah praktikum" value={data.profile.school} onChange={v=>commit({...data,profile:{...data.profile,school:v}})} placeholder="Nama sekolah"/><Field label="IPG / Institusi" value={data.profile.institute} onChange={v=>commit({...data,profile:{...data.profile,institute:v}})} placeholder="Nama institusi"/></div><div className="panel"><div className="panel-heading"><div><span className="panel-icon mint"><Cloud size={19}/></span><div><h3>Firebase Cloud Sync</h3><p>Simpan dan akses data merentas peranti.</p></div></div><span className={`tag ${firebaseReady?'mint':'yellow'}`}>{firebaseReady?'Configured':'Belum dikonfigurasi'}</span></div><p className="muted">{user ? `Log masuk sebagai ${user.email}` : 'Data semasa disimpan dalam browser laptop. Sambungkan Firebase untuk penyegerakan awan.'}</p>{user ? <button className="btn secondary" onClick={logout}><LogOut size={15}/> Log keluar</button> : <button className="btn primary" onClick={()=>setAuthOpen(true)} disabled={!firebaseReady}><LogIn size={15}/> Log masuk / Daftar</button>}</div><div className="panel"><div className="panel-heading"><div><span className="panel-icon lavender"><Sparkles size={19}/></span><div><h3>Multi-AI</h3><p>Kunci API disimpan sebagai Cloudflare Secrets.</p></div></div></div><div className="provider-list">{[{n:'Gemini',v:aiStatus.gemini},{n:'Groq',v:aiStatus.groq},{n:'Cloudflare Workers AI',v:aiStatus.cloudflare}].map(p=><div className="provider-row" key={p.n}><span>{p.n}</span><span className={`tag ${p.v?'mint':'yellow'}`}>{p.v?'Aktif':'Belum diset'}</span></div>)}</div><small className="muted">Kunci API tidak dimasukkan atau dipaparkan dalam browser pengguna.</small></div><div className="panel"><div className="panel-heading"><div><span className="panel-icon peach"><ArrowDownToLine size={19}/></span><div><h3>Backup & Pemulihan</h3><p>Sandarkan semua data RPH Smart.</p></div></div></div><button className="btn primary full" onClick={backup}><ArrowDownToLine size={15}/> Muat Turun Backup JSON</button><label className="btn secondary full restore-label"><Upload size={15}/> Pulihkan Backup JSON<input type="file" accept="application/json" onChange={e=>restore(e.target.files?.[0])}/></label><p className="muted small-note">Buat backup berkala walaupun Firebase sudah disambungkan.</p></div></div></>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'open':''}`}><div className="brand"><div className="brand-icon"><BookOpen size={27}/><Sparkles size={12}/></div><div><b>RPH Smart</b><small>Practicum Workspace</small></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X size={18}/></button></div><div className="profile-chip"><div className="avatar">{(data.profile.name || user?.email || 'N').slice(0,1).toUpperCase()}</div><div><b>{data.profile.name || 'Ruang Kerja Guru'}</b><small>{user ? 'Firebase Cloud Sync' : 'Praktikum · Sekolah Rendah'}</small></div><ChevronDown size={15}/></div><div className="nav-label">MENU UTAMA</div><nav>{navItems.map(item=><button key={item.id} className={`nav-item ${page===item.id?'active':''}`} onClick={()=>go(item.id)}><span className={`nav-icon ${item.tone}`}><item.icon size={18}/></span>{item.label}{page===item.id&&<span className="nav-active-dot"/>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-quote"><Sparkles size={16}/><b>Little steps, big progress.</b><small>Setiap catatan membawa anda lebih dekat kepada matlamat praktikum.</small></div><button className={`nav-item ${page==='settings'?'active':''}`} onClick={()=>go('settings')}><span className="nav-icon purple"><Settings size={18}/></span>Tetapan</button></div></aside>
    {mobileNav && <div className="mobile-scrim" onClick={()=>setMobileNav(false)}/>}
    <main className="main-area"><header className="topbar"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button><div className="topbar-title"><div className="eyebrow">RPH SMART <span>/</span> WORKSPACE</div><h1>{page==='templates'?'Template & Analisis AI':pageTitle}</h1></div><div className="topbar-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari RPH, jurnal, kelas atau aktiviti..."/></div><button className="top-icon" title="Notifikasi"><Bell size={18}/><i/></button><div className="top-date"><CalendarDays size={17}/><span>{new Date().toLocaleDateString('ms-MY',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span></div><button className="top-profile" onClick={()=>go('settings')}><div className="avatar">{(data.profile.name||'N').slice(0,1).toUpperCase()}</div><span><b>{data.profile.name||'Guru Pelatih'}</b><small>{user?'Cloud Sync':'Praktikum'}</small></span><ChevronDown size={15}/></button></header>
      <div className="page-content">{page==='dashboard'&&renderDashboard()}{page==='academic'&&renderAcademic()}{page==='koko'&&renderKoko()}{page==='journal'&&renderJournal()}{page==='pbd'&&renderPbd()}{page==='calendar'&&renderCalendar()}{page==='templates'&&renderTemplates()}{page==='settings'&&renderSettings()}</div>
      <footer className="app-footer"><span>RPH SMART</span><span>Elegant Multi-Pastel Workspace · V1.0</span><span>Made for your practicum journey <Heart size={12}/></span></footer>
    </main>
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
    {authOpen&&<div className="modal-backdrop"><div className="auth-modal"><button className="modal-close" onClick={()=>setAuthOpen(false)}><X/></button><div className="auth-icon"><Cloud/></div><h2>{isSignup?'Daftar akaun':'Log masuk Firebase'}</h2><p>Data RPH Smart akan disegerakkan dengan akaun anda.</p><Field label="E-mel" value={email} onChange={setEmail} type="email"/><Field label="Kata laluan" value={password} onChange={setPassword} type="password"/><button className="btn primary full" onClick={signIn}>{isSignup?'Daftar akaun':'Log masuk'}</button><button className="text-button centered" onClick={()=>setIsSignup(!isSignup)}>{isSignup?'Sudah ada akaun? Log masuk':'Belum ada akaun? Daftar'}</button></div></div>}
  </div>;
}

function CalendarGrid({ year, month, events, onPick, large = false }: { year: number; month: number; events: CalendarEvent[]; onPick: (date: string) => void; large?: boolean }) {
  const first = new Date(year, month, 1); const count = new Date(year, month + 1, 0).getDate(); const offset = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => i - offset + 1);
  const days = ['Isn','Sel','Rab','Kha','Jum','Sab','Aha'];
  return <div className={`calendar-grid ${large?'large':''}`}>{days.map(d=><div className="weekday" key={d}>{d}</div>)}{cells.map((d,i)=>{if(d<1||d>count)return <div className="calendar-day outside" key={i}/>;const date=`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const dayEvents=events.filter(e=>e.date===date);return <button className={`calendar-day ${date===today()?'today':''} ${dayEvents.length?'has-events':''}`} key={i} onClick={()=>onPick(date)}><span>{d}</span>{dayEvents.length>0&&<i className="event-dots">{dayEvents.slice(0,3).map((e,j)=><b className={categoryColors[e.category]||'blue'} key={j}/>)}</i>}</button>})}</div>;
}

function RphPreview({ rph }: { rph: Rph }) {
  const bm = rph.subject === 'Bahasa Melayu';
  return <article className={`document-preview ${bm?'portrait':'landscape'}`}><h2>RANCANGAN PENGAJARAN HARIAN</h2>{bm ? <><div className="numbered-details">{[['1. Mata Pelajaran',rph.subject],['2. Tahun',`${rph.year} ${rph.className}`.trim()],['3. Bilangan Murid',`${rph.pupils} orang${rph.absent ? ` Tidak hadir: ${rph.absent}` : ''}`],['4. Tarikh',rph.date],['5. Hari',rph.day],['6. Masa',`${rph.startTime} – ${rph.endTime}`],['7. Tema',rph.theme],['8. Tajuk',rph.topic],['9. Kemahiran Fokus',rph.focus]].map(([a,b])=><div key={a}><b>{a}</b><span>: {b||'________________'}</span></div>)}</div>{[['10. Standard Kandungan',rph.standardContent],['11. Standard Pembelajaran',rph.standardLearning],['12. Objektif Pembelajaran',rph.objectives],['13. Sistem Bahasa',rph.languageSystem],['14. Pengisian Kurikulum (EMK)',rph.curriculum],['15. Strategi Pengajaran dan Pembelajaran',rph.strategies],['17. Pengetahuan Sedia Ada',rph.priorKnowledge]].map(([a,b])=><section className="doc-section" key={a}><b>{a}</b><p>{b||'........................................................'}</p></section>)}<b>16. Bahan Bantu Mengajar</b><table><thead><tr><th>Bil.</th><th>Perkara</th><th>Kuantiti</th></tr></thead><tbody>{rph.aids.map((a,i)=><tr key={i}><td>{i+1}</td><td>{a.item||' '}</td><td>{a.quantity}</td></tr>)}</tbody></table><b>18. Jadual Langkah PdP</b><table><thead><tr><th>Langkah/Masa</th><th>Isi Pelajaran</th><th>Aktiviti PdP</th><th>Catatan</th></tr></thead><tbody>{rph.steps.map((s,i)=><tr key={i}><td>{s.phase}<br/>{s.time}</td><td>{s.content}</td><td>{s.activity}</td><td>{s.notes}</td></tr>)}</tbody></table></> : <><table><tbody><tr><th>MATA PELAJARAN</th><td>{rph.subject}</td><th>TARIKH (HARI) & MASA</th><td>{rph.date} ({rph.day})<br/>{rph.startTime} – {rph.endTime}</td></tr><tr><th>KELAS</th><td>{rph.className||rph.year}</td><th>BILANGAN MURID</th><td>{rph.pupils}</td></tr><tr><th>BIDANG</th><td>{rph.field}</td><th>AKTIVITI</th><td>{rph.activity}</td></tr><tr><th>UNIT</th><td>{rph.unit}</td><th>TAJUK</th><td>{rph.topic}</td></tr></tbody></table><section className="doc-section"><b>STANDARD KANDUNGAN</b><p>{rph.standardContent}</p></section><section className="doc-section"><b>STANDARD PEMBELAJARAN</b><p>{rph.standardLearning}</p></section><section className="doc-section"><b>OBJEKTIF PEMBELAJARAN</b><p>{rph.objectives}</p></section><table><thead><tr><th>LANGKAH / MASA</th><th>ILUSTRASI</th><th>CADANGAN PELAKSANAAN PdP</th><th>CATATAN</th></tr></thead><tbody>{rph.steps.map((s,i)=><tr key={i}><td>{s.phase}<br/>{s.time}</td><td>{s.illustration}</td><td>{s.activity||s.content}</td><td>{s.notes}</td></tr>)}</tbody></table></> }<section className="doc-section"><b>Refleksi</b><p>{rph.reflection}</p></section><section className="doc-section"><b>Kekuatan</b><p>{rph.strengths}</p><b>Kelemahan</b><p>{rph.weaknesses}</p><b>Cadangan Penambahbaikan</b><p>{rph.improvements}</p><b>Ulasan Guru Pembimbing / Pensyarah Penyelia</b><p>{rph.supervisor}</p></section></article>;
}
function KokoPreview({ item }: { item: Koko }) { return <article className="document-preview landscape"><h2>RANCANGAN PENGAJARAN HARIAN KOKURIKULUM</h2><div className="numbered-details">{[['Mata Pelajaran',item.type],['Unit / Pasukan',item.unit],['Kelas',item.className],['Bilangan Murid',item.pupils],['Tarikh',item.date],['Masa',item.time],['Tempat',item.place],['Tajuk',item.topic],['Objektif Pembelajaran',item.objectives],['Pengetahuan Sedia Ada',item.priorKnowledge],['Kemahiran Insaniah',item.softSkills],['Nilai',item.values],['Bahan Bantu Mengajar',item.aids]].map(([a,b])=><div key={a}><b>{a}</b><span>: {b||'________________'}</span></div>)}</div><table><thead><tr><th>Langkah / Masa</th><th>Isi Pelajaran</th><th>Aktiviti PdP</th><th>Catatan (Nilai / BBM)</th></tr></thead><tbody>{item.steps.map((s,i)=><tr key={i}><td>{s.phase}<br/>{s.time}</td><td>{s.content}</td><td>{s.activity}</td><td>{s.notes}</td></tr>)}</tbody></table><section className="doc-section"><b>REFLEKSI PELAJAR</b><p>{item.reflection}</p><b>ULASAN PENSYARAH PENYELIA / GURU PEMBIMBING</b><p>{item.supervisor}</p></section></article>; }
function JournalPreview({ item }: { item: Journal }) { return <article className="document-preview portrait"><h2>JURNAL REFLEKTIF MINGGUAN PRAKTIKUM</h2><div className="numbered-details"><div><b>Minggu Praktikum</b><span>: {item.week}</span></div><div><b>Tarikh</b><span>: {item.date}</span></div><div><b>Tajuk Jurnal</b><span>: {item.title}</span></div></div>{[['1. Isu Yang Difokuskan',item.issue],['2. Analisis Isu Yang Difokuskan (Punca dan Kesan Isu)',item.analysis],['3. Kajian Lampau (Literature Review) Terhadap Isu',item.literature],['4. Cadangan dan Idea Penyelesaian Masalah',item.solution],['5. Tempoh Masa Penyelesaian',item.duration],['6. Tindakan Susulan',item.followUp],['7. Tarikh Tindakan Susulan Dilaksanakan',item.followUpDate],['8. Keberkesanan Langkah Yang Dicadangkan',item.effectiveness],['9. Kesimpulan / Refleksi',item.conclusion],['Rujukan',item.references]].map(([a,b])=><section className="doc-section" key={a}><b>{a}</b><p>{b||'........................................................................'}</p></section>)}</article>; }
