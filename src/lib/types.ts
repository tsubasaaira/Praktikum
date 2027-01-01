export type Subject = 'Bahasa Melayu' | 'Pendidikan Seni Visual';
export type Step = { phase: string; time: string; content: string; activity: string; notes: string; illustration?: string };
export type TeachingAid = { item: string; quantity: string };
export type Rph = {
  id: string; subject: Subject; year: string; className: string; pupils: string; absent: string;
  date: string; day: string; startTime: string; endTime: string; theme: string; topic: string; focus: string;
  field: string; unit: string; activity: string; standardContent: string; standardLearning: string;
  objectives: string; languageSystem: string; curriculum: string; strategies: string; priorKnowledge: string;
  steps: Step[]; aids: TeachingAid[]; reflection: string; strengths: string; weaknesses: string;
  improvements: string; supervisor: string; inspirationLinks?: string; inspirationImage?: string; createdAt: string; updatedAt: string;
};
export type Koko = {
  id: string; type: string; unit: string; className: string; pupils: string; date: string; time: string;
  place: string; topic: string; objectives: string; priorKnowledge: string; softSkills: string; values: string;
  aids: string; steps: Step[]; reflection: string; supervisor: string; createdAt: string; updatedAt: string;
};
export type Journal = {
  id: string; week: string; date: string; title: string; issue: string; analysis: string;
  literature: string; solution: string; duration: string; followUp: string; followUpDate: string;
  effectiveness: string; conclusion: string; references: string; createdAt: string; updatedAt: string;
};
export type PbdStudent = { id: string; name: string };
export type PbdAssessment = { id: string; title: string; sp: string; records: Record<string, number | null> };
export type PbdClass = { id: string; name: string; subject: string; year: string; students: PbdStudent[]; assessments: PbdAssessment[]; updatedAt: string };
export type CalendarEvent = { id: string; date: string; category: string; note: string; createdAt: string };
export type WorkSample = { id: string; title: string; subject: string; classId: string; studentId: string; date: string; note: string; imageData: string; createdAt: string };
export type TemplateGuide = { id: string; name: string; category: string; orientation: 'portrait' | 'landscape'; sections: string[]; tables: string[]; instructions: string; extractedText?: string };
export type ReferenceDocument = { id: string; name: string; category: 'DSKP' | 'RPT' | 'Buku Teks' | 'Lain-lain'; text: string; addedAt: string };
export type PracticumGroup = { id: string; className: string; name: string; logo: string; members: string[]; coins: number; capacity: number };
export type CountdownItem = { label: string; startDate: string; endDate: string };
export type AppData = { rph: Rph[]; koko: Koko[]; journals: Journal[]; classes: PbdClass[]; events: CalendarEvent[]; templates: TemplateGuide[]; profile: { name: string; school: string; institute: string; state?: string }; referenceDocs?: ReferenceDocument[]; group?: PracticumGroup; groups?: PracticumGroup[]; countdowns?: CountdownItem[]; workSamples?: WorkSample[] };

export const emptyData: AppData = {
  rph: [], koko: [], journals: [], classes: [], events: [], templates: [],
  profile: { name: '', school: '', institute: '', state: 'Kelantan' }, workSamples: [], referenceDocs: [], group: { id: 'group-default', className: '', name: 'Kumpulan Saya', logo: '', members: [], coins: 0, capacity: 100 }, groups: [{ id: 'group-default', className: '', name: 'Kumpulan Saya', logo: '', members: [], coins: 0, capacity: 100 }], countdowns: [{ label: 'Praktikum', startDate: '', endDate: '' }, { label: 'Internship', startDate: '', endDate: '' }],
};
