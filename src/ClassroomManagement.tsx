import { useEffect, useMemo, useRef, useState } from 'react';
import { Timer, Disc3, Users, Volume2, Dices, Hand, Play, Pause, RotateCcw, Maximize2, VolumeX, Shuffle, Star, Mic, MicOff, Settings2, Sparkles, Trophy, X, Plus, Trash2 } from 'lucide-react';
import type { PbdClass } from './lib/types';
import './ClassroomManagement.css';
import { TimerScene, Wheel, Balls, Weather, Speedo, Dice } from './Scenes';
import Art from './Art';
import tigerSvg from './TigerScene';

type ToolId = 'timer' | 'wheel' | 'groups' | 'noise' | 'dice' | 'focus';
const tools: { id: ToolId; label: string; icon: typeof Timer; desc: string }[] = [
  { id: 'timer', label: 'Pemasa Aktiviti', icon: Timer, desc: 'Pemasa visual dengan tema animasi.' },
  { id: 'wheel', label: 'Roda Nama', icon: Disc3, desc: 'Pilih murid dengan putaran dan bunyi.' },
  { id: 'groups', label: 'Pembahagian Kumpulan', icon: Users, desc: 'Agihkan murid secara rawak atau bernombor.' },
  { id: 'noise', label: 'Penjaga Suasana Kelas', icon: Volume2, desc: 'Haiwan tidur, bola melantun dan meter suara.' },
  { id: 'dice', label: 'Dadu Interaktif', icon: Dices, desc: 'Dadu nombor, warna, tugasan dan aksi.' },
  { id: 'focus', label: 'Isyarat Fokus', icon: Hand, desc: 'Arahan visual dan panggilan respons.' },
];
const timerThemes = [
  { id: 'space', name: 'Misi Angkasa', emoji: '🚀', color: '#dfeaff', detail: 'Roket menuju planet' },
  { id: 'race', name: 'Perlumbaan Haiwan', emoji: '🐆', color: '#ffebd9', detail: 'Haiwan berlumba ke garisan penamat' },
  { id: 'hourglass', name: 'Jam Pasir', emoji: '⌛', color: '#f8edcf', detail: 'Pasir mengalir mengikut masa' },
  { id: 'sport', name: 'Cabaran Sukan', emoji: '🏀', color: '#ffe7df', detail: 'Bola menuju ke sasaran' },
  { id: 'garden', name: 'Taman Mini', emoji: '🌱', color: '#e3f4e7', detail: 'Bunga berkembang sepanjang aktiviti' },
  { id: 'bar', name: 'Bar Kemajuan', emoji: '⭐', color: '#eee8fa', detail: 'Paparan kemajuan yang ringkas' },
];
const dots:Record<string,string>={'🔴':'#ff5d5d','🔵':'#4d8dff','🟡':'#ffd84d','🟢':'#3ccf7a','🟣':'#a06bff','🟠':'#ff9a4d'};
function Tag({t}:{t:string}){ const [e,name]=t.split(' '); return <>{dots[e]?<i className="dot" style={{background:dots[e]}}/>:<Art e={e}/>} {name}</>; }
const surpriseTasks = ['Jawab soalan guru','Baca satu ayat','Pilih rakan untuk membantu','Beri satu contoh','Pilih nombor soalan'];
const groupTags: Record<string,string[]> = { color:['🔴 Merah','🔵 Biru','🟡 Kuning','🟢 Hijau','🟣 Ungu','🟠 Jingga'], symbol:['⭐ Bintang','🌙 Bulan','❤️ Hati','🍀 Daun','⚡ Kilat','🐟 Ikan'] };
const animals = [
  { id: 'tiger', name: 'Harimau Tidur', emoji: '🐯', sleep: '😴', wake: '👀', roar: '🐯' },
  { id: 'lion', name: 'Singa Lena', emoji: '🦁', sleep: '😴', wake: '👀', roar: '🦁' },
  { id: 'elephant', name: 'Gajah Nyenyak', emoji: '🐘', sleep: '💤', wake: '👂', roar: '🐘' },
  { id: 'panda', name: 'Panda Mengantuk', emoji: '🐼', sleep: '😴', wake: '👀', roar: '🐼' },
  { id: 'rabbit', name: 'Arnab Lena', emoji: '🐰', sleep: '💤', wake: '👂', roar: '🐰' },
  { id: 'dino', name: 'Dino Tidur', emoji: '🦖', sleep: '😴', wake: '👀', roar: '🦖' },
];
const focusPresets = [
  { emoji: '👀', title: 'Mata kepada guru', sub: 'Berikan perhatian kepada penerangan.' },
  { emoji: '🤫', title: 'Suara senyap', sub: 'Berhenti bercakap dan dengar arahan.' },
  { emoji: '✋', title: 'Tangan di atas', sub: 'Berhenti melakukan aktiviti.' },
  { emoji: '🧍', title: 'Bersedia untuk belajar', sub: 'Duduk dengan tertib dan bersedia.' },
  { emoji: '📚', title: 'Buku dan alat tulis', sub: 'Sediakan bahan pembelajaran.' },
  { emoji: '🤝', title: 'Bekerjasama', sub: 'Bantu ahli kumpulan.' },
];
const taskDefaults = ['Bina satu ayat','Baca petikan','Berikan satu contoh','Terangkan jawapan','Pilih rakan untuk membantu','Lakonkan peribahasa'];
const actionDefaults = ['Tepuk tangan tiga kali','Berdiri dan regangkan badan','Buat gaya haiwan','Sebut satu perkataan baharu','Senyum kepada rakan','Buat gaya watak'];
function playTone(freq = 600, duration = 0.12, type: OscillatorType = 'sine') {
  try { const Ctx = window.AudioContext || (window as any).webkitAudioContext; const ctx = new Ctx(); const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.type = type; osc.frequency.value = freq; gain.gain.setValueAtTime(0.0001, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.13, ctx.currentTime + 0.015); gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration); osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + duration + 0.02); osc.onended = () => ctx.close(); } catch { /* audio may be unavailable */ }
}
function readClassroomPrefs(): Record<string, any> { try { return JSON.parse(localStorage.getItem('rph-smart-classroom-settings-v1') || '{}'); } catch { return {}; } }
function fmt(seconds: number) { const m = Math.floor(seconds / 60); const s = seconds % 60; return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; }

export default function ClassroomManagement({ classes }: { classes: PbdClass[] }) {
  function AnimalFace({
  id,
  state
}: {
  id: string;
  state: 'sleep' | 'wake' | 'roar';
}) {
  const faces: Record<string, string> = {
    lion: '🦁',
    elephant: '🐘',
    panda: '🐼',
    rabbit: '🐰',
    dino: '🦖',
    tiger: '🐯'
  };

  return (
    <div className={`animal-face-${state}`}>
      <span style={{ fontSize: '100px' }}>
        {faces[id] || '🐯'}
      </span>
    </div>
  );
}
  const [active, setActive] = useState<ToolId>('timer');
  const prefs = useMemo(() => readClassroomPrefs(), []);
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const students = useMemo(() => classes.find(c => c.id === classId)?.students || [], [classes, classId]);
  const names = students.map(s => s.name);
  const [secondsInput, setSecondsInput] = useState(300);
  const [remaining, setRemaining] = useState(300);
  const [running, setRunning] = useState(false);
  const [timerTheme, setTimerTheme] = useState(prefs.timerTheme || 'space');
  const [soundOn, setSoundOn] = useState<boolean>(prefs.soundOn ?? true);
  const [wheelWinner, setWheelWinner] = useState('');
  const [wheelBusy, setWheelBusy] = useState(false);
  const [noRepeat, setNoRepeat] = useState(prefs.noRepeat ?? true);
  const [picked, setPicked] = useState<string[]>([]);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [surprise, setSurprise] = useState(false);
  const [task, setTask] = useState('');
  const [taskText, setTaskText] = useState(() => localStorage.getItem('cm-tasks') ?? surpriseTasks.join('\n'));
  const [pickCount, setPickCount] = useState(1);
  const [balls, setBalls] = useState(() => ({count:35,color:'',shape:'',bg:'#28316f',sens:1,...JSON.parse(localStorage.getItem('cm-balls')||'{}')}));
  useEffect(() => { localStorage.setItem('cm-tasks', taskText); localStorage.setItem('cm-balls', JSON.stringify(balls)); }, [taskText, balls]);
  const moveMember = (from:number,name:string,to:number) => setGroupResult(g => g.map((m,i) => i===from&&i!==to ? m.filter(x=>x!==name) : i===to&&i!==from ? [...m,name] : m));
  const saveGroups = () => localStorage.setItem('cm-groups-'+classId, JSON.stringify(groupResult));
  const loadGroups = () => { const saved = localStorage.getItem('cm-groups-'+classId); if (saved) setGroupResult(JSON.parse(saved)); };
  const [groupMode, setGroupMode] = useState('random');
  const [groupCount, setGroupCount] = useState(5);
  const [groupResult, setGroupResult] = useState<string[][]>([]);
  const [noiseMode, setNoiseMode] = useState(prefs.noiseMode || 'animal');
  const [animalId, setAnimalId] = useState(prefs.animalId || 'tiger');
  const [noiseLimit, setNoiseLimit] = useState(prefs.noiseLimit || 35);
  const noiseLimitRef = useRef(35);
  noiseLimitRef.current = noiseLimit;
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [noiseState, setNoiseState] = useState<'sleep'|'wake'|'roar'>('sleep');
  const [noiseEnabled, setNoiseEnabled] = useState(false);
  const [baseline, setBaseline] = useState(0);
  const [stars, setStars] = useState(0);
  const [diceMode, setDiceMode] = useState(prefs.diceMode || 'number');
  const [diceFaces, setDiceFaces] = useState<string[]>(() => prefs.diceMode === 'color' ? ['Merah','Biru','Kuning','Hijau','Ungu','Jingga'] : prefs.diceMode === 'task' ? taskDefaults : prefs.diceMode === 'action' ? actionDefaults : ['1','2','3','4','5','6']);
  const [diceValue, setDiceValue] = useState('1');
  const [diceCount, setDiceCount] = useState(prefs.diceCount || 1);
  const [diceCustomText, setDiceCustomText] = useState('');
  const [diceRolling, setDiceRolling] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);
  const [focusCustom, setFocusCustom] = useState('');
  const [focusItems, setFocusItems] = useState(focusPresets);
  const [showFocusEditor, setShowFocusEditor] = useState(false);
  const [responseLine, setResponseLine] = useState(prefs.responseLine || 'Kelas, kelas!|Ya, cikgu!');
  const [fullScreen, setFullScreen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const noiseStartRef = useRef<number | null>(null);
  const quietStartRef = useRef<number | null>(null);
  const roaringUntilRef = useRef(0);

  useEffect(() => { localStorage.setItem('rph-smart-classroom-settings-v1', JSON.stringify({ timerTheme, soundOn, noRepeat, noiseMode, animalId, noiseLimit, diceMode, diceCount, responseLine })); }, [timerTheme, soundOn, noRepeat, noiseMode, animalId, noiseLimit, diceMode, diceCount, responseLine]);
  useEffect(() => { if (!running) return; timerRef.current = window.setInterval(() => setRemaining(v => { if (v <= 1) { setRunning(false); if (soundOn) { playTone(740,.22); window.setTimeout(()=>playTone(980,.35),180); } return 0; } if (soundOn && v === 11) playTone(520,.1); return v - 1; }), 1000); return () => { if (timerRef.current) window.clearInterval(timerRef.current); }; }, [running, soundOn]);
  useEffect(() => { return () => { if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop()); if (rafRef.current) cancelAnimationFrame(rafRef.current); if (audioRef.current) audioRef.current.close(); }; }, []);
  useEffect(() => { setPicked([]); setExcluded([]); setWheelWinner(''); setGroupResult([]); }, [classId]);

  const stopNoise = () => { setNoiseEnabled(false); if (rafRef.current) cancelAnimationFrame(rafRef.current); rafRef.current = null; if (streamRef.current) streamRef.current.getTracks().forEach(t=>t.stop()); streamRef.current = null; if (audioRef.current) audioRef.current.close(); audioRef.current = null; analyserRef.current = null; setNoiseLevel(0); setNoiseState('sleep'); };
  useEffect(() => { if (active !== 'noise' && noiseEnabled) stopNoise(); }, [active, noiseEnabled]);
  const startNoise = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const Ctx = window.AudioContext || (window as any).webkitAudioContext; const ctx: AudioContext = new Ctx(); const analyser = ctx.createAnalyser(); analyser.fftSize = 512; ctx.createMediaStreamSource(stream).connect(analyser); streamRef.current = stream; audioRef.current = ctx; analyserRef.current = analyser; setNoiseEnabled(true);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => { if (!analyserRef.current) return; analyserRef.current.getByteTimeDomainData(data); let sum = 0; for (const v of data) { const x = (v - 128) / 128; sum += x*x; } const rms = Math.sqrt(sum / data.length); const level = Math.min(100, Math.round(rms * 320)); setNoiseLevel(level);
        const now = Date.now(); if (now < roaringUntilRef.current) { setNoiseState('roar'); noiseStartRef.current = null; quietStartRef.current = null; }
        else if (level > noiseLimitRef.current) { quietStartRef.current = null; if (noiseStartRef.current === null) noiseStartRef.current = now; if (now - noiseStartRef.current >= 3000) { setNoiseState('roar'); roaringUntilRef.current = now + 1800; noiseStartRef.current = null; } else setNoiseState('wake'); }
        else { noiseStartRef.current = null; setNoiseState('sleep'); if (quietStartRef.current === null) quietStartRef.current = now; if (now - quietStartRef.current >= 60000) { setStars(v => v + 1); quietStartRef.current = now; } }
        rafRef.current = requestAnimationFrame(tick); };
      tick();
    } catch { alert('Kebenaran mikrofon diperlukan. Pastikan laman dibuka melalui HTTPS dan benarkan akses mikrofon.'); stopNoise(); }
  };
  const setQuietBaseline = () => { setBaseline(noiseLevel); setNoiseLimit(Math.min(90, Math.max(8, noiseLevel + 18))); noiseStartRef.current = null; quietStartRef.current = Date.now(); };

  const spinWheel = () => { const available = names.filter(n => !excluded.includes(n) && (!noRepeat || !picked.includes(n))); if (!available.length) { setPicked([]); setWheelWinner(''); return; } if (wheelBusy) return; setWheelBusy(true); setWheelWinner(''); let ticks = 0; const soundTick = window.setInterval(()=>{ if(soundOn)playTone(340 + Math.min(ticks*16,360),.035,'square'); ticks++; },90); const winners = [...available].sort(()=>Math.random()-.5).slice(0,pickCount); const chosen = winners.join(', '); const ring = names.filter(n=>!excluded.includes(n)); const base = wheelAngle+1440; const center = (ring.indexOf(winners[0])+.5)*360/ring.length; const angle = base+((360-center-base%360)%360+360)%360; setWheelAngle(angle); window.setTimeout(()=>{ window.clearInterval(soundTick); setWheelWinner(chosen); const list=taskText.split('\n').filter(t=>t.trim()); setTask(list[Math.floor(Math.random()*list.length)]||''); setPicked(v=>noRepeat?[...v,...winners]:v); setWheelBusy(false); if(soundOn){playTone(720,.13);window.setTimeout(()=>playTone(940,.22),140);} },3200); };
  const makeGroups = () => { if (!names.length) return; const shuffled = groupMode !== 'number' ? [...names].sort(()=>Math.random()-.5) : [...names]; const count = Math.max(1, Math.min(groupCount, shuffled.length)); const groups = Array.from({length:count},()=>[] as string[]); shuffled.forEach((name,i)=>groups[groupMode==='number'?i%count:i%count].push(name)); setGroupResult(groups); };
  const rollDice = () => { if (diceRolling) return; setDiceRolling(true); let i=0; const choose = () => Array.from({length:diceCount},()=>diceFaces[Math.floor(Math.random()*diceFaces.length)]).join(' · '); const interval=window.setInterval(()=>{setDiceValue(choose()); if(soundOn)playTone(280+i*20,.04,'triangle'); i++; if(i>12){window.clearInterval(interval);setDiceValue(choose());setDiceRolling(false);if(soundOn)playTone(820,.2);} },90); };
  const updateDiceMode = (mode: string) => { setDiceMode(mode); if(mode==='number')setDiceFaces(['1','2','3','4','5','6']); else if(mode==='color')setDiceFaces(['Merah','Biru','Kuning','Hijau','Ungu','Jingga']); else if(mode==='task')setDiceFaces(taskDefaults); else setDiceFaces(actionDefaults); setDiceValue('?'); };
  const updateFocus = (index: number) => { setFocusIndex(index); if(soundOn)playTone(620,.12); };
  const activeTool = tools.find(t=>t.id===active)!;
  const timerThemeInfo = timerThemes.find(t=>t.id===timerTheme)!;
  const animal = animals.find(a=>a.id===animalId)!;
  const noiseMessage = noiseState==='sleep'?'Bagus! Suasana kelas tenang.':noiseState==='wake'?'Suara mula meningkat… perlahan sedikit.':'Wah, terlalu bising! Mari tenangkan kelas.';

  return <div className="cm-root">
    <div className="cm-intro"><div><div className="eyebrow">ALAT BANTU PENGURUSAN PdP</div><h2>Pengurusan Kelas</h2><p>Semua alat interaktif dalam satu ruang. Pilih kelas untuk menggunakan senarai murid yang sedia ada.</p></div><label className="cm-class-select"><span>Kelas aktif</span><select value={classId} onChange={e=>setClassId(e.target.value)}><option value="">Pilih kelas</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
    <div className="cm-tool-grid">{tools.map(tool=>{const Icon=tool.icon;return <button key={tool.id} className={`cm-tool ${active===tool.id?'active':''}`} onClick={()=>setActive(tool.id)}><span className="cm-tool-icon"><Icon size={20}/></span><span><b>{tool.label}</b><small>{tool.desc}</small></span></button>;})}</div>
    <section className="cm-panel">
      <div className="cm-panel-head"><div><span className="eyebrow">ALAT INTERAKTIF</span><h3>{activeTool.label}</h3><p>{activeTool.desc}</p></div><div className="cm-head-actions"><button className="cm-sound" onClick={()=>{const el=document.querySelector('.cm-root');if(el?.requestFullscreen)el.requestFullscreen();}} title="Paparan skrin penuh"><Maximize2 size={16}/><span>Skrin penuh</span></button><button className={`cm-sound ${soundOn?'':'muted'}`} onClick={()=>setSoundOn(v=>!v)} title={soundOn?'Matikan bunyi':'Hidupkan bunyi'}>{soundOn?<Volume2 size={17}/>:<VolumeX size={17}/>}<span>{soundOn?'Bunyi aktif':'Bunyi senyap'}</span></button></div></div>
      {active==='timer'&&<div className="cm-timer-layout"><div className="cm-timer-display" style={{background:timerThemeInfo.color}}><TimerScene theme={timerTheme} p={secondsInput?1-remaining/secondsInput:0} running={running} total={secondsInput}/><div className={`cm-countdown ${running&&remaining<=10?'urgent':running&&remaining<=60?'soon':''}`}>{fmt(remaining)}</div><div className="cm-timer-caption">{remaining===0?'Masa tamat!':running?timerThemeInfo.detail:'Sedia untuk bermula'}</div>{timerTheme==='bar'&&<div className="cm-progress"><i style={{width:`${secondsInput?Math.max(0,remaining/secondsInput*100):0}%`}}/></div>}<div className="cm-timer-actions"><button className="btn primary" onClick={()=>{if(remaining===0)setRemaining(secondsInput);setRunning(v=>!v);}}>{running?<Pause size={16}/>:<Play size={16}/>} {running?'Jeda':'Mula'}</button><button className="btn secondary" onClick={()=>{setRunning(false);setRemaining(secondsInput);}}><RotateCcw size={16}/> Tetapkan semula</button><button className="btn secondary" onClick={()=>{const el=document.querySelector('.cm-timer-display');if(el?.requestFullscreen)el.requestFullscreen();}}><Maximize2 size={15}/> Skrin penuh</button></div></div><div className="cm-settings"><h4><Settings2 size={16}/> Tetapan pemasa</h4><div className="cm-quick-times">{[1,3,5,10,15,20].map(m=><button key={m} className={secondsInput===m*60?'selected':''} onClick={()=>{setSecondsInput(m*60);setRemaining(m*60);setRunning(false);}}>{m} min</button>)}</div><label className="field"><span>Masa sendiri (minit)</span><input type="number" min="1" max="180" value={Math.max(1,Math.round(secondsInput/60))} onChange={e=>{const v=Math.max(1,Math.min(180,Number(e.target.value)||1))*60;setSecondsInput(v);setRemaining(v);setRunning(false);}}/></label><h4>Tema pemasa</h4><div className="cm-theme-grid">{timerThemes.map(t=><button key={t.id} className={`cm-theme ${timerTheme===t.id?'selected':''}`} onClick={()=>setTimerTheme(t.id)} style={{background:t.color}}><b><Art e={t.emoji}/> {t.name}</b><small>{t.detail}</small></button>)}</div><p className="cm-hint">Bunyi amaran ringkas dimainkan apabila masa hampir tamat dan apabila pemasa selesai. Pastikan bunyi peranti tidak disenyapkan.</p></div></div>}
      {active==='wheel'&&<div className="cm-wheel-layout"><div className="cm-wheel-stage"><Wheel names={names.filter(n=>!excluded.includes(n))} picked={picked} angle={wheelAngle}/><button className="btn primary cm-spin-btn" onClick={spinWheel} disabled={wheelBusy||!names.length}><Sparkles size={16}/> {wheelBusy?'Sedang memilih…':'PUTAR RODA'}</button>{wheelWinner&&<div className="cm-winner"><Trophy size={19}/> <span>Murid terpilih</span><b>{wheelWinner}</b>{surprise&&<em><Art e="🎁"/> {task}</em>}</div>}</div><div className="cm-settings"><h4>Tetapan cabutan</h4><label className="cm-check"><input type="checkbox" checked={surprise} onChange={e=>setSurprise(e.target.checked)}/> Mod Kejutan (kad tugasan)</label>{surprise&&<label className="field"><span>Kad tugasan (satu setiap baris)</span><textarea rows={5} value={taskText} onChange={e=>setTaskText(e.target.value)}/></label>}<label className="field"><span>Pilih berapa murid</span><input type="number" min="1" max="10" value={pickCount} onChange={e=>setPickCount(Math.max(1,Math.min(10,Number(e.target.value)||1)))}/></label><p className="cm-hint">Klik nama untuk keluarkan atau masukkan semula.</p><label className="cm-check"><input type="checkbox" checked={noRepeat} onChange={e=>setNoRepeat(e.target.checked)}/> Elakkan nama berulang sehingga senarai ditetapkan semula</label><div className="button-row"><button className="btn secondary" onClick={()=>{setPicked([]);setWheelWinner('');}}>Tetapkan semula pilihan</button><span className="cm-muted">{picked.length} / {names.length} telah dipilih</span></div><div className="cm-name-list">{names.map(n=><button key={n} className={picked.includes(n)||excluded.includes(n)?'picked':''} onClick={()=>setExcluded(v=>v.includes(n)?v.filter(x=>x!==n):[...v,n])}>{n}</button>)}</div><p className="cm-hint">Roda menggunakan senarai nama daripada kelas yang dipilih di atas. Nama yang sudah dipilih akan dikeluarkan sementara jika mod tanpa ulangan diaktifkan.</p></div></div>}
      {active==='groups'&&<div className="cm-groups-layout"><div className="cm-settings"><h4>Tetapan kumpulan</h4><label className="field"><span>Kaedah pembahagian</span><select value={groupMode} onChange={e=>setGroupMode(e.target.value)}><option value="random">Rawak</option><option value="number">Nombor / giliran</option><option value="color">Warna</option><option value="symbol">Simbol</option><option value="leader">Ketua kumpulan</option></select></label><label className="field"><span>Bilangan kumpulan</span><input type="number" min="1" max={Math.max(1,names.length)} value={groupCount} onChange={e=>setGroupCount(Math.max(1,Math.min(names.length||30,Number(e.target.value)||1)))}/></label><button className="btn primary" onClick={makeGroups} disabled={!names.length}><Shuffle size={16}/> Bahagikan murid</button><div className="button-row"><button className="btn secondary" onClick={saveGroups} disabled={!groupResult.length}>Simpan</button><button className="btn secondary" onClick={loadGroups} disabled={!classId}>Buka simpanan</button><button className="btn secondary" onClick={()=>window.print()} disabled={!groupResult.length}>Cetak</button></div><p className="cm-hint">Pembahagian rawak mengagihkan nama secara seimbang. Guru boleh menyusun semula ahli secara manual selepas keputusan dipaparkan.</p></div><div className="cm-group-results">{groupResult.length?groupResult.map((g,i)=><div className="cm-group-card" key={i}><b>Kumpulan {i+1} {groupTags[groupMode]&&<Tag t={groupTags[groupMode][i%6]}/>}</b>{g.map((n,j)=><span key={n}>{groupMode==='leader'&&j===0&&<Art e="👑"/>}{n} <select aria-label={`Pindahkan ${n}`} value={i} onChange={e=>moveMember(i,n,Number(e.target.value))}>{groupResult.map((_,k)=><option key={k} value={k}>K{k+1}</option>)}</select></span>)}</div>):<div className="cm-empty"><Users size={32}/><b>Hasil kumpulan akan dipaparkan di sini</b><span>Pilih bilangan kumpulan dan tekan Bahagikan murid.</span></div>}</div></div>}
      {active==='noise'&&<div className="cm-noise-layout"><div className={`cm-noise-stage ${noiseState==='roar'?'roaring':''}`}><div className="cm-noise-scene">{(noiseMode==='animal'||noiseMode==='traffic')&&<div className="cm-animal-face">{noiseMode==='animal'?animalId==='tiger'?<div className={`tg ${noiseState==='wake'?'intai':noiseState==='roar'?'aum':''}`} dangerouslySetInnerHTML={{__html:tigerSvg}}/>:<div className="tg bg"><div dangerouslySetInnerHTML={{__html:tigerSvg}}/><AnimalFace id={animalId} state={noiseState}/></div>:<Art e={noiseMode==='balls'?'⚽':noiseMode==='traffic'?'🚦':noiseMode==='weather'?'🌦️':'〰️'}/>}</div>}<div className="cm-noise-title">{noiseMode==='animal'?animal.name:noiseMode==='balls'?'Bouncy Ball':noiseMode==='traffic'?'Lampu Isyarat':noiseMode==='weather'?'Cuaca Kelas':'Meter Suara'}</div><div className="cm-noise-message">{noiseEnabled?noiseMode==='animal'?noiseMessage:noiseLevel>noiseLimit?'Suara semakin kuat. Mari perlahankan suara.':'Suasana kelas terkawal.': 'Aktifkan mikrofon untuk memulakan pemantauan.'}</div>{noiseMode==='balls'&&<Balls level={noiseEnabled?noiseLevel:0} opt={balls}/>}{noiseMode==='meter'&&<Speedo level={noiseLevel} limit={noiseLimit}/>}{noiseMode==='traffic'&&<div className="cm-traffic"><i className={noiseLevel<=noiseLimit?'on-green':''}/><i className={noiseLevel>noiseLimit&&noiseLevel<=noiseLimit+18?'on-yellow':''}/><i className={noiseLevel>noiseLimit+18?'on-red':''}/></div>}{noiseMode==='weather'&&<Weather k={noiseLevel<=noiseLimit?0:noiseLevel<=noiseLimit+10?1:noiseLevel<=noiseLimit+20?2:3}/>}</div><div className="cm-noise-meter"><span>Tahap bunyi</span><div><i style={{width:`${noiseLevel}%`}}/></div><b>{noiseLevel}%</b></div></div><div className="cm-settings"><h4>Mod kawalan suasana</h4><div className="cm-mode-chips">{[{id:'animal',label:'Haiwan Tidur'},{id:'balls',label:'Bouncy Ball'},{id:'traffic',label:'Lampu Isyarat'},{id:'weather',label:'Cuaca Kelas'},{id:'meter',label:'Meter Suara'}].map(m=><button className={noiseMode===m.id?'selected':''} key={m.id} onClick={()=>setNoiseMode(m.id)}>{m.label}</button>)}</div>{noiseMode==='balls'&&<><label className="field"><span>Bilangan bola: {balls.count}</span><input type="range" min="10" max="80" value={balls.count} onChange={e=>setBalls({...balls,count:Number(e.target.value)})}/></label><label className="field"><span>Bentuk</span><select value={balls.shape} onChange={e=>setBalls({...balls,shape:e.target.value})}><option value="">Bola</option><option value="⭐">Bintang</option><option value="❤️">Hati</option><option value="😀">Emoji</option></select></label><div className="button-row"><label>Warna bola <input type="color" value={balls.color||'#f4cf7b'} onChange={e=>setBalls({...balls,color:e.target.value,shape:''})}/></label><label>Latar <input type="color" value={balls.bg} onChange={e=>setBalls({...balls,bg:e.target.value})}/></label><button className="btn small" onClick={()=>setBalls({...balls,color:''})}>Warna-warni</button></div><label className="field"><span>Kepekaan bunyi: {balls.sens}x</span><input type="range" min="0.5" max="3" step="0.25" value={balls.sens} onChange={e=>setBalls({...balls,sens:Number(e.target.value)})}/></label></>}{noiseMode==='animal'&&<label className="field"><span>Pilih haiwan</span><select value={animalId} onChange={e=>setAnimalId(e.target.value)}>{animals.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}<label className="field"><span>Had bunyi: {noiseLimit}</span><input type="range" min="5" max="90" value={noiseLimit} onChange={e=>setNoiseLimit(Number(e.target.value))}/></label><div className="button-row"><button className="btn secondary" onClick={setQuietBaseline} disabled={!noiseEnabled}>Set masa senyap</button><button className="btn primary" onClick={noiseEnabled?stopNoise:startNoise}>{noiseEnabled?<MicOff size={16}/>:<Mic size={16}/>} {noiseEnabled?'Hentikan mikrofon':'Mula pantau'}</button></div><div className="cm-star-count"><Star size={19} fill="currentColor"/> {stars} bintang <small>Setiap seminit senyap ketika pemantauan aktif = 1 bintang.</small></div><p className="cm-hint">Mikrofon hanya mengukur tahap bunyi secara langsung. Audio tidak dirakam atau disimpan. Butang “Set masa senyap” mengambil bacaan bunyi latar dan menetapkan had awal. Semasa paparan mengaum, bacaan diabaikan seketika.</p>{baseline>0&&<p className="cm-muted">Bacaan asas terakhir: {baseline}%</p>}</div></div>}
      {active==='dice'&&<div className="cm-dice-layout"><div className="cm-dice-stage"><Dice value={diceValue} count={diceCount} faces={diceFaces} rolling={diceRolling}/><button className="btn primary" onClick={rollDice} disabled={diceRolling}><Dices size={17}/> {diceRolling?'Melontar…':'Lontar dadu'}</button></div><div className="cm-settings"><h4>Pilih jenis dadu</h4><div className="cm-mode-chips">{[{id:'number',label:'Nombor'},{id:'color',label:'Warna'},{id:'task',label:'Tugasan'},{id:'action',label:'Aksi'}].map(m=><button key={m.id} className={diceMode===m.id?'selected':''} onClick={()=>updateDiceMode(m.id)}>{m.label}</button>)}</div><label className="field"><span>Bilangan dadu</span><select value={diceCount} onChange={e=>setDiceCount(Number(e.target.value))}><option value={1}>1 dadu</option><option value={2}>2 dadu</option><option value={3}>3 dadu</option></select></label><p className="cm-hint">{diceMode==='number'?'Gunakan nombor untuk menentukan soalan atau giliran.':diceMode==='color'?'Gunakan warna untuk memilih kumpulan atau bahan.':diceMode==='task'?'Dadu memilih tugasan pembelajaran secara rawak.':'Dadu memilih aksi ringkas untuk aktiviti pergerakan atau lakonan.'}</p><h4>Permukaan dadu</h4><label className="field"><span>Ubah pilihan (asingkan dengan koma)</span><input value={diceCustomText} onChange={e=>setDiceCustomText(e.target.value)} placeholder="Contoh: 1, 2, 3, 4, 5, 6"/></label><button className="btn secondary" onClick={()=>{const next=diceCustomText.split(',').map(x=>x.trim()).filter(Boolean);if(next.length>=2){setDiceFaces(next);setDiceValue('?');}}}>Guna pilihan tersuai</button><div className="cm-dice-faces">{diceFaces.map((f,i)=><span key={`${f}-${i}`}>{f}</span>)}</div></div></div>}
      {active==='focus'&&<div className="cm-focus-layout"><div className="cm-focus-stage"><div className="cm-focus-emoji"><Art e={focusItems[focusIndex]?.emoji||'👀'}/></div><h2>{focusItems[focusIndex]?.title||'Isyarat Fokus'}</h2><p>{focusItems[focusIndex]?.sub||'Berikan perhatian.'}</p><div className="cm-focus-nav"><button className="btn secondary" onClick={()=>updateFocus((focusIndex+focusItems.length-1)%focusItems.length)}>Sebelumnya</button><button className="btn primary" onClick={()=>updateFocus((focusIndex+1)%focusItems.length)}>Isyarat seterusnya</button></div><div className="cm-response"><b>Panggilan dan respons</b><span>{responseLine.split('|')[0]}</span><strong>{responseLine.split('|')[1]||'Ya, cikgu!'}</strong></div></div><div className="cm-settings"><div className="cm-settings-title"><h4>Senarai isyarat</h4><button className="btn secondary small" onClick={()=>setShowFocusEditor(v=>!v)}>{showFocusEditor?'Tutup':'Urus isyarat'}</button></div><div className="cm-focus-list">{focusItems.map((f,i)=><button key={i} className={focusIndex===i?'selected':''} onClick={()=>updateFocus(i)}><span><Art e={f.emoji} s={26}/></span><b>{f.title}</b></button>)}</div>{showFocusEditor&&<div className="cm-editor"><label className="field"><span>Arahan baharu</span><input value={focusCustom} onChange={e=>setFocusCustom(e.target.value)} placeholder="Contoh: Kemas meja"/></label><button className="btn primary" onClick={()=>{if(focusCustom.trim()){setFocusItems((v: typeof focusItems)=>[...v,{emoji:'✨',title:focusCustom.trim(),sub:'Ikut arahan guru.'}]);setFocusCustom('');}}}><Plus size={15}/> Tambah arahan</button><label className="field"><span>Panggilan guru | Respons murid</span><input value={responseLine} onChange={e=>setResponseLine(e.target.value)}/></label></div>}<p className="cm-hint">Pilih isyarat untuk memaparkan arahan besar pada skrin. Guru boleh menambah arahan sendiri dan mengubah frasa panggilan-respons.</p></div></div>}
    </section>
    <div className="cm-footer-note"><Sparkles size={15}/> Alat ini direka untuk paparan TV kelas dan boleh dikawal menggunakan komputer atau telefon guru. {names.length?`${names.length} nama murid tersedia daripada kelas dipilih.`:'Cipta kelas dalam Rekod PBD untuk menggunakan alat berasaskan nama murid.'}</div>
  </div>;
}
