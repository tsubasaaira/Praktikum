import { useEffect, useRef } from 'react';
const K={stroke:'#2b160c',strokeWidth:3,strokeLinejoin:'round' as const,strokeLinecap:'round' as const};
const Beast=({t}:{t:string})=>{
  const c=t==='cheetah'?'#ffc02e':t==='rabbit'?'#fff':'#7ed36f';
  const legs=(t==='turtle'?[30,48,78,94]:[32,46,80,94]).map((x,i)=><path key={i} className={i%2?'leg b':'leg'} d={`M${x} 52l-3 22h10`} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round"/>);
  return <g {...K}>{legs}
    {t==='cheetah'&&<><path d="M26 40Q2 38 8 12" fill="none" stroke={c} strokeWidth="8"/><ellipse cx="62" cy="43" rx="40" ry="18" fill={c}/><circle cx="106" cy="28" r="17" fill={c}/><path d="M94 16l2-13 11 9M110 12l11-8 1 15" fill={c}/><path d="M45 36h1M60 48h1M74 35h1M86 47h1M52 52h1M70 55h1M104 16h1" strokeWidth="7"/></>}
    {t==='rabbit'&&<><circle cx="22" cy="38" r="11" fill={c}/><ellipse cx="60" cy="45" rx="36" ry="21" fill={c}/><ellipse cx="96" cy="6" rx="6" ry="22" fill={c}/><ellipse cx="112" cy="8" rx="6" ry="22" fill={c} transform="rotate(20 112 8)"/><circle cx="104" cy="32" r="18" fill={c}/></>}
    {t==='turtle'&&<><path d="M22 56l-14 4 16 4" fill={c}/><ellipse cx="108" cy="40" rx="17" ry="14" fill={c}/><path d="M22 58Q26 12 62 12t40 46Z" fill="#2f9e5b"/><path d="M46 20l-6 38M78 20l6 38M32 38h60" fill="none"/></>}
    <circle cx="112" cy="27" r="3" fill="#2b160c"/><path d="M112 38q5 3 9-1" fill="none"/></g>;
};
export function TimerScene({theme,p,running,total}:{theme:string;p:number;running:boolean;total:number}){
  const play={animationPlayState:running?'running':'paused'} as const;
  const svg=(kids:any,box='0 0 400 260')=><svg className={`scene ${running?'go':''}`} viewBox={box} {...K}>{kids}</svg>;
  if(theme==='space') return svg(<>
    <g fill="#fff" stroke="none">{[30,90,150,210,270,60,320,380].map((x,i)=><circle key={i} cx={x} cy={(i*47)%170+10} r="2"/>)}</g>
    <circle cx="340" cy="50" r="32" fill="#ffb445"/><ellipse cx="340" cy="52" rx="52" ry="11" fill="none" stroke="#ffe3a3"/><path d="M0 235q200-30 400 0v25H0Z" fill="#14503f"/>
    <g style={{transform:`translate(${60+p*255}px,${185-p*115}px)`,transition:'transform 1s linear'}}><g transform={`rotate(${p*55})`}>
      {[0,1,2,3,4,5,6].map(i=><circle key={i} className="puff" style={{animationDelay:`${i*.3}s`,...play}} cx={(i%3-1)*8} cy="42" r="10" fill="#e8ecff" stroke="none"/>)}
      <path d="M-9 30q9 35 18 0Z" fill="#ffc83d"/><path d="M0-42q24 24 16 70h-32Q-24-18 0-42Z" fill="#fff"/><path d="M-17 8l-15 30 17-8M17 8l15 30-17-8" fill="#ff5d5d"/><circle cy="-10" r="9" fill="#6ec6ff"/></g></g></>);
  if(theme==='race') return svg(<>{([['cheetah',1.4],['rabbit',1],['turtle',.75]] as const).map(([t,k],i)=><g key={t} transform={`translate(0 ${i*86+4})`}><path d="M0 76h400" stroke="#ffffff55" strokeDasharray="12 10"/><path d="M385 20v56" stroke="#fff" strokeWidth="8" strokeDasharray="7 7"/><g style={{transform:`translateX(${Math.pow(p,k)*260}px)`,transition:'transform 1s linear'}}><g style={play}><Beast t={t}/></g></g></g>)}</>);
  if(theme==='hourglass') return svg(<>
    <defs><clipPath id="ht"><path d="M130 30h140l-70 100Z"/></clipPath><clipPath id="hb"><path d="M200 130l70 100H130Z"/></clipPath></defs>
    <path d="M130 30h140l-70 100ZM200 130l70 100H130Z" fill="#ffffff22"/>
    <g stroke="none" fill="#f2c14e"><rect clipPath="url(#ht)" x="130" y={30+p*100} width="140" height={(1-p)*100}/><rect clipPath="url(#hb)" x="130" y={230-p*100} width="140" height={p*100}/></g>
    {running&&<path d="M200 128V228" stroke="#f2c14e" strokeDasharray="6 5" className="stream"/>}
    <path d="M130 30h140l-70 100ZM200 130l70 100H130Z" fill="none" stroke="#fff" strokeWidth="5"/><path d="M115 24h170M115 236h170" stroke="#c98a3e" strokeWidth="12"/></>);
  if(theme==='sport') return svg(<>
    <path d="M345 40v220" stroke="#c6cdf0" strokeWidth="10"/><rect x="330" y="35" width="14" height="95" fill="#fff"/>
    <g className="ball" style={play}><circle r="20" fill="#f7941d"/><path d="M-20 0h40M0-20v40" fill="none"/></g>
    <g className="net" style={play} fill="none" stroke="#fff"><path d="M262 112l14 55h38l14-55M262 112l52 55M328 112l-52 55M284 113l30 54M306 113l-30 54M270 140h50"/></g>
    <path d="M258 112h74" stroke="#ff5d2e" strokeWidth="8"/>
    <text x="20" y="40" fill="#ffd84d" stroke="none" fontSize="26">Jaringan: {Math.floor(p*total/3)}</text></>);
  if(theme==='garden') return svg(<>
    <path d="M200 225Q185 170 200 ${''}120" fill="none" stroke="none"/>
    <path d={`M200 222q${-18*p} ${-80*p} 0 ${-160*p-8}`} fill="none" stroke="#3ccf7a" strokeWidth="10"/>
    {[[.15,195,-1],[.3,170,1],[.5,140,-1],[.65,115,1]].map(([at,y,d],i)=><g key={i} transform={`translate(${200-9*p} ${y}) scale(${d*Math.min(1,Math.max(0,(p-at)*5))} ${Math.min(1,Math.max(0,(p-at)*5))})`}><path d="M0 0q30-35 65-15q-25 30-65 15Z" fill="#3ccf7a"/></g>)}
    <g transform={`translate(200 ${214-160*p}) scale(${Math.max(0,(p-.6)*2.5)})`}>{[0,60,120,180,240,300].map(a=><ellipse key={a} cy="-30" rx="17" ry="28" fill="#ff6f91" transform={`rotate(${a})`}/>)}<circle r="19" fill="#ffd84d"/></g>
    <path d="M140 220h120l-14 38H154Z" fill="#c8643c"/></>);
  return <div className="cm-timer-art"/>;
}
export function Wheel({names,picked,angle}:{names:string[];picked:string[];angle:number}){
  const n=Math.max(1,names.length),a=2*Math.PI/n,col=['#ffd3dd','#cfe3ff','#fff0bd','#d2f2df','#e5d8ff'];
  const pt=(t:number)=>`${200*Math.sin(t)} ${-200*Math.cos(t)}`;
  return <div className="wheelbox"><svg viewBox="-210 -210 420 420" style={{transform:`rotate(${angle}deg)`,transition:'transform 3.2s cubic-bezier(.15,.7,.1,1)'}}>
    <circle r="205" fill="#fff"/>
    {names.map((m,i)=><g key={m}>{n>1?<path d={`M0 0L${pt(i*a)}A200 200 0 ${a>Math.PI?1:0} 1 ${pt((i+1)*a)}Z`} fill={col[(i===n-1&&i%5===0)?2:i%5]}/>:<circle r="200" fill={col[0]}/>}
      <text transform={`rotate(${(i+.5)*360/n-90})`} x="192" textAnchor="end" dominantBaseline="middle" fontSize={Math.max(6,Math.min(18,560/n,240/Math.max(8,m.length)))} fontWeight="700" fill="#27160a" opacity={picked.includes(m)?.35:1}>{m.length>22?m.slice(0,21)+'…':m}</text></g>)}
    <circle r="34" fill="#ffd84d"/></svg><i/></div>;
}
export function Balls({level,opt}:{level:number;opt:{count:number;color:string;shape:string;bg:string;sens:number}}){
  const ref=useRef<HTMLCanvasElement>(null),live=useRef({level,opt});live.current={level,opt};
  useEffect(()=>{
    const g=ref.current!.getContext('2d')!;let id=0;
    const b:{x:number;y:number;vx:number;vy:number}[]=[];
    const draw=()=>{
      const {level,opt}=live.current;
      while(b.length<opt.count)b.push({x:20+Math.random()*560,y:Math.random()*200,vx:Math.random()*2-1,vy:0});b.length=opt.count;
      g.clearRect(0,0,600,340);
      const power=Math.max(0,level*opt.sens-8);
      b.forEach((o,i)=>{
        o.vy+=.35;o.x+=o.vx;o.y+=o.vy;
        if(o.x<16||o.x>584){o.vx*=-1;o.x=Math.max(16,Math.min(584,o.x));}
        if(o.y<16){o.y=16;o.vy=Math.abs(o.vy)*.6;}
        if(o.y>324){o.y=324;o.vy*=-.55;if(power>0&&Math.random()<.3){o.vy=-Math.min(15,power*.22*(.5+Math.random()));o.vx=(Math.random()-.5)*power*.12;}else o.vx*=.95;}
        g.fillStyle=opt.color||['#f2a7bd','#8bb9e8','#f4cf7b','#9dcdb2','#b8a4df'][i%5];g.save();g.translate(o.x,o.y);g.beginPath();
        if(opt.shape==='⭐'){for(let k=0;k<10;k++){const r=k%2?8:18,t=k*Math.PI/5;g.lineTo(r*Math.sin(t),-r*Math.cos(t));}}
        else if(opt.shape==='❤️'){g.moveTo(0,15);g.bezierCurveTo(-30,-5,-10,-24,0,-8);g.bezierCurveTo(10,-24,30,-5,0,15);}
        else g.arc(0,0,16,0,7);
        g.fill();
        if(opt.shape==='😀'){g.fillStyle=g.strokeStyle='#27160a';g.fillRect(-7,-6,4,4);g.fillRect(3,-6,4,4);g.beginPath();g.arc(0,3,7,0,Math.PI);g.stroke();}
        g.restore();
      });
      id=requestAnimationFrame(draw);
    };
    draw();return()=>cancelAnimationFrame(id);
  },[]);
  return <canvas ref={ref} width={600} height={340} className="balls" style={{background:opt.bg}}/>;
}
export function Weather({k}:{k:number}){
  return <svg className={`weather w${k}`} viewBox="0 0 400 240">
    <rect width="400" height="240" rx="18" fill={['#6ec6ff','#8fa8c8','#5d6e91','#2a2f4a'][k]}/>
    {k<2&&<g transform="translate(310 60)"><g className="rays" stroke="#ffd84d" strokeWidth="7" strokeLinecap="round">{[0,45,90,135,180,225,270,315].map(a=><path key={a} d="M0 40v18" transform={`rotate(${a})`}/>)}</g><circle r="32" fill="#ffd84d"/></g>}
    {[[40,50,1],[190,75,1.3],[90,35,.8],[270,45,1.1]].slice(0,[1,3,4,4][k]).map(([x,y,s],i)=><g key={i} transform={`translate(${x} ${y}) scale(${s})`}><path className="cloud" style={{animationDelay:`${-i}s`}} d="M0 30a18 18 0 0 1 14-28a24 24 0 0 1 42 0a17 17 0 0 1 8 32H10Z" fill={k<2?'#fff':k===2?'#c3cbe0':'#6b7290'}/></g>)}
    {k>1&&Array.from({length:k*18},(_,i)=><path key={i} className="drop" style={{animationDelay:`${-(i*.137)%1}s`}} d={`M${(i*53)%400} 100l-5 16`} stroke="#bfe4ff" strokeWidth="3"/>)}
    {k===3&&<path className="bolt" d="M220 95l-30 60h25l-18 55 58-72h-28l22-43Z" fill="#ffe14d"/>}
    <path d="M0 210q200-30 400 0v30H0Z" fill="#14503f"/></svg>;
}
export function Speedo({level,limit}:{level:number;limit:number}){
  const at=(v:number,r:number)=>{const t=(v*2.4-120)*Math.PI/180;return [200+r*Math.sin(t),160-r*Math.cos(t)];};
  return <svg className="speedo" viewBox="0 0 400 290"><circle cx="200" cy="160" r="128" fill="#101018" stroke="#c9ced8" strokeWidth="12"/>
    <path d={`M${at(limit,108)}A108 108 0 ${(100-limit)*2.4>180?1:0} 1 ${at(100,108)}`} fill="none" stroke="#ff2d2d" strokeWidth="12"/>
    {Array.from({length:21},(_,i)=><g key={i}><path d={`M${at(i*5,118)}L${at(i*5,i%2?108:98)}`} stroke="#fff" strokeWidth={i%2?2:4}/>{i%4===0&&<text x={at(i*5,80)[0]} y={at(i*5,80)[1]+6} fill="#fff" textAnchor="middle" fontSize="18" fontStyle="italic">{i*5}</text>}</g>)}
    <g style={{transform:`rotate(${level*2.4-120}deg)`,transformOrigin:'200px 160px',transition:'transform .15s'}}><path d="M194 175L200 45l6 130Z" fill="#ff5a1f"/></g>
    <circle cx="200" cy="160" r="18" fill="#c9ced8"/><text x="200" y="235" textAnchor="middle" fill={level>limit?'#ff4d4d':'#5be37d'} fontSize="34" fontWeight="900" fontStyle="italic">{level}</text></svg>;
}
const pips:Record<string,number[]>={'1':[4],'2':[0,8],'3':[0,4,8],'4':[0,2,6,8],'5':[0,2,4,6,8],'6':[0,2,3,5,6,8]};
const Face=({v}:{v:string})=>pips[v]?<span className="pips">{Array.from({length:9},(_,i)=><b key={i} className={pips[v].includes(i)?'on':''}/>)}</span>:<span>{v}</span>;
export function Dice({value,count,faces,rolling}:{value:string;count:number;faces:string[];rolling:boolean}){
  const v=value.split(' · ');
  return <div className="table">{Array.from({length:count},(_,i)=><div key={i} className={`throw ${rolling?'rolling':''}`} style={{animationDelay:`${i*.08}s`}}><div className="cube">
    {[0,1,2,3,4,5].map(f=><div key={f} className={`side s${f}`}><Face v={f?faces[f%faces.length]:v[i]||'?'}/></div>)}</div></div>)}</div>;
}
