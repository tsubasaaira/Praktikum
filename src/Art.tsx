const K='#2b160c';
const face=(c:string,ear:string,extra='')=>`<path d="${ear}" fill="${c}"/><circle cx="50" cy="58" r="33" fill="${c}"/>${extra}<circle cx="38" cy="54" r="5" fill="${K}" stroke="none"/><circle cx="62" cy="54" r="5" fill="${K}" stroke="none"/><path d="M42 70q8 9 16 0" fill="none"/>`;
const p=(d:string,c:string)=>`<path d="${d}" fill="${c}"/>`, c=(x:number,y:number,r:number,f:string)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const cloud=(f:string)=>p('M25 68a18 18 0 0 1 3-36a24 24 0 0 1 45 2a17 17 0 0 1 0 34Z',f);
const art:Record<string,string>={
'🚀':p('M50 8q28 25 18 65H32Q22 33 50 8Z','#fff')+p('M32 55L15 80l20-6M68 55l17 25-20-6','#ff5d5d')+c(50,40,10,'#6ec6ff')+p('M40 75l10 20 10-20Z','#ffc83d'),
'🪐':c(50,50,27,'#ffb445')+'<ellipse cx="50" cy="52" rx="45" ry="12" fill="none" transform="rotate(-18 50 50)"/>',
'🐆':face('#ffc83d','M18 20l22 18-25 10ZM82 20L60 38l25 10Z','<g fill="#2b160c"><circle cx="50" cy="34" r="4"/><circle cx="25" cy="66" r="4"/><circle cx="75" cy="66" r="4"/></g>'),
'🐇':face('#fff','M30 45Q18 2 36 5q14 6 10 35ZM70 45Q82 2 64 5q-14 6-10 35Z'),
'🐢':p('M12 70q5-45 38-45t38 45Z','#3ccf7a')+c(86,62,12,'#a7e08a')+p('M22 70v14h14V70M62 70v14h14V70','#a7e08a'),
'🏁':p('M25 10v82','none')+p('M27 14h55v36H27Z','#fff')+p('M27 14h18v18H27ZM63 14h19v18H63ZM45 32h18v18H45Z',K),
'⌛':p('M25 10h50q0 25-20 40q20 15 20 40H25q0-25 20-40q-20-15-20-40Z','#fff4d6')+p('M33 84q17-30 34 0Z','#e9b44c'),
'🏀':c(50,50,40,'#f7941d')+p('M10 50h80M50 10v80M22 22q30 28 0 56M78 22q-30 28 0 56','none'),
'⚽':c(50,50,40,'#fff')+p('M50 32l17 13-7 20H40l-7-20Z',K),
'🥅':p('M10 90V20h80v70','none')+p('M10 45h80M10 70h80M35 20v70M62 20v70','none'),
'🌱':p('M50 90V50','none')+p('M50 55Q15 60 15 30q35-3 35 25ZM50 50q0-30 35-28q0 32-35 28Z','#3ccf7a'),
'🌿':p('M50 95V20','none')+p('M50 75Q15 78 15 55q30 0 35 20ZM50 55q32 3 35-22q-30 0-35 22ZM50 40Q20 40 22 15q26 3 28 25Z','#3ccf7a'),
'🌷':p('M50 95V55M50 85q-28 0-30-22q26 0 30 22','#3ccf7a')+p('M22 15l16 18L50 10l12 23 16-18v25q-5 22-28 22T22 40Z','#ff6f91'),
'⭐':p('M50 8l12 27 30 3-23 20 7 30-26-16-26 16 7-30L8 38l30-3Z','#ffd84d'),
'❤️':p('M50 88C5 58 5 20 30 18q14 0 20 14q6-14 20-14c25 2 25 40-20 70Z','#ff5d7a'),
'😀':face('#ffd84d','M0 0Z'),
'🚦':p('M30 5h40v90H30Z','#3a3f5c')+c(50,22,11,'#ff5d5d')+c(50,50,11,'#ffc83d')+c(50,78,11,'#3ccf7a'),
'☀️':p('M50 4v14M50 82v14M4 50h14M82 50h14M18 18l10 10M72 72l10 10M82 18L72 28M18 82l10-10','none')+c(50,50,23,'#ffd84d'),
'☁️':cloud('#fff'),
'🌦️':c(68,30,20,'#ffd84d')+cloud('#fff')+p('M35 78l-5 14M55 78l-5 14','none'),
'⛈️':cloud('#8d96b8')+p('M52 58L38 80h12l-6 18 24-28H55l8-12Z','#ffd84d'),
'〰️':p('M8 50h8M24 35v30M38 15v70M52 30v40M66 20v60M80 40v20M92 50h2','none'),
'🎁':p('M15 42h70v48H15Z','#ff6f91')+p('M10 28h80v16H10Z','#ff8fab')+p('M43 28h14v62H43Z','#ffd84d')+p('M50 28Q20 20 30 8t20 20q10-32 20-20t-20 20','#ffd84d'),
'👑':p('M12 80L8 25l24 22L50 15l18 32 24-22-4 55Z','#ffd84d'),
'👀':c(29,50,22,'#fff')+c(71,50,22,'#fff')+c(34,52,9,K)+c(76,52,9,K),
'🤫':face('#ffd84d','M0 0Z')+p('M44 55h12v38H44Z','#f3b78a'),
'✋':p('M30 92L12 55q6-10 20 6V20q8-9 13 0v28V12q8-9 14 0v36V18q8-9 13 0v34-20q8-9 12 0v40q-2 20-16 20Z','#f3b78a'),
'🧍':c(50,18,14,'#f3b78a')+p('M30 40h40v32H58v24H42V72H30Z','#6ec6ff'),
'📚':p('M10 70h75v18H10Z','#6ec6ff')+p('M18 50h72v18H18Z','#3ccf7a')+p('M12 30h70v18H12Z','#ff6f91'),
'🤝':p('M5 35l25-8 25 20-15 20Z','#f3b78a')+p('M95 35l-25-8-30 25q8 12 20 0l18 20 17-12Z','#c98a5e'),
'✨':p('M40 10l8 30 30 8-30 8-8 30-8-30-30-8 30-8ZM76 60l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z','#ffd84d'),
'🌙':p('M62 8a43 43 0 1 0 30 62Q45 72 62 8Z','#ffe98a'),
'🍀':c(35,35,18,'#3ccf7a')+c(65,35,18,'#3ccf7a')+c(35,62,18,'#3ccf7a')+c(65,62,18,'#3ccf7a')+p('M50 50q0 30 15 45','none'),
'⚡':p('M58 5L18 55h25l-8 40 46-55H54Z','#ffd84d'),
'🐟':p('M65 50l30-25v50Z','#ff9a4d')+'<ellipse cx="42" cy="50" rx="35" ry="26" fill="#ff9a4d"/>'+c(26,44,5,K)};
export default function Art({e,s='1em'}:{e:string;s?:string|number}){
  return <svg className="art" viewBox="0 0 100 100" width={s} height={s} aria-hidden="true" stroke={K} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" dangerouslySetInnerHTML={{__html:art[e]||art['✨']}}/>;
}
