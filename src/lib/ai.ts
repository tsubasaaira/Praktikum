export type AiTask = 'generate-rph' | 'suggest-activities' | 'generate-koko' | 'generate-journal' | 'analyze-template';

export const GEMINI_KEY_STORAGE = 'rph-smart-gemini-api-key-v1';
export const GEMINI_MODEL_STORAGE = 'rph-smart-gemini-model-v1';
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export function readGeminiApiKey() {
  return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
}
export function readGeminiModel() {
  return localStorage.getItem(GEMINI_MODEL_STORAGE) || DEFAULT_GEMINI_MODEL;
}
export function saveGeminiSettings(apiKey: string, model: string) {
  if (apiKey.trim()) localStorage.setItem(GEMINI_KEY_STORAGE, apiKey.trim());
  else localStorage.removeItem(GEMINI_KEY_STORAGE);
  localStorage.setItem(GEMINI_MODEL_STORAGE, model.trim() || DEFAULT_GEMINI_MODEL);
}
export function getAiStatus() {
  return Promise.resolve({ gemini: Boolean(readGeminiApiKey()) });
}

const schemaText = 'Balas dalam JSON yang sah sahaja. Jangan gunakan markdown code fence. Pastikan semua nilai ialah teks atau array/objek yang diminta.';

function makePrompt(task: AiTask, input: any) {
  if (task === 'analyze-template') {
    return `${schemaText}\nAnda pakar menganalisis dokumen pendidikan. Analisis struktur templat yang diberi untuk kategori ${input?.category || 'akademik'}. Jangan cipta semula format. Kenal pasti tajuk, turutan seksyen, medan, jadual, orientasi, dan gaya susun atur.\nPulangkan JSON: {"name":"","category":"akademik|kokurikulum|jurnal","orientation":"portrait|landscape","sections":["..."],"tables":["..."],"instructions":""}.\nTEKS TEMPLATE:\n${String(input?.text || '').slice(0, 30000)}`;
  }
  if (task === 'generate-rph' || task === 'suggest-activities') {
    const aids = Array.isArray(input?.aids) ? input.aids.filter((item: any) => item && (String(item.item || '').trim() || String(item.quantity || '').trim())) : [];
    const aidInstruction = aids.length
      ? `BBM YANG DITETAPKAN OLEH GURU: ${JSON.stringify(aids)}. Gunakan bahan yang disenaraikan ini secara nyata dan konsisten dalam aktiviti serta catatan. Jangan menggantikan atau menambah BBM khusus yang tidak disenaraikan. Kuantiti yang diberi mesti dikekalkan.`
      : 'GURU TIDAK MENYENARAIKAN BBM KHUSUS. Jangan cipta senarai BBM atau mengisi jadual BBM. Reka aktiviti yang boleh dijalankan dengan penerangan lisan, pergerakan, interaksi dan sumber bilik darjah biasa tanpa bergantung pada bahan khas.';
    return `${schemaText}\nAnda pakar perancangan PdP sekolah rendah Malaysia dan perlu menghasilkan RPH yang boleh terus disemak oleh guru. Gunakan maklumat subjek, tahun, tajuk, kemahiran fokus, SK, SP, masa dan maklumat murid yang diberi.\n\nOBJEKTIF: Jika objektif telah diberikan, jadikan objektif itu asas aktiviti dan jangan ubah maksudnya. Jika objektif kosong, jana 2 hingga 3 objektif yang spesifik, boleh diukur, realistik dan sejajar secara langsung dengan Standard Pembelajaran. Gunakan kata kerja yang boleh diperhatikan. Jangan mereka atau mengubah SK/SP.\n\nMAKLUMAT PEDAGOGI: Jana Sistem Bahasa yang tepat dengan fokus PdP; Pengisian Kurikulum/EMK yang relevan sahaja; Strategi Pengajaran dan Pembelajaran yang sepadan dengan aktiviti; dan Pengetahuan Sedia Ada yang munasabah berdasarkan tajuk serta tahap murid. Jangan masukkan elemen yang tidak relevan semata-mata untuk memenuhkan ruang.\n\nBBM: ${aidInstruction}\n\nAKTIVITI: Bina aktiviti Set Induksi, langkah-langkah dan Penutup mengikut fasa serta masa yang diberi. Aktiviti mesti sejajar dengan objektif dan SP, menarik tetapi realistik untuk tempoh PdP. Bezakan tindakan guru dan murid dengan jelas. Isi pelajaran mesti menerangkan fokus kandungan setiap langkah. Catatan perlu menyatakan BBM (jika ada), KP, KB/KBAT, Teknik, Nilai, PAK21 dan PBD yang benar-benar berkaitan. Jangan masukkan BBM yang bercanggah dengan senarai guru.\n\nPulangkan JSON sahaja dengan struktur tepat: {"objectives":"","languageSystem":"","curriculum":"","strategies":"","priorKnowledge":"","steps":[{"phase":"","time":"","content":"","activity":"","notes":""}]}.\nJika fillOnlyEmpty=true, jangan ubah mana-mana maklumat atau langkah yang telah diisi; hasilkan cadangan untuk medan dan langkah yang kosong sahaja. Jika templateGuide disediakan, ikut susunan seksyen, istilah, jadual dan orientasi yang diterangkan oleh panduan template tersebut. Jangan menukar struktur template.\nINPUT:\nSUMBER RUJUKAN KURIKULUM:\n${(Array.isArray(input?.referenceDocuments) ? input.referenceDocuments : []).map((doc: any) => `DOKUMEN ${doc.category || ''} — ${doc.name || ''}\n${String(doc.text || '').slice(0, 10000)}`).join('\n\n').slice(0, 18000) || 'Tiada dokumen rujukan dimuat naik.'}\nIDEA AKTIVITI DARIPADA GURU:\nPautan: ${String(input?.inspirationLinks || 'Tiada').slice(0, 3000)}\nJika imej inspirasi dilampirkan, analisis imej tersebut sebagai inspirasi dan sesuaikan dengan SK/SP, objektif, tahap murid serta masa.\nINPUT:\n${JSON.stringify({...input, inspirationImage: undefined, referenceDocuments: undefined, aids, aidsProvided: aids.length > 0}).slice(0, 12000)}`;
  }
  if (task === 'generate-koko') {
    return `${schemaText}\nAnda pembantu guru penasihat kokurikulum sekolah rendah. Jana rancangan aktiviti kokurikulum praktikal berdasarkan jenis unit, tajuk, objektif dan masa. Pulangkan JSON: {"objectives":"","priorKnowledge":"","softSkills":"","values":"","aids":"","steps":[{"phase":"","time":"","content":"","activity":"","notes":""}],"reflection":""}. Jika templateGuide disediakan, ikut susunan dan istilah template tersebut.\nINPUT:\n${JSON.stringify(input).slice(0, 18000)}`;
  }
  if (task === 'generate-journal') {
    return `${schemaText}\nAnda pensyarah pembimbing praktikum. Bantu mengembangkan jurnal reflektif secara jujur, kritis dan praktikal. Jangan reka pengalaman atau rujukan akademik yang tidak diberi. Pulangkan JSON: {"analysis":"","literature":"","solution":"","duration":"","followUp":"","effectiveness":"","conclusion":""}. Jika templateGuide disediakan, ikut susunan dan istilah template tersebut. Jangan reka rujukan akademik.\nINPUT:\n${JSON.stringify(input).slice(0, 18000)}`;
  }
  throw new Error('Tugas AI tidak dikenali.');
}

export async function askAI(task: AiTask, input: unknown) {
  const apiKey = readGeminiApiKey();
  if (!apiKey) throw new Error('Gemini API Key belum dimasukkan. Buka Tetapan dan masukkan API Key Gemini anda.');
  const model = readGeminiModel();
  const imageUrl = task === 'generate-rph' || task === 'suggest-activities' ? String((input as any)?.inspirationImage || '') : '';
  const imageMatch = imageUrl.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/);
  const parts: any[] = [{ text: makePrompt(task, input) }];
  if (imageMatch) parts.push({ inline_data: { mime_type: imageMatch[1], data: imageMatch[2] } });
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
    }),
  });
  const payload: any = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || `Gemini API mengembalikan ralat ${response.status}.`;
    throw new Error(message);
  }
  const text = payload.candidates?.[0]?.content?.parts?.map((part: any) => part.text || '').join('') || '';
  if (!text) throw new Error('Gemini tidak memulangkan kandungan. Cuba lagi atau semak kuota API.');
  try { return JSON.parse(text.replace(/^```json\s*|```$/g, '').trim()); }
  catch { throw new Error('Jawapan Gemini bukan JSON yang sah. Cuba jana semula.'); }
}

export async function testGeminiConnection(apiKey: string, model: string) {
  if (!apiKey.trim()) throw new Error('Masukkan Gemini API Key dahulu.');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || DEFAULT_GEMINI_MODEL)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey.trim() },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Balas satu perkataan sahaja: OK' }] }], generationConfig: { maxOutputTokens: 10 } }),
  });
  const payload: any = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.error?.message || `Sambungan Gemini gagal (${response.status}).`);
  return true;
}
