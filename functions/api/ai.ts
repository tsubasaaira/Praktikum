type Env = {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  CF_AI_MODEL?: string;
  FIREBASE_PROJECT_ID?: string;
  AI?: { run: (model: string, input: Record<string, unknown>) => Promise<any> };
};

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const schemaText = `Balas dalam JSON yang sah sahaja. Jangan gunakan markdown code fence. Pastikan semua nilai ialah teks atau array/objek yang diminta.`;

function decodeBase64Url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function verifyFirebaseIdToken(request: Request, projectId: string) {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) throw new Error('Log masuk diperlukan sebelum menggunakan AI.');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Token Firebase tidak sah.');
  const header = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[1])));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Algoritma token tidak disokong.');
  const keyResponse = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  if (!keyResponse.ok) throw new Error('Tidak dapat mengesahkan kunci Firebase.');
  const keySet: any = await keyResponse.json();
  const jwk = keySet.keys?.find((key: any) => key.kid === header.kid);
  if (!jwk) throw new Error('Kunci pengesahan Firebase tidak ditemui.');
  const publicKey = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, decodeBase64Url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  const now = Math.floor(Date.now() / 1000);
  if (!valid || payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}` || !payload.sub || payload.exp <= now || payload.iat > now + 60) {
    throw new Error('Sesi Firebase tidak sah atau telah tamat. Sila log masuk semula.');
  }
}


function makePrompt(task: string, input: any) {
  if (task === 'analyze-template') {
    return `${schemaText}\nAnda pakar menganalisis dokumen pendidikan. Analisis struktur templat yang diberi untuk kategori ${input?.category || 'akademik'}. Jangan cipta semula format. Kenal pasti tajuk, turutan seksyen, medan, jadual, orientasi, dan gaya susun atur.\nPulangkan JSON: {"name":"","category":"akademik|kokurikulum|jurnal","orientation":"portrait|landscape","sections":["..."],"tables":["..."],"instructions":""}.\nTEKS TEMPLATE:\n${String(input?.text || '').slice(0, 30000)}`;
  }
  if (task === 'generate-rph' || task === 'suggest-activities') {
    return `${schemaText}\nAnda pembantu perancangan PdP sekolah rendah Malaysia. Hasilkan aktiviti yang praktikal, menarik, sesuai dengan umur murid, masa, SK, SP dan objektif. Bezakan tindakan guru dan murid. Jangan ubah SK/SP yang diberi. Masukkan catatan BBM, KP, KB/KBAT, Teknik, Nilai, PAK21, PBD dan EMK jika relevan.\nPulangkan JSON: {"objectives":"","successCriteria":"","steps":[{"phase":"","time":"","content":"","activity":"","notes":""}],"languageSystem":"","curriculum":"","strategies":"","priorKnowledge":""}.\nJika fillOnlyEmpty=true, kekalkan langkah yang telah diisi dan cadangkan hanya langkah kosong. Jika templateGuide disediakan, ikut susunan seksyen, istilah, jadual dan orientasi yang diterangkan oleh panduan template tersebut. Jangan menukar struktur.\nINPUT:\n${JSON.stringify(input).slice(0, 24000)}`;
  }
  if (task === 'generate-koko') {
    return `${schemaText}\nAnda pembantu guru penasihat kokurikulum sekolah rendah. Jana rancangan aktiviti kokurikulum praktikal berdasarkan jenis unit, tajuk, objektif dan masa. Pulangkan JSON: {"objectives":"","priorKnowledge":"","softSkills":"","values":"","aids":"","steps":[{"phase":"","time":"","content":"","activity":"","notes":""}],"reflection":""}. Jika templateGuide disediakan, ikut susunan dan istilah template tersebut.\nINPUT:\n${JSON.stringify(input).slice(0, 18000)}`;
  }
  if (task === 'generate-journal') {
    return `${schemaText}\nAnda pensyarah pembimbing praktikum. Bantu mengembangkan jurnal reflektif secara jujur, kritis dan praktikal. Jangan reka pengalaman atau rujukan akademik yang tidak diberi. Pulangkan JSON: {"analysis":"","literature":"","solution":"","duration":"","followUp":"","effectiveness":"","conclusion":""}. Jika templateGuide disediakan, ikut susunan dan istilah template tersebut. Jangan reka rujukan akademik.\nINPUT:\n${JSON.stringify(input).slice(0, 18000)}`;
  }
  throw new Error('Tugas AI tidak dikenali.');
}

async function callGemini(env: Env, prompt: string) {
  if (!env.GEMINI_API_KEY) throw new Error('Gemini belum dikonfigurasi.');
  const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.7 } }),
  });
  if (!res.ok) throw new Error(`Gemini: ${res.status} ${await res.text()}`);
  const body: any = await res.json();
  const text = body.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || '';
  if (!text) throw new Error('Gemini tidak memulangkan kandungan.');
  return JSON.parse(text.replace(/^```json\s*|```$/g, '').trim());
}

async function callGroq(env: Env, prompt: string) {
  if (!env.GROQ_API_KEY) throw new Error('Groq belum dikonfigurasi.');
  const model = env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.GROQ_API_KEY}` },
    body: JSON.stringify({ model, temperature: 0.7, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: 'Anda pembantu pendidikan yang teliti. Pulangkan JSON sah sahaja.' }, { role: 'user', content: prompt }] }),
  });
  if (!res.ok) throw new Error(`Groq: ${res.status} ${await res.text()}`);
  const body: any = await res.json();
  return JSON.parse(body.choices?.[0]?.message?.content || '{}');
}

async function callCloudflare(env: Env, prompt: string) {
  if (!env.AI) throw new Error('Cloudflare Workers AI belum diaktifkan.');
  const model = env.CF_AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
  const result = await env.AI.run(model, { messages: [{ role: 'system', content: 'Pulangkan JSON sah sahaja. Anda pembantu pendidikan Malaysia.' }, { role: 'user', content: prompt }] });
  const text = result.response || result.result || result.output_text || '';
  if (typeof text === 'object') return text;
  return JSON.parse(String(text).replace(/^```json\s*|```$/g, '').trim());
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  return json({ gemini: Boolean(env.GEMINI_API_KEY), groq: Boolean(env.GROQ_API_KEY), cloudflare: Boolean(env.AI) });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    if (env.FIREBASE_PROJECT_ID) await verifyFirebaseIdToken(request, env.FIREBASE_PROJECT_ID);
    const body: any = await request.json();
    const prompt = makePrompt(body.task, body.input);
    const attempts: Array<[string, () => Promise<any>]> = [
      ['Gemini', () => callGemini(env, prompt)],
      ['Groq', () => callGroq(env, prompt)],
      ['Cloudflare', () => callCloudflare(env, prompt)],
    ];
    const errors: string[] = [];
    for (const [provider, run] of attempts) {
      try {
        const result = await run();
        return json({ result, provider });
      } catch (error) {
        errors.push(`${provider}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return json({ error: 'Semua penyedia AI gagal atau belum dikonfigurasi.', details: errors }, 503);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Ralat pelayan AI.' }, 400);
  }
};
