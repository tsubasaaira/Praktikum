import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, ArrowDownToLine, ArrowRight, Bell, BookOpen, CalendarDays, CalendarCheck, Check,
  CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Cloud, FilePlus2,
  FileText, GraduationCap, Heart, LayoutDashboard, LogIn, LogOut, Menu, MessageCircle,
  NotebookPen, Palette, Plus, Search, Settings, Sparkles, Target, Trash2, Upload, Users,
  WandSparkles, X, Zap, Armchair, ImagePlus, Save, GripVertical, Timer, Dices,
} from 'lucide-react';
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, type User, readFirebaseConfig, auth, firebaseReady, loadCloudData, saveCloudData } from './lib/firebase';
import mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { askAI, getAiStatus, readGeminiApiKey, readGeminiModel, saveGeminiSettings, testGeminiConnection, DEFAULT_GEMINI_MODEL } from './lib/ai';
import { exportJournalWord, exportKokoWord, exportPbdCsv, exportRphWord } from './lib/export';
import ClassroomManagement from './ClassroomManagement';
import { emptyData, type AppData, type CalendarEvent, type Journal, type Koko, type PbdAssessment, type PbdClass, type Rph, type Step, type Subject, type TemplateGuide, type WorkSample } from './lib/types';

(pdfjs as any).GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const storageKey = (uid?: string) => `rph-smart-elegant-v1:${readFirebaseConfig().projectId || 'local'}:${uid || 'guest'}`;
const attendanceStorageKey = (uid?: string) => `rph-smart-attendance-v1:${readFirebaseConfig().projectId || 'local'}:${uid || 'guest'}`;
type AvatarTheme = 'chibi' | 'storybook' | 'clay' | 'anime';
type AttendanceSession = { id: string; classId: string; className: string; subject: string; date: string; presentIds: string[]; absentIds: string[]; updatedAt: string };
type StudentAvatarId = 'lelaki_bersongkok' | 'lelaki_bertali_leher' | 'perempuan_headband' | 'perempuan_tudung_putih' | 'perempuan_tudung_ungu' | 'perempuan_tudung_merah_jambu' | 'perempuan_tudung_biru' | 'perempuan_tudung_cream';
type SeatingPlan = { order: string[]; background?: string; theme: AvatarTheme; avatars?: Record<string, StudentAvatarId> };
type AttendanceData = { sessions: AttendanceSession[]; plans: Record<string, SeatingPlan> };
const emptyAttendance: AttendanceData = { sessions: [], plans: {} };
const readAttendance = (uid?: string): AttendanceData => {
  try { const raw = JSON.parse(localStorage.getItem(attendanceStorageKey(uid)) || '{}'); return { sessions: Array.isArray(raw.sessions) ? raw.sessions : [], plans: raw.plans && typeof raw.plans === 'object' ? raw.plans : {} }; }
  catch { return emptyAttendance; }
};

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
  steps: initialSteps(subject), aids: [{ item: '', quantity: '' }], reflection: '___ / ___ orang murid mencapai objektif pembelajaran.\n___ orang murid belum mencapai objektif dan akan diberikan bimbingan susulan.', strengths: '', weaknesses: '', improvements: '', supervisor: '', inspirationLinks: '', inspirationImage: '',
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
const readLocal = (uid?: string): AppData => {
  try { const saved = JSON.parse(localStorage.getItem(storageKey(uid)) || '{}'); return { ...emptyData, ...saved, templates: Array.isArray(saved.templates) ? saved.templates : BUILTIN_TEMPLATES }; }
  catch { return { ...emptyData, templates: BUILTIN_TEMPLATES }; }
};

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, tone: 'blue' },
  { id: 'academic', label: 'RPH Akademik', icon: BookOpen, tone: 'blue' },
  { id: 'koko', label: 'RPH Kokurikulum', icon: Users, tone: 'peach' },
  { id: 'journal', label: 'Jurnal', icon: NotebookPen, tone: 'pink' },
  { id: 'pbd', label: 'Rekod PBD', icon: ClipboardList, tone: 'mint' },
  { id: 'calendar', label: 'Kalendar', icon: CalendarDays, tone: 'yellow' },
  { id: 'attendance', label: 'Kehadiran Murid', icon: CalendarCheck, tone: 'purple' },
  { id: 'references', label: 'Dokumen Rujukan AI', icon: FileText, tone: 'blue' },
  { id: 'group', label: 'Kumpulan', icon: Users, tone: 'peach' },
  { id: 'classroom', label: 'Pengurusan Kelas', icon: Timer, tone: 'mint' },
];
const categoryColors: Record<string, string> = { 'Pengajaran': 'blue', 'Aktiviti Sekolah': 'peach', 'Kokurikulum': 'pink', 'Mesyuarat': 'purple', 'Peribadi': 'mint', 'Lain-lain': 'yellow', 'Cuti Sekolah KPM': 'mint', 'Cuti Umum': 'peach', 'Cuti Tambahan KPM': 'pink', 'Cuti Negeri': 'purple' };

function Field({ label, value, onChange, placeholder = '', type = 'text', rows = 3 }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: React.HTMLInputTypeAttribute | 'textarea'; rows?: number }) {
  return <label className="field"><span>{label}</span>{type === 'textarea' ? <textarea rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} /> : <input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}</label>;
}
function SectionTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return <div className="section-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>;
}
function Empty({ title, text }: { title: string; text: string }) { return <div className="empty-state"><div className="empty-icon"><Sparkles size={23}/></div><b>{title}</b><p>{text}</p></div>; }

const compressImageFile = (file: File): Promise<string> => new Promise((resolve, reject) => {
  if (!file.type.startsWith('image/')) return reject(new Error('Sila pilih fail imej.'));
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('Imej tidak dapat dibaca.'));
  reader.onload = () => { const img = new Image(); img.onerror = () => reject(new Error('Imej tidak sah.')); img.onload = () => { const scale = Math.min(1, 1000 / Math.max(img.width, img.height)); const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale); const ctx = canvas.getContext('2d'); if (!ctx) return reject(new Error('Pemprosesan imej tidak disokong.')); ctx.drawImage(img, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL('image/jpeg', 0.62)); }; img.src = String(reader.result); }; reader.readAsDataURL(file);
});

const SCHOOL_STATES = ['Johor','Kedah','Kelantan','Melaka','Negeri Sembilan','Pahang','Perak','Perlis','Pulau Pinang','Sabah','Sarawak','Selangor','Terengganu','W.P. Kuala Lumpur','W.P. Labuan','W.P. Putrajaya'];
const schoolGroup = (state: string) => ['Kedah','Kelantan','Terengganu'].includes(state) ? 'A' : 'B';
const isoDates = (start: string, end: string) => { const out: string[] = []; const d = new Date(`${start}T12:00:00`); const last = new Date(`${end}T12:00:00`); while (d <= last) { out.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`); d.setDate(d.getDate()+1); } return out; };
const builtInHolidays2027 = (state: string) => { const group = schoolGroup(state); const breaks = group === 'A' ? [['2027-03-05','2027-03-13','Cuti Penggal 1'],['2027-05-21','2027-06-05','Cuti Pertengahan Tahun'],['2027-08-27','2027-09-04','Cuti Penggal 2'],['2027-12-03','2027-12-31','Cuti Akhir Persekolahan']] : [['2027-03-06','2027-03-14','Cuti Penggal 1'],['2027-05-22','2027-06-06','Cuti Pertengahan Tahun'],['2027-08-28','2027-09-05','Cuti Penggal 2'],['2027-12-04','2027-12-31','Cuti Akhir Persekolahan']]; const out: CalendarEvent[] = []; breaks.forEach(([a,b,label]) => isoDates(a,b).forEach(date => out.push({id:`kpm-${date}`,date,category:'Cuti Sekolah KPM',note:label,createdAt:'2027-01-01'}))); const publicDays: [string,string][] = [['2027-02-06','Tahun Baharu Cina'],['2027-02-07','Tahun Baharu Cina Hari Kedua'],['2027-03-10','Hari Raya Aidilfitri'],['2027-03-11','Hari Raya Aidilfitri Hari Kedua'],['2027-05-01','Hari Pekerja'],['2027-05-17','Hari Raya Aidiladha'],['2027-05-18','Hari Raya Aidiladha Hari Kedua'],['2027-05-20','Hari Wesak'],['2027-06-06','Awal Muharam'],['2027-06-07','Hari Keputeraan Yang di-Pertuan Agong'],['2027-08-15','Maulidur Rasul'],['2027-08-31','Hari Kebangsaan'],['2027-09-16','Hari Malaysia'],['2027-10-28','Deepavali'],['2027-12-25','Hari Krismas']]; publicDays.forEach(([date,note])=>out.push({id:`public-${date}`,date,category:'Cuti Umum',note,createdAt:'2027-01-01'})); if (group === 'A') { const extraDays: [string,string][] = [...(state==='Kelantan'||state==='Terengganu' ? [['2027-02-08','Cuti Tahun Baharu Cina tambahan (Kelantan/Terengganu)'] as [string,string]] : []), ['2027-02-09','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan A)'],['2027-02-10','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan A)'],['2027-02-11','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan A)'],['2027-03-14','Cuti tambahan KPM Hari Raya (Kumpulan A)'],['2027-10-27','Cuti tambahan KPM Deepavali (Kumpulan A)']]; extraDays.forEach(([date,note])=>out.push({id:`kpm-extra-${date}`,date,category:'Cuti Tambahan KPM',note,createdAt:'2027-01-01'})); } else { [['2027-02-05','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan B)'],['2027-02-09','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan B)'],['2027-02-10','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan B)'],['2027-02-11','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan B)'],['2027-02-12','Cuti tambahan KPM Tahun Baharu Cina (Kumpulan B)'],['2027-05-18','Cuti tambahan KPM Hari Raya Aidiladha (Kumpulan B)'],['2027-05-19','Cuti tambahan KPM Hari Raya Aidiladha (Kumpulan B)'],['2027-05-21','Cuti tambahan KPM Hari Wesak (Kumpulan B)'],['2027-10-27','Cuti tambahan KPM Deepavali (Kumpulan B)'],['2027-10-29','Cuti tambahan KPM Deepavali (Kumpulan B, kecuali Sarawak)']].forEach(([date,note])=>{if(!(state==='Sarawak'&&date==='2027-10-29'))out.push({id:`kpm-extra-${date}`,date,category:'Cuti Tambahan KPM',note,createdAt:'2027-01-01'});}); } if(state==='Kelantan') [['2027-05-18','Hari Keputeraan Sultan Kelantan / Cuti Negeri'],['2027-06-06','Hari Keputeraan Sultan Kelantan / Cuti Negeri']].forEach(([date,note])=>out.push({id:`state-${date}-${note}`,date,category:'Cuti Negeri',note,createdAt:'2027-01-01'})); if(state==='Sabah'||state==='W.P. Labuan') [['2027-05-30','Pesta Kaamatan'],['2027-05-31','Pesta Kaamatan Hari Kedua']].forEach(([date,note])=>out.push({id:`state-${date}`,date,category:'Cuti Negeri',note,createdAt:'2027-01-01'})); if(state==='Sarawak') [['2027-06-01','Hari Gawai'],['2027-06-02','Hari Gawai Hari Kedua']].forEach(([date,note])=>out.push({id:`state-${date}`,date,category:'Cuti Negeri',note,createdAt:'2027-01-01'})); return out; };

export default function App() {
  const [data, setData] = useState<AppData>(readLocal);
  const [attendanceData, setAttendanceData] = useState<AttendanceData>(() => readAttendance());
  const [attendanceClassId, setAttendanceClassId] = useState('');
  const [attendanceSubject, setAttendanceSubject] = useState('Bahasa Melayu');
  const [attendanceDate, setAttendanceDate] = useState(today());
  const [attendanceTheme, setAttendanceTheme] = useState<AvatarTheme>('chibi');
  const [attendancePresentIds, setAttendancePresentIds] = useState<string[]>([]);
  const [seatOrder, setSeatOrder] = useState<string[]>([]);
  const [seatEditorOpen, setSeatEditorOpen] = useState(false);
  const [dragStudentId, setDragStudentId] = useState('');
  const [seatBackground, setSeatBackground] = useState('');
  const [page, setPage] = useState(() => firebaseReady && Boolean(readGeminiApiKey()) ? 'dashboard' : 'settings');
  const [subject, setSubject] = useState<Subject>('Bahasa Melayu');
  const [rph, setRph] = useState<Rph>(newRph());
  const [koko, setKoko] = useState<Koko>(newKoko());
  const [journal, setJournal] = useState<Journal>(newJournal());
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState('');
  const [eventDate, setEventDate] = useState(today());
  const [eventCategory, setEventCategory] = useState('Pengajaran');
  const [eventNote, setEventNote] = useState('');
  const [sampleTitle, setSampleTitle] = useState('');
  const [sampleSubject, setSampleSubject] = useState('Bahasa Melayu');
  const [sampleClassId, setSampleClassId] = useState('');
  const [sampleStudentId, setSampleStudentId] = useState('');
  const [sampleNote, setSampleNote] = useState('');
  const [sampleImage, setSampleImage] = useState('');
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState({ gemini: Boolean(readGeminiApiKey()) });
  const firebaseConfigured = firebaseReady;
  const [geminiApiKey, setGeminiApiKey] = useState(readGeminiApiKey);
  const [geminiModel, setGeminiModel] = useState(readGeminiModel);
  const [testingGemini, setTestingGemini] = useState(false);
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
  const [newGroupMembers, setNewGroupMembers] = useState('');
  const [activeGroupId, setActiveGroupId] = useState('group-default');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupClass, setNewGroupClass] = useState('');
  const attendanceClass = data.classes.find(c => c.id === attendanceClassId) || data.classes[0];
  const attendanceKey = attendanceClass ? `${attendanceClass.id}|${attendanceSubject}|${attendanceDate}` : '';
  const attendancePresentCount = attendanceClass ? attendancePresentIds.filter(id => attendanceClass.students.some(s => s.id === id)).length : 0;
  const attendanceTotal = attendanceClass?.students.length || 0;
  const attendancePercent = attendanceTotal ? Math.round(attendancePresentCount / attendanceTotal * 1000) / 10 : 0;

  const activeClass = data.classes.find(c => c.id === selectedClass) || data.classes[0];
  const activeAssessment = activeClass?.assessments.find(a => a.id === selectedAssessment) || activeClass?.assessments[0];
  const pageTitle = navItems.find(n => n.id === page)?.label || (page==='templates'?'Template & Analisis AI':'Tetapan');
  const sortedEvents = useMemo(() => [...data.events].sort((a, b) => a.date.localeCompare(b.date)), [data.events]);
  const filteredRph = useMemo(() => data.rph.filter(x => `${x.subject} ${x.topic} ${x.year}`.toLowerCase().includes(search.toLowerCase())), [data.rph, search]);

  const commit = (next: AppData) => {
    setData(next);
    localStorage.setItem(storageKey(user?.uid), JSON.stringify(next));
    if (user) saveCloudData(user.uid, next).catch(() => setNotice('Data disimpan pada laptop, tetapi penyegerakan Firebase gagal. Semak sambungan dan Firestore Rules.'));
  };

  useEffect(() => { getAiStatus().then(setAiStatus); }, []);
  useEffect(() => {
    if (!firebaseConfigured || !auth) return;
    return onAuthStateChanged(auth, async current => {
      setUser(current);
      if (current) {
        try {
          const cloud = await loadCloudData(current.uid);
          if (cloud) {
            // Merge countdown defaults with both local and cloud values. Firestore
            // returns an empty array for an empty collection; that must not erase
            // the two editable default countdown rows (Praktikum + Internship).
            const localData = readLocal(current.uid);
            const localCountdowns = Array.isArray(localData.countdowns) ? localData.countdowns : [];
            const cloudCountdowns = Array.isArray(cloud.countdowns) ? cloud.countdowns : [];
            const defaultCountdowns = emptyData.countdowns ?? [];
            const mergedCountdowns = defaultCountdowns.map(defaultItem =>
              cloudCountdowns.find(item => item.label === defaultItem.label)
              || localCountdowns.find(item => item.label === defaultItem.label)
              || defaultItem
            );
            const extraCountdowns = [...cloudCountdowns, ...localCountdowns].filter(item =>
              !defaultCountdowns.some(defaultItem => defaultItem.label === item.label)
              && !mergedCountdowns.some(itemInList => itemInList.label === item.label)
            );
            const next = { ...emptyData, ...localData, ...cloud, countdowns: [...mergedCountdowns, ...extraCountdowns] } as AppData;
            setData(next);
            localStorage.setItem(storageKey(current.uid), JSON.stringify(next));
            // Migrate the recovered/default countdown entries to Cloud Sync.
            if (!cloudCountdowns.length) await saveCloudData(current.uid, next);
          } else {
            const accountData = readLocal(current.uid);
            setData(accountData);
            await saveCloudData(current.uid, accountData);
            setNotice('Akaun Firebase baharu disediakan. Data tetamu browser tidak dicampurkan; gunakan Backup/Pulihkan jika mahu memindahkan data lama.');
          }
        } catch { setNotice('Tidak dapat memuatkan data Firebase. Data setempat akaun ini masih tersedia.'); }
      } else {
        setData(readLocal());
      }
    });
  }, [firebaseConfigured]);
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 4200); return () => clearTimeout(timer); } }, [notice]);
  useEffect(() => { if (!selectedClass && data.classes[0]) setSelectedClass(data.classes[0].id); }, [data.classes, selectedClass]);
  useEffect(() => {
    const current = readAttendance(user?.uid); setAttendanceData(current);
    const klass = data.classes.find(c => c.id === attendanceClassId) || data.classes[0];
    if (klass) {
      const session = current.sessions.find(x => x.classId === klass.id && x.subject === attendanceSubject && x.date === attendanceDate);
      setAttendancePresentIds(session ? session.presentIds : klass.students.map(s => s.id));
      const plan = current.plans[klass.id]; setAttendanceTheme(plan?.theme || 'chibi'); setSeatBackground(plan?.background || '');
      const order = plan?.order || []; setSeatOrder([...order.filter(id => klass.students.some(s => s.id === id)), ...klass.students.map(s => s.id).filter(id => !order.includes(id))]);
    }
  }, [user?.uid]);
  useEffect(() => {
    if (!attendanceClass) { setAttendancePresentIds([]); setSeatOrder([]); return; }
    const session = attendanceData.sessions.find(x => x.classId === attendanceClass.id && x.subject === attendanceSubject && x.date === attendanceDate);
    setAttendancePresentIds(session ? session.presentIds : attendanceClass.students.map(s => s.id));
    const plan = attendanceData.plans[attendanceClass.id]; setAttendanceTheme(plan?.theme || 'chibi'); setSeatBackground(plan?.background || '');
    const order = plan?.order || []; setSeatOrder([...order.filter(id => attendanceClass.students.some(s => s.id === id)), ...attendanceClass.students.map(s => s.id).filter(id => !order.includes(id))]);
  }, [attendanceClassId, attendanceSubject, attendanceDate, attendanceClass?.id, attendanceClass?.students.map(s => s.id).join('|')]);

  useEffect(() => { if (activeClass && !selectedAssessment && activeClass.assessments[0]) setSelectedAssessment(activeClass.assessments[0].id); }, [activeClass, selectedAssessment]);

  const commitAttendance = (next: AttendanceData) => { setAttendanceData(next); localStorage.setItem(attendanceStorageKey(user?.uid), JSON.stringify(next)); };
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
    if (!rph.topic.trim() || !rph.standardLearning.trim()) {
      setNotice('Masukkan sekurang-kurangnya Tajuk dan Standard Pembelajaran. Objektif boleh dibiarkan kosong kerana AI boleh menjana objektif.');
      return;
    }
    setBusy(true);
    try {
      const enteredAids = rph.aids.filter(a => a.item.trim() || a.quantity.trim());
      const result: any = await askAI(fillOnlyEmpty ? 'suggest-activities' : 'generate-rph', {
        subject: rph.subject, year: rph.year, className: rph.className, pupils: rph.pupils,
        theme: rph.theme, topic: rph.topic, focus: rph.focus, field: rph.field, unit: rph.unit, activity: rph.activity,
        standardContent: rph.standardContent, standardLearning: rph.standardLearning, objectives: rph.objectives,
        languageSystem: rph.languageSystem, curriculum: rph.curriculum, strategies: rph.strategies, priorKnowledge: rph.priorKnowledge,
        aids: enteredAids, aidsProvided: enteredAids.length > 0,
        duration: `${rph.startTime} – ${rph.endTime}`, steps: rph.steps, fillOnlyEmpty,
        templateGuide: data.templates.find(t => t.id === selectedTemplateId) || null,
        referenceDocuments: (data.referenceDocs || []).map(doc => ({ name: doc.name, category: doc.category, text: doc.text.slice(0, 12000) })),
        inspirationLinks: rph.inspirationLinks || '', inspirationImage: rph.inspirationImage || '',
      });
      setRph(prev => {
        const generated = Array.isArray(result.steps) ? result.steps as Step[] : [];
        const mergedSteps = fillOnlyEmpty
          ? prev.steps.map((step, index) => {
              const suggestion = generated.find(item => item.phase === step.phase) || generated[index];
              if (!suggestion) return step;
              return { ...step, content: step.content || suggestion.content || '', activity: step.activity || suggestion.activity || '', notes: step.notes || suggestion.notes || '', illustration: step.illustration || suggestion.illustration || '' };
            })
          : (generated.length ? generated : prev.steps);
        const keepOrReplace = (current: string, suggested?: string) => fillOnlyEmpty ? (current || suggested || '') : (suggested || current);
        return {
          ...prev,
          objectives: keepOrReplace(prev.objectives, result.objectives),
          steps: mergedSteps,
          languageSystem: keepOrReplace(prev.languageSystem, result.languageSystem),
          curriculum: keepOrReplace(prev.curriculum, result.curriculum),
          strategies: keepOrReplace(prev.strategies, result.strategies),
          priorKnowledge: keepOrReplace(prev.priorKnowledge, result.priorKnowledge),
        };
      });
      setNotice(fillOnlyEmpty ? 'AI melengkapkan ruang kosong tanpa menggantikan maklumat yang telah diisi.' : 'Objektif, maklumat pedagogi dan aktiviti PdP berjaya dijana. Semak sebelum simpan.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'AI tidak dapat menjana RPH.'); }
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
  const deletePbdClass = (classId: string) => {
    const target = data.classes.find(c => c.id === classId); if (!target) return;
    if (!window.confirm(`Padam kelas "${target.name}"? Semua nama murid, rekod TP dan SP kelas ini akan dipadam daripada akaun anda. Rekod kehadiran dan susunan meja kelas ini turut dipadam daripada browser. Tindakan ini tidak boleh dibuat asal.`)) return;
    commit({ ...data, classes: data.classes.filter(c => c.id !== classId) });
    commitAttendance({ sessions: attendanceData.sessions.filter(s => s.classId !== classId), plans: Object.fromEntries(Object.entries(attendanceData.plans).filter(([id]) => id !== classId)) });
    if (selectedClass === classId) { const nextClass = data.classes.find(c => c.id !== classId); setSelectedClass(nextClass?.id || ''); setSelectedAssessment(''); }
    if (attendanceClassId === classId) setAttendanceClassId(data.classes.find(c => c.id !== classId)?.id || '');
    setNotice(`Kelas ${target.name} dan data berkaitannya telah dipadam.`);
  };
  const deleteAssessment = (assessmentId: string) => {
    if (!activeClass) return; const target = activeClass.assessments.find(a => a.id === assessmentId); if (!target) return;
    if (!window.confirm(`Padam rekod pentaksiran "${target.sp} – ${target.title}" untuk kelas ${activeClass.name}?`)) return;
    commit({ ...data, classes: data.classes.map(c => c.id === activeClass.id ? { ...c, assessments: c.assessments.filter(a => a.id !== assessmentId), updatedAt: new Date().toISOString() } : c) });
    setSelectedAssessment(''); setNotice('Rekod SP / tajuk pentaksiran dipadam. Rekod SP lain tidak berubah.');
  };
  const clearTpRecord = (studentId: string) => {
    if (!activeClass || !activeAssessment) return;
    const student = activeClass.students.find(s => s.id === studentId); const currentTp = activeAssessment.records[studentId];
    if (!student || currentTp == null) return;
    if (!window.confirm(`Kosongkan rekod TP${currentTp} bagi ${student.name} untuk ${activeAssessment.sp} – ${activeAssessment.title}?`)) return;
    const nextClasses = data.classes.map(c => c.id === activeClass.id ? { ...c, assessments: c.assessments.map(a => a.id === activeAssessment.id ? { ...a, records: { ...a.records, [studentId]: null } } : a), updatedAt: new Date().toISOString() } : c);
    commit({ ...data, classes: nextClasses }); setNotice(`Rekod TP ${student.name} dikosongkan.`);
  };
  const toggleAttendance = (studentId: string) => setAttendancePresentIds(prev => prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]);
  const saveAttendance = () => {
    if (!attendanceClass) { setNotice('Cipta kelas dan senarai murid dalam Rekod PBD dahulu.'); return; }
    const session: AttendanceSession = { id: attendanceKey, classId: attendanceClass.id, className: attendanceClass.name, subject: attendanceSubject, date: attendanceDate, presentIds: attendancePresentIds, absentIds: attendanceClass.students.map(s => s.id).filter(id => !attendancePresentIds.includes(id)), updatedAt: new Date().toISOString() };
    commitAttendance({ ...attendanceData, sessions: [...attendanceData.sessions.filter(x => x.id !== session.id), session].sort((a,b) => b.date.localeCompare(a.date)) });
    setNotice(`Kehadiran ${attendanceClass.name} (${attendanceSubject}) berjaya disimpan dalam browser.`);
  };
  const saveSeatingPlan = (nextOrder = seatOrder, nextTheme = attendanceTheme, background = seatBackground, avatars = attendanceClass ? attendanceData.plans[attendanceClass.id]?.avatars || {} : {}) => {
    if (!attendanceClass) return;
    commitAttendance({ ...attendanceData, plans: { ...attendanceData.plans, [attendanceClass.id]: { ...attendanceData.plans[attendanceClass.id], order: nextOrder, theme: nextTheme, background: background || undefined, avatars } } });
  };
  const avatarOptions: { id: StudentAvatarId; label: string }[] = [
    {id:'lelaki_bersongkok',label:'Lelaki · Bersongkok'}, {id:'lelaki_bertali_leher',label:'Lelaki · Bertali leher'},
    {id:'perempuan_headband',label:'Perempuan · Headband'}, {id:'perempuan_tudung_putih',label:'Perempuan · Tudung putih'},
    {id:'perempuan_tudung_ungu',label:'Perempuan · Tudung ungu'}, {id:'perempuan_tudung_merah_jambu',label:'Perempuan · Tudung merah jambu'},
    {id:'perempuan_tudung_biru',label:'Perempuan · Tudung biru'}, {id:'perempuan_tudung_cream',label:'Perempuan · Tudung krim'}
  ];
  const autoAvatar = (name: string): StudentAvatarId => {
    const first = (name.trim().toLowerCase().split(/\s+/)[0] || '');
    const female = ['nur','siti','aisyah','ain','fatimah','nurin','nadhirah','farah','alia','amni','qistina','puteri','balqis','syafiqah','najwa','amira','hana','sarah','maryam','izzah','maisarah','athirah','huda','anis','dayana','damia','dania','humaira'];
    const male = ['muhammad','mohammad','mohd','ahmad','amir','danial','hakim','hafiz','haikal','izzat','syafiq','adam','aiman','rayyan','harith','arif','irfan','luqman','akmal','faris','faiz','haziq','azim','fawwaz','imran','asyraf'];
    if (female.includes(first)) return ['perempuan_headband','perempuan_tudung_putih','perempuan_tudung_ungu','perempuan_tudung_merah_jambu','perempuan_tudung_biru','perempuan_tudung_cream'][[...name].reduce((a,c)=>a+c.charCodeAt(0),0)%6] as StudentAvatarId;
    if (male.includes(first)) return [...name].reduce((a,c)=>a+c.charCodeAt(0),0)%2 ? 'lelaki_bersongkok' : 'lelaki_bertali_leher';
    return avatarOptions[[...name].reduce((a,c)=>a+c.charCodeAt(0),0)%avatarOptions.length].id;
  };
  const setStudentAvatar = (studentId: string, avatarId: StudentAvatarId) => { if (!attendanceClass) return; const avatars = { ...(attendanceData.plans[attendanceClass.id]?.avatars || {}), [studentId]: avatarId }; saveSeatingPlan(seatOrder, attendanceTheme, seatBackground, avatars); };
  const moveSeat = (fromId: string, toId: string) => {
    if (!fromId || !toId || fromId === toId) return;
    const next = [...seatOrder]; const a = next.indexOf(fromId); const b = next.indexOf(toId); if (a < 0 || b < 0) return;
    [next[a], next[b]] = [next[b], next[a]]; setSeatOrder(next); saveSeatingPlan(next);
  };
  const uploadSeatBackground = async (file?: File) => {
    if (!file || !attendanceClass) return;
    if (!file.type.startsWith('image/')) { setNotice('Pilih fail imej PNG, JPG atau WEBP.'); return; }
    if (file.size > 12 * 1024 * 1024) { setNotice('Imej terlalu besar. Pilih imej di bawah 12 MB.'); return; }
    try {
      const bitmap = await createImageBitmap(file); const scale = Math.min(1, 1400 / bitmap.width, 1000 / bitmap.height);
      const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext('2d'); if (!context) throw new Error('Tidak dapat memproses imej.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const image = canvas.toDataURL('image/jpeg', .76); setSeatBackground(image); saveSeatingPlan(seatOrder, attendanceTheme, image);
      setNotice('Pelan susunan meja berjaya dimuat naik dan disimpan untuk kelas ini.');
    } catch { setNotice('Imej tidak dapat diproses. Cuba fail JPG atau PNG yang lain.'); }
  };

  const saveGemini = () => {
    if (!geminiApiKey.trim()) { setNotice('Masukkan Gemini API Key dahulu.'); return; }
    saveGeminiSettings(geminiApiKey, geminiModel);
    setAiStatus({ gemini: true });
    setNotice('Gemini API Key dan model berjaya disimpan dalam browser ini.');
  };
  const testGemini = async () => {
    setTestingGemini(true);
    try { await testGeminiConnection(geminiApiKey, geminiModel || DEFAULT_GEMINI_MODEL); setNotice('Sambungan Gemini berjaya. AI sedia digunakan.'); }
    catch (error: any) { setNotice(error.message || 'Ujian Gemini gagal.'); }
    finally { setTestingGemini(false); }
  };

  const signIn = async () => {
    if (!auth) { setNotice('Masukkan dan simpan konfigurasi Firebase anda di Tetapan terlebih dahulu.'); return; }
    try { if (isSignup) await createUserWithEmailAndPassword(auth, email, password); else await signInWithEmailAndPassword(auth, email, password); setAuthOpen(false); setPassword(''); setNotice('Akaun Firebase berjaya disambungkan.'); }
    catch (e: any) { setNotice(e.message || 'Log masuk gagal.'); }
  };
  const logout = async () => { if (auth) await signOut(auth); setUser(null); setData(readLocal()); setAttendanceData(readAttendance()); setNotice('Anda telah log keluar. Ruang tetamu browser dipaparkan; data akaun kekal dalam Firebase masing-masing.'); };
  const backup = () => {
    const backupPayload = { ...data, attendance: attendanceData };
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `RPH-Smart-Backup-${today()}.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try { const parsed = JSON.parse(await file.text()); const restored = { ...emptyData, ...parsed } as AppData; delete (restored as any).attendance; commit(restored); if (parsed.attendance) commitAttendance({ sessions: Array.isArray(parsed.attendance.sessions) ? parsed.attendance.sessions : [], plans: parsed.attendance.plans || {} }); setNotice('Backup berjaya dipulihkan termasuk rekod kehadiran jika ada.'); }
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
      <div className="countdown-grid">{(data.countdowns || []).map((item,index)=>{const start=item.startDate?new Date(item.startDate+'T00:00:00'):null;const end=item.endDate?new Date(item.endDate+'T23:59:59'):null;const now=new Date();const days=start&&end?(now<start?Math.ceil((start.getTime()-now.getTime())/86400000):now<=end?Math.ceil((end.getTime()-now.getTime())/86400000):0):null;const dateRange=start&&end?`${start.toLocaleDateString('ms-MY',{day:'numeric',month:'short'})} – ${end.toLocaleDateString('ms-MY',{day:'numeric',month:'short'})}`:'Tarikh belum ditetapkan';return <div className="panel countdown-card" key={index}><div className="countdown-number"><strong>{days===null?'—':days}</strong><small>hari</small></div><div className="countdown-copy"><b>{item.label || `Fasa ${index+1}`}</b><span>{dateRange}</span></div></div>})}</div>
      <div className="stats-grid">{stats.map(s => <button className={`stat-card ${s.tone}`} key={s.label} onClick={() => go(s.action)}><div className="stat-top"><span>{s.label}</span><s.icon size={23}/></div><strong>{s.value.toString().padStart(2, '0')}</strong><div className="stat-bottom"><small>{s.sub}</small><span className="round-arrow"><ArrowRight size={15}/></span></div></button>)}</div>
      <div className="quick-panel"><div className="quick-title"><Zap size={21}/><b>Quick Access</b></div><button onClick={() => { setRph(newRph('Bahasa Melayu')); setSubject('Bahasa Melayu'); go('academic'); }}>＋ RPH Akademik</button><button onClick={() => { setKoko(newKoko()); go('koko'); }}>＋ RPH Kokurikulum</button><button onClick={() => { setJournal(newJournal()); go('journal'); }}>＋ Jurnal</button><button onClick={() => go('pbd')}>＋ Rekod PBD</button><button onClick={() => go('calendar')}>＋ Aktiviti Kalendar</button><button onClick={() => go('attendance')}>＋ Kehadiran Murid</button><button onClick={() => go('references')}>＋ Dokumen AI</button><button onClick={() => go('group')}>＋ Kumpulan</button></div>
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
      {subject === 'Bahasa Melayu' && <div className="panel"><div className="panel-heading"><h3>16. Bahan Bantu Mengajar</h3><button className="btn small secondary" onClick={()=>updateRph('aids',[...rph.aids,{item:'',quantity:''}])}><Plus size={14}/> Tambah item</button></div><p className="muted small-note">Opsyenal. Jika BBM diisi, AI akan menggunakannya dalam aktiviti. Jika dibiarkan kosong, AI akan mencadangkan aktiviti yang tidak bergantung pada bahan khusus.</p>{rph.aids.map((a,i)=><div className="form-grid two aid-row" key={i}><Field label={`Perkara ${i+1}`} value={a.item} onChange={v=>updateRph('aids',rph.aids.map((x,j)=>j===i?{...x,item:v}:x))}/><div className="inline-field"><Field label="Kuantiti" value={a.quantity} onChange={v=>updateRph('aids',rph.aids.map((x,j)=>j===i?{...x,quantity:v}:x))}/><button className="icon-btn danger" onClick={()=>updateRph('aids',rph.aids.filter((_,j)=>j!==i))}><Trash2 size={15}/></button></div></div>)}</div>}
      <div className="panel"><div className="panel-heading"><div><span className="panel-icon lavender"><WandSparkles size={18}/></span><div><h3>{subject === 'Bahasa Melayu' ? '18. Jadual Langkah PdP' : 'Langkah / Masa – Cadangan Pelaksanaan PdP'}</h3><p>AI boleh menjana objektif, maklumat pedagogi dan aktiviti berdasarkan SK, SP serta BBM yang diberikan.</p></div></div></div><div className="inspiration-box"><h4><ImagePlus size={16}/> Idea aktiviti / sumber inspirasi</h4><p className="muted">Masukkan pautan video, laman web atau gambar aktiviti. AI akan menggunakan pautan dan imej sebagai panduan idea.</p><Field label="Pautan rujukan (YouTube, Pinterest, laman web)" value={rph.inspirationLinks || ''} onChange={v=>updateRph('inspirationLinks',v)} type="textarea" rows={2} placeholder="Tampal satu atau beberapa pautan..."/><label className="upload-box inspiration-upload"><ImagePlus size={19}/> {rph.inspirationImage ? 'Gambar inspirasi telah dimuat naik — klik untuk tukar' : 'Muat naik gambar idea aktiviti'}<span>JPG, PNG atau WEBP</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>updateRph('inspirationImage',String(reader.result||''));reader.readAsDataURL(file);}}/></label>{rph.inspirationImage&&<div className="inspiration-preview"><img src={rph.inspirationImage} alt="Gambar inspirasi aktiviti"/><button className="icon-btn danger" onClick={()=>updateRph('inspirationImage','')}><Trash2 size={14}/></button></div>}</div><div className="ai-actions"><button className="btn ai" disabled={busy} onClick={()=>runRphAi(false)}><Sparkles size={16}/>{busy?'Sedang menjana…':'Jana objektif + pedagogi + aktiviti'}</button><button className="btn secondary" disabled={busy} onClick={()=>runRphAi(true)}><WandSparkles size={16}/> Lengkapkan ruang kosong sahaja</button></div>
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
      {activeClass ? <><div className="assessment-bar"><div className="assessment-select-row"><label className="field"><span>Standard Pembelajaran / Tajuk Pentaksiran</span><select value={activeAssessment?.id || ''} onChange={e=>setSelectedAssessment(e.target.value)}><option value="">Pilih SP</option>{activeClass.assessments.map(a=><option value={a.id} key={a.id}>{a.sp} · {a.title}</option>)}</select></label>{activeAssessment&&<button className="icon-btn danger delete-record-btn" title="Padam SP / tajuk pentaksiran" onClick={()=>deleteAssessment(activeAssessment.id)}><Trash2 size={16}/></button>}</div><div className="form-grid two assessment-add"><Field label="Standard Pembelajaran baharu" value={newAssessmentSp} onChange={setNewAssessmentSp} placeholder="Contoh: 2.1.1"/><Field label="Tajuk pentaksiran" value={newAssessmentTitle} onChange={setNewAssessmentTitle} placeholder="Contoh: Membaca petikan"/><button className="btn small primary" onClick={addAssessment}><Plus size={14}/> Tambah SP</button></div></div>
      {activeAssessment ? <div className="pbd-table-wrap"><table className="pbd-table"><thead><tr><th>Bil.</th><th>Nama Murid</th><th>TP1</th><th>TP2</th><th>TP3</th><th>TP4</th><th>TP5</th><th>TP6</th><th>Padam TP</th></tr></thead><tbody>{activeClass.students.map((student,i)=><tr key={student.id}><td>{i+1}</td><td className="student-name">{student.name}</td>{[1,2,3,4,5,6].map(tp=><td key={tp}><button className={`tp-button ${activeAssessment.records[student.id]===tp?'selected tp'+tp:''}`} onClick={()=>setTp(student.id,tp)} aria-label={`${student.name} TP${tp}`}>{activeAssessment.records[student.id]===tp?<Check size={14}/>:<span>TP{tp}</span>}</button></td>)}<td><button className="icon-btn danger mini-delete" title={`Kosongkan TP ${student.name}`} onClick={()=>clearTpRecord(student.id)} disabled={activeAssessment.records[student.id]==null}><Trash2 size={14}/></button></td></tr>)}</tbody></table></div> : <Empty title="Tambah Standard Pembelajaran" text="Tambah SP atau tajuk pentaksiran untuk mula merekod TP murid."/>}</> : <Empty title="Belum ada kelas" text="Cipta kelas dan masukkan nama murid untuk mula menggunakan Rekod PBD."/>}
      <div className="note-strip"><AlertCircle size={16}/> Paparan laman web menggunakan butang TP1–TP6 (Format B). Eksport CSV disusun sebagai matriks murid × SP (Format A). Gunakan ikon tong sampah untuk membuang data yang tersalah isi.</div>
      <div className="panel work-samples-panel"><div className="panel-heading"><div><span className="panel-icon peach"><ImagePlus size={18}/></span><div><h3>Hasil Kerja Murid</h3><p>Kumpulkan foto lembaran kerja, projek dan aktiviti BM/PSV.</p></div></div><span className="count-pill">{(data.workSamples||[]).length} bahan</span></div><div className="form-grid two"><Field label="Tajuk / nama aktiviti" value={sampleTitle} onChange={setSampleTitle} placeholder="Contoh: Kolaj alam semula jadi"/><label className="field"><span>Mata pelajaran</span><select value={sampleSubject} onChange={e=>setSampleSubject(e.target.value)}><option>Bahasa Melayu</option><option>Pendidikan Seni Visual</option><option>Lain-lain</option></select></label><label className="field"><span>Kelas (pilihan)</span><select value={sampleClassId} onChange={e=>{setSampleClassId(e.target.value);setSampleStudentId('');}}><option value="">Umum / tidak khusus</option>{data.classes.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label className="field"><span>Nama murid (pilihan)</span><select value={sampleStudentId} onChange={e=>setSampleStudentId(e.target.value)} disabled={!sampleClassId}><option value="">Semua murid / umum</option>{(data.classes.find(c=>c.id===sampleClassId)?.students||[]).map(st=><option key={st.id} value={st.id}>{st.name}</option>)}</select></label></div><Field label="Catatan" value={sampleNote} onChange={setSampleNote} placeholder="Catatan ringkas tentang hasil kerja..."/><label className="field"><span>Gambar hasil kerja (JPEG, PNG atau WebP)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{setSampleImage(await compressImageFile(f));}catch(err){setNotice(err instanceof Error?err.message:'Gagal memuat naik imej.');}}}/></label>{sampleImage&&<div className="sample-preview"><img src={sampleImage} alt="Pratonton hasil kerja"/><button className="btn secondary small" onClick={()=>setSampleImage('')}>Buang gambar</button></div>}<button className="btn primary" disabled={!sampleTitle.trim()||!sampleImage} onClick={()=>{const item:WorkSample={id:makeId(),title:sampleTitle.trim(),subject:sampleSubject,classId:sampleClassId,studentId:sampleStudentId,date:today(),note:sampleNote,imageData:sampleImage,createdAt:new Date().toISOString()};const next={...data,workSamples:[item,...(data.workSamples||[])]};commit(next);setSampleTitle('');setSampleNote('');setSampleImage('');setSampleStudentId('');setNotice('Hasil kerja murid berjaya disimpan.');}}><Plus size={15}/> Simpan Hasil Kerja</button><div className="work-sample-grid">{(data.workSamples||[]).map(item=><article className="work-sample-card" key={item.id}><img src={item.imageData} alt={item.title}/><div><b>{item.title}</b><small>{item.subject} · {item.date}</small><small>{data.classes.find(c=>c.id===item.classId)?.name||'Umum'}{item.studentId?` · ${data.classes.find(c=>c.id===item.classId)?.students.find(st=>st.id===item.studentId)?.name||''}`:''}</small>{item.note&&<p>{item.note}</p>}<button className="icon-btn danger" onClick={()=>commit({...data,workSamples:(data.workSamples||[]).filter(x=>x.id!==item.id)})}><Trash2 size={14}/> Padam</button></div></article>)}</div></div>
    </div><div className="pbd-side"><div className="panel"><div className="panel-heading"><div><span className="panel-icon mint"><Users size={18}/></span><div><h3>Tambah Kelas</h3><p>Setiap kelas disimpan berasingan.</p></div></div></div><Field label="Nama kelas" value={newClassName} onChange={setNewClassName} placeholder="Contoh: Tahun 4 Arif"/><label className="field"><span>Mata pelajaran</span><select value={newClassSubject} onChange={e=>setNewClassSubject(e.target.value)}><option>Bahasa Melayu</option><option>Pendidikan Seni Visual</option></select></label><Field label="Nama murid (satu nama setiap baris)" value={newStudentNames} onChange={setNewStudentNames} type="textarea" rows={5} placeholder={'Ahmad Danish\nNur Aisyah\nMuhammad Harith'}/><button className="btn primary full" onClick={createClass}><Plus size={15}/> Simpan Kelas Baharu</button></div>
      {activeClass && <div className="panel"><h3>Tambah Murid ke Kelas</h3><Field label="Nama murid (satu nama setiap baris)" value={newStudentNames} onChange={setNewStudentNames} type="textarea" rows={4}/><button className="btn secondary full" onClick={()=>addStudents(activeClass.id)}><Users size={15}/> Tambah Murid</button></div>}
      <div className="panel"><div className="panel-heading"><div><h3>Senarai Kelas</h3><p>Pilih kelas atau buang kelas yang salah.</p></div></div>{data.classes.length ? data.classes.map(c=><div className={`class-list-row ${activeClass?.id===c.id?'active':''}`} key={c.id}><button className="class-list-select" onClick={()=>{setSelectedClass(c.id);setSelectedAssessment('');}}><span className="class-dot"/><span><b>{c.name}</b><small>{c.students.length} murid · {c.assessments.length} SP</small></span><ChevronRight size={15}/></button><button className="icon-btn danger class-delete" title={`Padam kelas ${c.name}`} onClick={()=>deletePbdClass(c.id)}><Trash2 size={15}/></button></div>) : <p className="muted">Belum ada kelas disimpan.</p>}</div></div></div>
  </>;

  const renderAttendance = () => {
    const students = attendanceClass?.students || [];
    const orderedStudents = [...seatOrder.map(id => students.find(s => s.id === id)).filter(Boolean), ...students.filter(s => !seatOrder.includes(s.id))] as typeof students;
    const themes: { id: AvatarTheme; label: string }[] = [{ id: 'chibi', label: 'Chibi Pastel' }, { id: 'storybook', label: 'Storybook' }, { id: 'clay', label: '3D Clay' }, { id: 'anime', label: 'Anime Pastel' }];
    const recentSessions = attendanceData.sessions.filter(s => !attendanceClass || s.classId === attendanceClass.id).sort((a,b) => b.date.localeCompare(a.date)).slice(0,6);
    return <>
      <SectionTitle eyebrow="PENGURUSAN KELAS" title="Kehadiran Murid" description="Rekod kehadiran mengikut subjek dan tarikh. Susun atur meja disimpan secara berasingan untuk setiap kelas." action={<button className="btn secondary" onClick={()=>setSeatEditorOpen(v=>!v)} disabled={!attendanceClass}><Armchair size={16}/>{seatEditorOpen?'Selesai Susun':'Susun Meja'}</button>}/>
      <div className="attendance-summary-grid"><div className="attendance-stat present"><span>Hadir</span><b>{attendancePresentCount}</b><small>daripada {attendanceTotal} murid</small></div><div className="attendance-stat absent"><span>Tidak Hadir</span><b>{Math.max(0,attendanceTotal-attendancePresentCount)}</b><small>murid tidak hadir</small></div><div className="attendance-stat total"><span>Jumlah Murid</span><b>{attendanceTotal}</b><small>kelas dipilih</small></div><div className="attendance-stat percent"><span>Peratus Kehadiran</span><b>{attendancePercent.toFixed(1)}%</b><div className="attendance-progress"><i style={{width:`${attendancePercent}%`}}/></div></div></div>
      <div className="panel attendance-toolbar"><label className="field"><span>Subjek</span><select value={attendanceSubject} onChange={e=>setAttendanceSubject(e.target.value)}>{['Bahasa Melayu','Pendidikan Seni Visual','Bahasa Inggeris','Matematik','Sains','Pendidikan Islam','Pendidikan Moral','Sejarah','Lain-lain'].map(x=><option key={x}>{x}</option>)}</select></label><label className="field"><span>Kelas</span><select value={attendanceClass?.id || ''} onChange={e=>setAttendanceClassId(e.target.value)}><option value="">Pilih kelas</option>{data.classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><Field label="Tarikh kelas" type="date" value={attendanceDate} onChange={setAttendanceDate}/><label className="field"><span>Tema kartun</span><select value={attendanceTheme} onChange={e=>{const theme=e.target.value as AvatarTheme;setAttendanceTheme(theme);saveSeatingPlan(seatOrder,theme);}}>{themes.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label><button className="btn primary" onClick={saveAttendance} disabled={!attendanceClass}><Save size={16}/> Simpan Kehadiran</button></div>
      <div className="attendance-theme-row"><div><b>Pilih gaya ilustrasi murid</b><small>Avatar berubah mengikut tema tanpa mengubah rekod kehadiran atau susunan meja.</small></div><div className="theme-chips">{themes.map(t=><button key={t.id} className={`theme-chip ${attendanceTheme===t.id?'active':''}`} onClick={()=>{setAttendanceTheme(t.id);saveSeatingPlan(seatOrder,t.id);}}>{t.label}</button>)}</div></div>
      {!attendanceClass ? <div className="panel"><Empty title="Belum ada kelas" text="Cipta kelas dan senarai murid dahulu melalui modul Rekod PBD. Senarai yang sama akan digunakan di sini."/><button className="btn primary" onClick={()=>go('pbd')}>Buka Rekod PBD</button></div> : <div className="attendance-layout"><div className="classroom-panel panel"><div className="classroom-heading"><div><span className="eyebrow">PELAN TEMPAT DUDUK</span><h3>{attendanceClass.name}</h3><small>{attendanceSubject} · {new Date(`${attendanceDate}T12:00:00`).toLocaleDateString('ms-MY',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</small></div><div className="classroom-actions"><label className="btn secondary small"><ImagePlus size={15}/> Muat naik pelan<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>uploadSeatBackground(e.target.files?.[0])}/></label><button className="btn secondary small" onClick={()=>{const order=students.map(s=>s.id);setSeatOrder(order);saveSeatingPlan(order);}}><GripVertical size={15}/> Susun semula</button></div></div>
        <div className={`classroom-canvas theme-${attendanceTheme}`} style={seatBackground?{backgroundImage:`linear-gradient(#fff9,#fff9),url(${seatBackground})`}:undefined}><div className="classroom-board">PAPAN PUTIH · HADAPAN KELAS</div><div className="student-seating-grid">{orderedStudents.map((student,index)=>{const present=attendancePresentIds.includes(student.id);return <div key={student.id} className={`student-seat ${present?'is-present':'is-absent'} ${seatEditorOpen?'seat-editing':''}`} draggable={seatEditorOpen} onDragStart={()=>setDragStudentId(student.id)} onDragOver={e=>{if(seatEditorOpen)e.preventDefault();}} onDrop={e=>{e.preventDefault();moveSeat(dragStudentId,student.id);setDragStudentId('');}} onClick={()=>!seatEditorOpen&&toggleAttendance(student.id)} title={seatEditorOpen?'Seret untuk menukar tempat':present?'Klik untuk tandakan tidak hadir':'Klik untuk tandakan hadir'}><div className="student-avatar-wrap">{present?<img className="student-clipart-avatar" src={`/avatars/${attendanceData.plans[attendanceClass.id]?.avatars?.[student.id] || autoAvatar(student.name)}.png`} alt={`Avatar ${student.name}`}/>:<div className="absent-silhouette"><Users size={27}/></div>}</div><div className="student-desk"><span>{student.name}</span></div><label className="student-avatar-select" title="Ubah avatar murid"><span>Avatar</span><select aria-label={`Avatar ${student.name}`} value={attendanceData.plans[attendanceClass.id]?.avatars?.[student.id] || autoAvatar(student.name)} onClick={e=>e.stopPropagation()} onChange={e=>setStudentAvatar(student.id,e.target.value as StudentAvatarId)}>{avatarOptions.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>{!present&&<small className="absent-label">Tidak hadir</small>}{seatEditorOpen&&<span className="drag-handle"><GripVertical size={13}/></span>}</div>;})}</div>{seatEditorOpen&&<div className="seat-edit-hint">Mod susun meja aktif: seret kad murid ke tempat baharu. Susunan disimpan untuk kelas ini sahaja.</div>}</div>
        <div className="attendance-legend"><span><i className="legend-present"/> Hadir – klik untuk tandakan tidak hadir</span><span><i className="legend-absent"/> Tidak hadir – klik untuk tandakan hadir</span></div></div><aside className="attendance-side"><div className="panel"><div className="panel-heading"><div><span className="panel-icon mint"><CalendarCheck size={18}/></span><div><h3>Rekod Kehadiran</h3><p>Disimpan mengikut kelas, subjek dan tarikh.</p></div></div></div>{recentSessions.length?recentSessions.map(session=><div className="attendance-history-row" key={session.id}><div><b>{session.subject}</b><small>{session.className} · {session.date}</small></div><span>{session.presentIds.length}/{session.presentIds.length+session.absentIds.length} hadir</span></div>):<Empty title="Belum ada rekod" text="Tekan Simpan Kehadiran untuk menyimpan sesi pertama."/>}</div><div className="panel attendance-help"><h3>Panduan ringkas</h3><p>1. Pilih subjek, kelas dan tarikh.</p><p>2. Klik avatar murid yang tidak hadir. Avatar akan digantikan dengan ruang tempat duduk kosong.</p><p>3. Tekan Simpan Kehadiran selepas selesai.</p><p>4. Gunakan Susun Meja untuk drag-and-drop murid atau muat naik pelan tempat duduk kelas.</p><p>Susunan meja dan tema kartun disimpan berasingan mengikut kelas dalam browser ini.</p></div></aside></div>}
    </>;
  };

  const renderCalendar = () => {
    const state = data.profile.state || 'Kelantan'; const holidayEvents = year === 2027 ? builtInHolidays2027(state) : []; const monthEvents = [...holidayEvents, ...sortedEvents].filter(e => e.date.slice(0,7) === `${year}-${String(month+1).padStart(2,'0')}`);
    return <><SectionTitle eyebrow="PENGURUSAN PRAKTIKUM" title="Kalendar Praktikum" description="Kalendar KPM 2027, cuti umum dan perayaan mengikut negeri, serta catatan aktiviti praktikum."/><div className="panel calendar-state-setting"><label className="field"><span>Negeri sekolah</span><select value={state} onChange={e=>commit({...data,profile:{...data.profile,state:e.target.value}})}>{SCHOOL_STATES.map(x=><option key={x}>{x}</option>)}</select></label><div><b>Kumpulan {schoolGroup(state)}</b><small> Kalendar akademik KPM 2027 dipaparkan secara automatik mengikut negeri.</small></div></div><div className="calendar-layout"><div className="panel calendar-large"><div className="panel-heading"><div><span className="panel-icon peach"><CalendarDays size={20}/></span><div><h3>{new Date(year,month).toLocaleDateString('ms-MY',{month:'long',year:'numeric'})}</h3><p>{monthEvents.length} aktiviti bulan ini</p></div></div><div className="month-actions"><button onClick={()=>{const d=new Date(year,month-1);setMonth(d.getMonth());setYear(d.getFullYear());}}><ChevronLeft/></button><button onClick={()=>{const d=new Date(year,month+1);setMonth(d.getMonth());setYear(d.getFullYear());}}><ChevronRight/></button></div></div><CalendarGrid year={year} month={month} events={monthEvents} onPick={setEventDate} large/><div className="calendar-legend"><span><i className="dot blue"/> Pengajaran</span><span><i className="dot mint"/> Cuti Sekolah KPM</span><span><i className="dot peach"/> Cuti Umum</span><span><i className="dot pink"/> Cuti Tambahan KPM</span><span><i className="dot purple"/> Cuti Negeri</span><span><i className="dot yellow"/> Aktiviti peribadi/sekolah</span></div></div><div className="calendar-side"><div className="panel"><div className="panel-heading"><div><span className="panel-icon pink"><Plus size={19}/></span><div><h3>Tambah Aktiviti</h3><p>Rekod peristiwa mengikut tarikh sebenar.</p></div></div></div><Field label="Tarikh aktiviti" type="date" value={eventDate} onChange={setEventDate}/><label className="field"><span>Kategori</span><select value={eventCategory} onChange={e=>setEventCategory(e.target.value)}>{Object.keys(categoryColors).map(c=><option key={c}>{c}</option>)}</select></label><Field label="Catatan aktiviti" value={eventNote} onChange={setEventNote} type="textarea" rows={4} placeholder="Contoh: Sambutan Hari Raya sekolah"/><button className="btn primary full" onClick={addEvent}><Plus size={15}/> Simpan Catatan</button></div><div className="panel"><div className="panel-heading"><div><h3>Senarai Aktiviti</h3><p>Disusun mengikut tarikh menaik.</p></div><span className="count-pill">{sortedEvents.length}</span></div>{[...holidayEvents,...sortedEvents].sort((a,b)=>a.date.localeCompare(b.date)).length ? [...holidayEvents,...sortedEvents].sort((a,b)=>a.date.localeCompare(b.date)).map(e=><div className="event-row" key={e.id}><div className={`event-date ${categoryColors[e.category]||'blue'}`}>{new Date(`${e.date}T12:00:00`).toLocaleDateString('ms-MY',{day:'2-digit',month:'short'})}</div><div><b>{e.note}</b><small>{e.category} · {new Date(`${e.date}T12:00:00`).toLocaleDateString('ms-MY',{weekday:'long',year:'numeric'})}</small></div>{!['Cuti Sekolah KPM','Cuti Umum','Cuti Tambahan KPM','Cuti Negeri'].includes(e.category)&&<button className="icon-btn danger" onClick={()=>deleteEvent(e.id)}><Trash2 size={15}/></button>}</div>) : <Empty title="Belum ada catatan" text="Aktiviti yang direkod akan muncul di sini."/>}</div></div></div></>;
  };

  const renderTemplates = () => <><SectionTitle eyebrow="TEMPLATE & DOKUMEN" title="Analisis Template AI" description="Muat naik template RPH atau jurnal anda. AI akan membaca susunan seksyen, medan dan jadual untuk dijadikan panduan format." action={<button className="btn secondary" onClick={()=>go('academic')}><ArrowRight size={15}/> Kembali ke RPH</button>}/><div className="template-layout"><div className="panel"><div className="panel-heading"><div><span className="panel-icon lavender"><Upload size={19}/></span><div><h3>Muat naik template</h3><p>Fail PDF atau DOCX.</p></div></div></div><Field label="Nama template" value={templateName} onChange={setTemplateName} placeholder="Contoh: Template RPH BM saya"/><label className="field"><span>Kategori</span><select value={templateCategory} onChange={e=>setTemplateCategory(e.target.value)}><option value="akademik">RPH Akademik</option><option value="kokurikulum">RPH Kokurikulum</option><option value="jurnal">Jurnal</option></select></label><label className="upload-box"><Upload size={25}/><b>{templateFileName || 'Pilih fail template'}</b><span>PDF / DOCX · Kandungan akan diekstrak untuk analisis AI</span><input type="file" accept=".pdf,.docx,.txt" onChange={e=>e.target.files?.[0]&&analyzeTemplate(e.target.files[0])}/></label><div className="or-divider">atau tampal teks template</div><Field label="Teks template" value={templateText} onChange={setTemplateText} type="textarea" rows={8}/><button className="btn ai full" disabled={busy} onClick={()=>analyzeTemplate()}><Sparkles size={16}/>{busy?'Sedang menganalisis…':'Analisis Struktur dengan AI'}</button></div><div className="panel"><h3>Hasil analisis</h3>{templateAnalysis ? <><div className="analysis-result"><span className="tag purple">{templateAnalysis.orientation}</span><h4>{templateAnalysis.name}</h4><b>Seksyen dikesan</b><ol>{templateAnalysis.sections.map((s,i)=><li key={i}>{s}</li>)}</ol><b>Jadual dikesan</b><ul>{templateAnalysis.tables.map((s,i)=><li key={i}>{s}</li>)}</ul><p>{templateAnalysis.instructions}</p></div><button className="btn primary full" onClick={saveTemplate}><Check size={16}/> Simpan Panduan Template</button></> : <Empty title="Belum ada analisis" text="Pilih template untuk melihat struktur yang dikenal pasti oleh AI."/>}</div></div><div className="panel saved-docs"><h3>Template Dianalisis</h3>{data.templates.length ? data.templates.map(t=><div className="saved-row" key={t.id}><div className="file-badge lavender"><FileText size={17}/></div><div><b>{t.name}</b><small>{t.category} · {t.orientation} · {t.sections.length} seksyen</small></div><button className="icon-btn danger" onClick={()=>commit({...data,templates:data.templates.filter(x=>x.id!==t.id)})}><Trash2 size={15}/></button></div>) : <Empty title="Belum ada template tersimpan" text="Template yang dianalisis akan disenaraikan di sini."/>}</div></>;

  const renderReferences = () => {
    const docs = data.referenceDocs || [];
    return <>
      <SectionTitle eyebrow="SUMBER KURIKULUM" title="Dokumen Rujukan AI" description="Muat naik DSKP, RPT dan buku teks supaya AI boleh mengekstrak serta merujuk kandungannya ketika menjana RPH."/>
      <div className="panel">
        <div className="panel-heading"><div><span className="panel-icon blue"><BookOpen size={18}/></span><div><h3>Tambah dokumen</h3><p>Fail PDF, DOCX atau TXT. PDF imbasan tanpa teks memerlukan OCR sebelum boleh dianalisis.</p></div></div></div>
        <div className="form-grid two">
          <label className="field"><span>Kategori dokumen</span><select id="reference-category" defaultValue="DSKP"><option>DSKP</option><option>RPT</option><option>Buku Teks</option><option>Lain-lain</option></select></label>
          <label className="upload-box"><Upload size={20}/> Pilih dokumen rujukan<span>PDF / DOCX / TXT</span><input type="file" accept=".pdf,.docx,.txt,.md" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);try{const text=await extractFileText(file);if(!text.trim())throw new Error('Tiada teks dapat diekstrak. Jika PDF ialah imbasan, jalankan OCR dahulu.');const category=(document.getElementById('reference-category') as HTMLSelectElement)?.value as any;const next=[...docs,{id:makeId(),name:file.name,category,text,addedAt:new Date().toISOString()}];commit({...data,referenceDocs:next});setNotice(`${file.name} berjaya diekstrak dan disimpan untuk rujukan AI.`);}catch(err){setNotice(err instanceof Error?err.message:'Gagal membaca dokumen.');}finally{setBusy(false);e.target.value='';}}}/></label>
        </div>{busy&&<p className="muted">Sedang membaca dokumen…</p>}
      </div>
      <div className="panel">
        <div className="panel-heading"><div><span className="panel-icon lavender"><FileText size={18}/></span><div><h3>Perpustakaan dokumen</h3><p>{docs.length} dokumen tersedia sebagai konteks AI.</p></div></div></div>
        {docs.length ? docs.map(doc=><div className="reference-row" key={doc.id}><span className="file-badge"><FileText size={17}/></span><div><b>{doc.name}</b><small>{doc.category} · {doc.text.length.toLocaleString('ms-MY')} aksara diekstrak</small><p>{doc.text.slice(0,220)}{doc.text.length>220?'…':''}</p></div><button className="icon-btn danger" title="Padam dokumen" onClick={()=>commit({...data,referenceDocs:docs.filter(x=>x.id!==doc.id)})}><Trash2 size={15}/></button></div>) : <Empty title="Belum ada dokumen" text="Muat naik DSKP, RPT atau buku teks untuk mula membina rujukan AI."/>}
      </div>
    </>;
  };

  const renderGroup = () => {const groups=data.groups?.length?data.groups:(data.group?[data.group]:[]);const selected=groups.find(g=>g.id===activeGroupId)||groups[0];const group=selected||{id:'',className:'',name:'',logo:'',members:[],coins:0,capacity:100};const updateGroup=(patch:Partial<typeof group>)=>{const updated=groups.map(g=>g.id===group.id?{...g,...patch}:g);commit({...data,groups:updated,group:updated[0]});};const pct=Math.min(100,Math.round(group.coins/Math.max(1,group.capacity)*100));return <><SectionTitle eyebrow="RUANG KOLABORASI" title="Kumpulan & Ganjaran" description="Urus beberapa kumpulan mengikut kelas. Setiap kumpulan mempunyai ahli dan tabung koin tersendiri."/><div className="panel group-manager"><div className="group-create"><Field label="Nama kumpulan baharu" value={newGroupName} onChange={setNewGroupName} placeholder="Contoh: Kumpulan Kristal"/><Field label="Kelas" value={newGroupClass} onChange={setNewGroupClass} placeholder="Contoh: Tahun 5 Setia"/><button className="btn primary" onClick={()=>{if(!newGroupName.trim())return;const g={id:makeId(),className:newGroupClass.trim(),name:newGroupName.trim(),logo:'',members:[],coins:0,capacity:100};const next=[...groups,g];commit({...data,groups:next,group:next[0]});setActiveGroupId(g.id);setNewGroupName('');setNewGroupClass('');}}>＋ Cipta kumpulan</button></div><div className="group-tabs">{groups.map(g=><button key={g.id} className={`group-tab ${g.id===group.id?'active':''}`} onClick={()=>setActiveGroupId(g.id)}><b>{g.name}</b><small>{g.className||'Kelas belum ditetapkan'}</small></button>)}</div></div>{groups.length===0?<div className="panel">Belum ada kumpulan. Cipta kumpulan pertama di atas.</div>:<div className="group-layout"><div className="panel"><div className="group-identity"><div className="group-logo">{group.logo?<img src={group.logo} alt="Logo kumpulan"/>:<Users size={34}/>}</div><div><h3>{group.name}</h3><small>{group.className||'Kelas belum ditetapkan'}</small></div></div><Field label="Nama kumpulan" value={group.name} onChange={v=>updateGroup({name:v})}/><Field label="Kelas" value={group.className} onChange={v=>updateGroup({className:v})}/><label className="upload-box"><ImagePlus size={19}/> Upload / tukar logo kumpulan<span>PNG, JPG atau WEBP</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;const reader=new FileReader();reader.onload=()=>updateGroup({logo:String(reader.result||'')});reader.readAsDataURL(f);}}/></label><h3>Ahli kumpulan</h3><Field label="Tambah nama ahli (satu nama setiap baris)" value={newGroupMembers} onChange={setNewGroupMembers} type="textarea" rows={3} placeholder="Nama ahli 1&#10;Nama ahli 2"/><button className="btn primary" onClick={()=>{const names=newGroupMembers.split('\n').map(x=>x.trim()).filter(Boolean);if(!names.length)return;updateGroup({members:[...group.members,...names]});setNewGroupMembers('');}}>＋ Tambah ahli</button><div className="member-list">{group.members.map((m,i)=><div className="member-row" key={`${m}-${i}`}><span className="avatar">{m.slice(0,1).toUpperCase()}</span><b>{m}</b><button className="icon-btn danger" onClick={()=>updateGroup({members:group.members.filter((_,j)=>j!==i)})}><Trash2 size={14}/></button></div>)}</div><button className="btn secondary" onClick={()=>{if(confirm('Padam kumpulan ini?')){const next=groups.filter(g=>g.id!==group.id);commit({...data,groups:next,group:next[0]});setActiveGroupId(next[0]?.id||'');}}}>Padam kumpulan</button></div><div className="panel jar-panel"><div className="jar-heading"><div><span className="panel-icon peach"><Heart size={18}/></span><h3>Balang Ganjaran</h3><p>Koin untuk {group.name}.</p></div><strong>{pct}%</strong></div><div className="jar-visual"><div className="jar-fill" style={{height:`${pct}%`}}/><div className="jar-count">{group.coins} / {group.capacity}<small>KOIN</small></div></div><div className="form-grid two"><Field label="Koin semasa" type="number" value={String(group.coins)} onChange={v=>updateGroup({coins:Math.max(0,Number(v)||0)})}/><Field label="Kapasiti balang" type="number" value={String(group.capacity)} onChange={v=>updateGroup({capacity:Math.max(1,Number(v)||1)})}/></div><div className="button-row"><button className="btn primary" onClick={()=>updateGroup({coins:group.coins+1})}>＋ 1 koin</button><button className="btn secondary" onClick={()=>updateGroup({coins:group.coins+5})}>＋ 5 koin</button><button className="btn secondary" onClick={()=>updateGroup({coins:0})}>Kosongkan balang</button></div>{group.coins>=group.capacity&&<div className="note-strip"><CheckCircle2 size={16}/> Tahniah! Balang ganjaran sudah penuh.</div>}</div></div>}</>;};

  const renderSettings = () => <><SectionTitle eyebrow="PREFERENCES" title="Tetapan & Backup" description="Setiap guru menggunakan Gemini API dan Firebase Project sendiri. Konfigurasi disimpan dalam browser ini sahaja."/><div className="settings-grid"><div className="panel"><div className="panel-heading"><div><span className="panel-icon blue"><GraduationCap size={19}/></span><div><h3>Profil Praktikum</h3><p>Maklumat untuk dokumen dan ruang kerja.</p></div></div></div><Field label="Nama guru pelatih" value={data.profile.name} onChange={v=>commit({...data,profile:{...data.profile,name:v}})} placeholder="Nama penuh"/><Field label="Sekolah praktikum" value={data.profile.school} onChange={v=>commit({...data,profile:{...data.profile,school:v}})} placeholder="Nama sekolah"/><Field label="IPG / Institusi" value={data.profile.institute} onChange={v=>commit({...data,profile:{...data.profile,institute:v}})} placeholder="Nama institusi"/></div>
    <div className="panel"><div className="panel-heading"><div><span className="panel-icon mint"><Cloud size={19}/></span><div><h3>Firebase Cloud Sync</h3><p>Konfigurasi Firebase telah disertakan dalam projek website.</p></div></div><span className={`tag ${firebaseConfigured?'mint':'yellow'}`}>{firebaseConfigured?'Configured':'Tidak tersedia'}</span></div>
      <p className="muted small-note">Guru tidak perlu memasukkan konfigurasi Firebase setiap kali website dikemas kini atau dibuka pada peranti lain. Log masuk menggunakan akaun Firebase untuk menyegerakkan data. Keselamatan data dikawal melalui Firebase Authentication dan Firestore Security Rules.</p>
      {user ? <div className="provider-row"><span>Log masuk: {user.email}</span><button className="btn secondary" onClick={logout}><LogOut size={15}/> Log keluar</button></div> : <button className="btn primary full" onClick={()=>setAuthOpen(true)} disabled={!firebaseConfigured}><LogIn size={15}/> Log masuk / Daftar Firebase</button>}
    </div>
    <div className="panel"><div className="panel-heading"><div><span className="panel-icon lavender"><Sparkles size={19}/></span><div><h3>Gemini AI</h3><p>Gunakan API Key Gemini milik sendiri.</p></div></div><span className={`tag ${aiStatus.gemini?'mint':'yellow'}`}>{aiStatus.gemini?'Aktif':'Belum diset'}</span></div>
      <Field label="Gemini API Key" value={geminiApiKey} onChange={setGeminiApiKey} placeholder="Masukkan API Key daripada Google AI Studio" type="password"/>
      <Field label="Model Gemini" value={geminiModel} onChange={setGeminiModel} placeholder="Taip nama model, contoh: gemini-2.5-flash"/>
      <div className="button-row"><button className="btn secondary" onClick={testGemini} disabled={testingGemini}>{testingGemini?'Menguji…':'Uji sambungan'}</button><button className="btn primary" onClick={saveGemini}><Check size={15}/> Simpan Gemini</button></div>
      <p className="muted small-note">API Key disimpan dalam localStorage browser ini dan dihantar terus ke Google Gemini API. Jangan gunakan pada komputer awam. Setiap pengguna perlu mendapatkan API Key sendiri di Google AI Studio.</p>
    </div>
    <div className="panel"><div className="panel-heading"><div><span className="panel-icon lavender"><CalendarCheck size={19}/></span><div><h3>Countdown Dashboard</h3><p>Tetapkan tarikh di sini. Dashboard hanya memaparkan kad ringkas.</p></div></div></div>{(data.countdowns||[]).map((item,index)=><div className="countdown-setting" key={index}><Field label="Nama" value={item.label} onChange={v=>{const a=[...(data.countdowns||[])];a[index]={...a[index],label:v};commit({...data,countdowns:a});}}/><div className="form-grid two"><Field label="Tarikh mula" type="date" value={item.startDate} onChange={v=>{const a=[...(data.countdowns||[])];a[index]={...a[index],startDate:v};commit({...data,countdowns:a});}}/><Field label="Tarikh tamat" type="date" value={item.endDate} onChange={v=>{const a=[...(data.countdowns||[])];a[index]={...a[index],endDate:v};commit({...data,countdowns:a});}}/></div></div>)}</div>
    <div className="panel"><div className="panel-heading"><div><span className="panel-icon peach"><ArrowDownToLine size={19}/></span><div><h3>Backup & Pemulihan</h3><p>Sandarkan semua data RPH Smart.</p></div></div></div><button className="btn primary full" onClick={backup}><ArrowDownToLine size={15}/> Muat Turun Backup JSON</button><label className="btn secondary full restore-label"><Upload size={15}/> Pulihkan Backup JSON<input type="file" accept="application/json" onChange={e=>restore(e.target.files?.[0])}/></label><p className="muted small-note">Konfigurasi API dan Firebase tidak dimasukkan dalam backup data. Simpan konfigurasi secara berasingan jika bertukar browser atau laptop.</p></div></div></>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?'open':''}`}><div className="brand"><div className="brand-icon"><BookOpen size={27}/><Sparkles size={12}/></div><div><b>RPH Smart</b><small>Practicum Workspace</small></div><button className="mobile-close" onClick={()=>setMobileNav(false)}><X size={18}/></button></div><div className="profile-chip"><div className="avatar">{(data.profile.name || user?.email || 'N').slice(0,1).toUpperCase()}</div><div><b>{data.profile.name || 'Ruang Kerja Guru'}</b><small>{user ? 'Firebase Cloud Sync' : 'Praktikum · Sekolah Rendah'}</small></div><ChevronDown size={15}/></div><div className="nav-label">MENU UTAMA</div><nav>{navItems.map(item=><button key={item.id} className={`nav-item ${page===item.id?'active':''}`} onClick={()=>go(item.id)}><span className={`nav-icon ${item.tone}`}><item.icon size={18}/></span>{item.label}{page===item.id&&<span className="nav-active-dot"/>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-quote"><Sparkles size={16}/><b>Little steps, big progress.</b><small>Setiap catatan membawa anda lebih dekat kepada matlamat praktikum.</small></div><button className={`nav-item ${page==='settings'?'active':''}`} onClick={()=>go('settings')}><span className="nav-icon purple"><Settings size={18}/></span>Tetapan</button></div></aside>
    {mobileNav && <div className="mobile-scrim" onClick={()=>setMobileNav(false)}/>}
    <main className="main-area"><header className="topbar"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button><div className="topbar-title"><div className="eyebrow">RPH SMART <span>/</span> WORKSPACE</div><h1>{page==='templates'?'Template & Analisis AI':pageTitle}</h1></div><div className="topbar-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari RPH, jurnal, kelas atau aktiviti..."/></div><button className="top-icon" title="Notifikasi"><Bell size={18}/><i/></button><div className="top-date"><CalendarDays size={17}/><span>{new Date().toLocaleDateString('ms-MY',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span></div><button className="top-profile" onClick={()=>go('settings')}><div className="avatar">{(data.profile.name||'N').slice(0,1).toUpperCase()}</div><span><b>{data.profile.name||'Guru Pelatih'}</b><small>{user?'Cloud Sync':'Praktikum'}</small></span><ChevronDown size={15}/></button></header>
      <div className="page-content">{page==='dashboard'&&renderDashboard()}{page==='academic'&&renderAcademic()}{page==='koko'&&renderKoko()}{page==='journal'&&renderJournal()}{page==='pbd'&&renderPbd()}{page==='calendar'&&renderCalendar()}{page==='attendance'&&renderAttendance()}{page==='templates'&&renderTemplates()}{page==='references'&&renderReferences()}{page==='group'&&renderGroup()}{page==='classroom'&&<ClassroomManagement classes={data.classes}/>}{page==='settings'&&renderSettings()}</div>
      <footer className="app-footer"><span>RPH SMART</span><span>Elegant Multi-Pastel Workspace · V1.4</span><span>Made for your practicum journey <Heart size={12}/></span></footer>
    </main>
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
    {authOpen&&<div className="modal-backdrop"><div className="auth-modal"><button className="modal-close" onClick={()=>setAuthOpen(false)}><X/></button><div className="auth-icon"><Cloud/></div><h2>{isSignup?'Daftar akaun':'Log masuk Firebase'}</h2><p>Data RPH Smart akan disegerakkan dengan akaun anda.</p><Field label="E-mel" value={email} onChange={setEmail} type="email"/><Field label="Kata laluan" value={password} onChange={setPassword} type="password"/><button className="btn primary full" onClick={signIn}>{isSignup?'Daftar akaun':'Log masuk'}</button><button className="text-button centered" onClick={()=>setIsSignup(!isSignup)}>{isSignup?'Sudah ada akaun? Log masuk':'Belum ada akaun? Daftar'}</button></div></div>}
  </div>;
}

function StudentAvatar({ seed, theme }: { seed: string; theme: AvatarTheme }) {
  const hash = [...seed].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7);
  const skins = ['#F2C7A5','#DFA77F','#F6D6B8','#B97855','#EBC09A','#D99B78'];
  const hairs = ['#4B3029','#2D2528','#6B4637','#392B25','#8A5B3D','#26232A'];
  const shirts = ['#7298C7','#C77FA5','#83B69A','#D5A45E','#8C82C5','#6FAEB3'];
  const skin=skins[hash%skins.length], hair=hairs[Math.floor(hash/7)%hairs.length], shirt=shirts[Math.floor(hash/13)%shirts.length];
  const index = hash; const hijab=hash%9===1||hash%11===4||hash%13===7, style=Math.floor(hash/17)%3;
  return <svg className={`student-avatar-svg avatar-${theme}`} viewBox="0 0 92 88" role="img" aria-label="Ilustrasi murid kartun"><ellipse cx="46" cy="82" rx="27" ry="4" fill="#5F5870" opacity=".12"/><path d="M17 87 Q18 62 46 61 Q74 62 75 87Z" fill={shirt}/><path d="M37 64 L46 74 L55 64" fill="#fff" opacity=".9"/>{hijab?<><path d="M17 43 Q13 7 46 5 Q79 7 75 43 L80 79 Q64 69 46 76 Q27 70 12 79Z" fill={index%2?'#9B8ACB':'#7CB9B0'}/><path d="M27 31 Q27 13 46 12 Q65 13 65 31 L64 53 Q58 68 46 68 Q34 68 28 53Z" fill={skin}/></>:<><path d={style===0?'M18 43 Q12 4 46 5 Q81 5 74 45 L69 63 Q60 54 58 42 L28 44 Q27 56 21 64Z':style===1?'M16 39 Q14 6 46 5 Q80 7 76 42 Q67 30 67 23 Q48 37 24 28Z':'M18 42 Q13 7 46 6 Q78 8 75 43 L71 57 Q62 48 65 38 Q44 49 25 38 L22 57Z'} fill={hair}/><ellipse cx="46" cy="40" rx="24" ry="28" fill={skin}/><path d="M23 33 Q22 12 46 10 Q68 12 69 33 Q59 25 54 22 Q39 33 23 33Z" fill={hair}/></>}<ellipse cx="37" cy="42" rx="2.7" ry="3.5" fill="#302832"/><ellipse cx="55" cy="42" rx="2.7" ry="3.5" fill="#302832"/><circle cx="38" cy="41" r=".8" fill="#fff"/><circle cx="56" cy="41" r=".8" fill="#fff"/><path d="M41 54 Q46 58 51 54" fill="none" stroke="#B96669" strokeWidth="2" strokeLinecap="round"/><circle cx="29" cy="51" r="4" fill="#E98D94" opacity=".35"/><circle cx="63" cy="51" r="4" fill="#E98D94" opacity=".35"/>{theme==='anime'&&<path d="M30 34 Q37 27 43 34 M49 34 Q56 27 62 34" fill="none" stroke={hair} strokeWidth="2.2"/>}{theme==='storybook'&&<path d="M19 20 Q46 -1 73 20" fill="none" stroke="#E8C68A" strokeWidth="3"/>}{theme==='clay'&&<ellipse cx="46" cy="40" rx="28" ry="31" fill="none" stroke="#fff" strokeWidth="2" opacity=".45"/>}{theme==='chibi'&&<circle cx="69" cy="17" r="4" fill="#F2B6CE"/>}</svg>;
}

function CalendarGrid({ year, month, events, onPick, large = false }: { year: number; month: number; events: CalendarEvent[]; onPick: (date: string) => void; large?: boolean }) {
  const first = new Date(year, month, 1); const count = new Date(year, month + 1, 0).getDate(); const offset = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => i - offset + 1);
  const days = ['Isn','Sel','Rab','Kha','Jum','Sab','Aha'];
  return <div className={`calendar-grid ${large?'large':''}`}>{days.map(d=><div className="weekday" key={d}>{d}</div>)}{cells.map((d,i)=>{if(d<1||d>count)return <div className="calendar-day outside" key={i}/>;const date=`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const dayEvents=events.filter(e=>e.date===date);return <button className={`calendar-day ${date===today()?'today':''} ${dayEvents.length?'has-events':''}`} key={i} onClick={()=>onPick(date)}><span>{d}</span>{dayEvents.length>0&&<i className="event-dots">{dayEvents.slice(0,3).map((e,j)=><b className={categoryColors[e.category]||'blue'} key={j}/>)}</i>}</button>})}</div>;
}

function RphPreview({ rph }: { rph: Rph }) {
  const bm = rph.subject === 'Bahasa Melayu';
  return <article className={`document-preview ${bm?'portrait':'landscape'}`}><h2>RANCANGAN PENGAJARAN HARIAN</h2>{bm ? <><div className="numbered-details">{[['1. Mata Pelajaran',rph.subject],['2. Tahun',`${rph.year} ${rph.className}`.trim()],['3. Bilangan Murid',`${rph.pupils} orang${rph.absent ? ` Tidak hadir: ${rph.absent}` : ''}`],['4. Tarikh',rph.date],['5. Hari',rph.day],['6. Masa',`${rph.startTime} – ${rph.endTime}`],['7. Tema',rph.theme],['8. Tajuk',rph.topic],['9. Kemahiran Fokus',rph.focus]].map(([a,b])=><div key={a}><b>{a}</b><span>: {b||'________________'}</span></div>)}</div>{[['10. Standard Kandungan',rph.standardContent],['11. Standard Pembelajaran',rph.standardLearning],['12. Objektif Pembelajaran',rph.objectives],['13. Sistem Bahasa',rph.languageSystem],['14. Pengisian Kurikulum (EMK)',rph.curriculum],['15. Strategi Pengajaran dan Pembelajaran',rph.strategies],['17. Pengetahuan Sedia Ada',rph.priorKnowledge]].map(([a,b])=><section className="doc-section" key={a}><b>{a}</b><p>{b||'........................................................'}</p></section>)}<b>16. Bahan Bantu Mengajar</b><table><thead><tr><th>Bil.</th><th>Perkara</th><th>Kuantiti</th></tr></thead><tbody>{(rph.aids.filter(a=>a.item.trim()||a.quantity.trim()).length ? rph.aids.filter(a=>a.item.trim()||a.quantity.trim()) : [{item:'Tidak dinyatakan',quantity:'-'}]).map((a,i)=><tr key={i}><td>{a.item==='Tidak dinyatakan'?'-':i+1}</td><td>{a.item||' '}</td><td>{a.quantity}</td></tr>)}</tbody></table><b>18. Jadual Langkah PdP</b><table><thead><tr><th>Langkah/Masa</th><th>Isi Pelajaran</th><th>Aktiviti PdP</th><th>Catatan</th></tr></thead><tbody>{rph.steps.map((s,i)=><tr key={i}><td>{s.phase}<br/>{s.time}</td><td>{s.content}</td><td>{s.activity}</td><td>{s.notes}</td></tr>)}</tbody></table></> : <><table><tbody><tr><th>MATA PELAJARAN</th><td>{rph.subject}</td><th>TARIKH (HARI) & MASA</th><td>{rph.date} ({rph.day})<br/>{rph.startTime} – {rph.endTime}</td></tr><tr><th>KELAS</th><td>{rph.className||rph.year}</td><th>BILANGAN MURID</th><td>{rph.pupils}</td></tr><tr><th>BIDANG</th><td>{rph.field}</td><th>AKTIVITI</th><td>{rph.activity}</td></tr><tr><th>UNIT</th><td>{rph.unit}</td><th>TAJUK</th><td>{rph.topic}</td></tr></tbody></table><section className="doc-section"><b>STANDARD KANDUNGAN</b><p>{rph.standardContent}</p></section><section className="doc-section"><b>STANDARD PEMBELAJARAN</b><p>{rph.standardLearning}</p></section><section className="doc-section"><b>OBJEKTIF PEMBELAJARAN</b><p>{rph.objectives}</p></section><table><thead><tr><th>LANGKAH / MASA</th><th>ILUSTRASI</th><th>CADANGAN PELAKSANAAN PdP</th><th>CATATAN</th></tr></thead><tbody>{rph.steps.map((s,i)=><tr key={i}><td>{s.phase}<br/>{s.time}</td><td>{s.illustration}</td><td>{s.activity||s.content}</td><td>{s.notes}</td></tr>)}</tbody></table></> }<section className="doc-section"><b>Refleksi</b><p>{rph.reflection}</p></section><section className="doc-section"><b>Kekuatan</b><p>{rph.strengths}</p><b>Kelemahan</b><p>{rph.weaknesses}</p><b>Cadangan Penambahbaikan</b><p>{rph.improvements}</p><b>Ulasan Guru Pembimbing / Pensyarah Penyelia</b><p>{rph.supervisor}</p></section></article>;
}
function KokoPreview({ item }: { item: Koko }) { return <article className="document-preview landscape"><h2>RANCANGAN PENGAJARAN HARIAN KOKURIKULUM</h2><div className="numbered-details">{[['Mata Pelajaran',item.type],['Unit / Pasukan',item.unit],['Kelas',item.className],['Bilangan Murid',item.pupils],['Tarikh',item.date],['Masa',item.time],['Tempat',item.place],['Tajuk',item.topic],['Objektif Pembelajaran',item.objectives],['Pengetahuan Sedia Ada',item.priorKnowledge],['Kemahiran Insaniah',item.softSkills],['Nilai',item.values],['Bahan Bantu Mengajar',item.aids]].map(([a,b])=><div key={a}><b>{a}</b><span>: {b||'________________'}</span></div>)}</div><table><thead><tr><th>Langkah / Masa</th><th>Isi Pelajaran</th><th>Aktiviti PdP</th><th>Catatan (Nilai / BBM)</th></tr></thead><tbody>{item.steps.map((s,i)=><tr key={i}><td>{s.phase}<br/>{s.time}</td><td>{s.content}</td><td>{s.activity}</td><td>{s.notes}</td></tr>)}</tbody></table><section className="doc-section"><b>REFLEKSI PELAJAR</b><p>{item.reflection}</p><b>ULASAN PENSYARAH PENYELIA / GURU PEMBIMBING</b><p>{item.supervisor}</p></section></article>; }
function JournalPreview({ item }: { item: Journal }) { return <article className="document-preview portrait"><h2>JURNAL REFLEKTIF MINGGUAN PRAKTIKUM</h2><div className="numbered-details"><div><b>Minggu Praktikum</b><span>: {item.week}</span></div><div><b>Tarikh</b><span>: {item.date}</span></div><div><b>Tajuk Jurnal</b><span>: {item.title}</span></div></div>{[['1. Isu Yang Difokuskan',item.issue],['2. Analisis Isu Yang Difokuskan (Punca dan Kesan Isu)',item.analysis],['3. Kajian Lampau (Literature Review) Terhadap Isu',item.literature],['4. Cadangan dan Idea Penyelesaian Masalah',item.solution],['5. Tempoh Masa Penyelesaian',item.duration],['6. Tindakan Susulan',item.followUp],['7. Tarikh Tindakan Susulan Dilaksanakan',item.followUpDate],['8. Keberkesanan Langkah Yang Dicadangkan',item.effectiveness],['9. Kesimpulan / Refleksi',item.conclusion],['Rujukan',item.references]].map(([a,b])=><section className="doc-section" key={a}><b>{a}</b><p>{b||'........................................................................'}</p></section>)}</article>; }
