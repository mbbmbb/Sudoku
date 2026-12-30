'use strict';
const $ = id => document.getElementById(id);
const {Game,rank,formatTime} = Sudoku;
const paths = {
 sound:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 8q4 4 0 8M18.5 4.5q7.5 7.5 0 15"/>',
 muted:'<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 9l6 6m0-6-6 6"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14M12 17h.02"/>',
 pause:'<path d="M8.5 6v12m7-12v12" stroke-width="4"/>',
 play:'<path fill="currentColor" d="M6 4.6q0-2 1.8-1l12 7.4q1.5 1 0 2l-12 7.4Q6 21.5 6 19.4z"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.6 2.2"/>',
 undo:'<path d="M8 4 2.8 9 8 14M3 9h11a6 6 0 0 1 0 12h-3"/>',
 erase:'<path d="m3 13 10-10q1.6-1.5 3.2 0l5 5q1.4 1.4 0 3L11 21H8l-5-5q-1.5-1.5 0-3zM7 9l9 7M11 21h11"/>',
 pen:'<path d="m3 21 1.1-5.5 12.4-12.4q1.5-1.5 3 0l1.4 1.4q1.5 1.5 0 3L8.5 20zM14 6l4 4M4 15.5 8.5 20"/>',
 bulb:'<path d="M9 17h6c0-3.5 4-4.5 4-9A7 7 0 0 0 5 8c0 4.5 4 5.5 4 9ZM9.5 20h5m-4 2.5h3"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>'
};
const cup='<svg viewBox="0 0 56 56" aria-hidden="true"><g stroke-linejoin="round"><path d="M14 14H5q0 14 13 14m24-14h9q0 14-13 14" stroke="#d79725" stroke-width="4" fill="none"/><path d="M24 32h8v11l6 3H18l6-3z" fill="#e19a20"/><path d="M12 9h32c0 19-6 27-16 27S12 28 12 9" fill="#f6ae2f"/><path d="M13 10h26c0 16-3 23-13 24-8-1-13-9-13-24" fill="#ffcf46"/><path fill="#fff9cc" d="m28 13 2.6 5.2 5.5.8-4 4 .9 5.7-5-2.7-5 2.7.9-5.7-4-4 5.5-.8z"/><rect x="10" y="7" width="36" height="5" rx="2.5" fill="#ffe379"/><rect x="16" y="43" width="24" height="8" rx="2.5" fill="#9a6334"/><rect x="21" y="45" width="14" height="4" rx="1" fill="#ffcd56"/><path d="m6 32 1.6 4L12 38l-4.4 1.5L6 44l-1.6-4.5L0 38l4.4-2ZM47 1l1.5 3.5L52 6l-3.5 1.5L47 11l-1.5-3.5L42 6l3.5-1.5Z" fill="#f3bb28"/></g></svg>';
function icon(el,name){
  // Inline icon paths are constant application artwork.
  el.innerHTML=name==='cup'?cup:'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
function medal(i){
  const [light,edge,ink]=[['#ffda63','#eeb029','#884c0c'],['#e0e7ec','#a9bac6','#4d6474'],['#fec194','#da8958','#874622']][i];
  return `<svg viewBox="0 0 34 38" aria-hidden="true"><path d="M10 21 5 37l7-3 4 4 4-14M24 21l5 16-7-3-4 4-4-14" fill="${edge}"/><circle cx="17" cy="15" r="14" fill="${light}" stroke="${edge}" stroke-width="2"/><circle cx="17" cy="15" r="11" fill="none" stroke="white" stroke-opacity=".65"/><text x="17" y="21" fill="${ink}" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="17">${i+1}</text></svg>`;
}
const modes=['기본','킬러'], levels=['쉬움','보통','어려움'];
let mode=0,level=0,game=null,puzzle,selected=-1,note=false,sound=true,audio,toastId;
const cells=[],keys=[],totals=[],historyKey='sudam.v1.';
function read(key,def){
  try{return JSON.parse(localStorage.getItem(historyKey+key))??def}catch{return def}
}
function save(key,val){
  try{localStorage.setItem(historyKey+key,JSON.stringify(val))}
  catch{$('storage').hidden=false}
}
function toast(text){
  $('toast').textContent=text;
  $('toast').hidden=false;
  clearTimeout(toastId);
  toastId=setTimeout(()=>$('toast').hidden=true,1900);
}
function tick(){
  if(!sound)return;
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const a=audio.currentTime,o=audio.createOscillator(),gain=audio.createGain();
    o.frequency.setValueAtTime(770,a);o.frequency.exponentialRampToValueAtTime(360,a+.045);
    gain.gain.setValueAtTime(.045,a);gain.gain.exponentialRampToValueAtTime(.0001,a+.07);
    o.connect(gain).connect(audio.destination);o.start();o.stop(a+.08);
  }catch{}
}
function showSound(){
  icon($('sound'),sound?'sound':'muted');
  $('sound').setAttribute('aria-pressed',sound);
  $('sound').title=sound?'효과음 끄기':'효과음 켜기';
}
$('sound').onclick=()=>{sound=!sound;save('sound',sound);showSound();tick()};
sound=read('sound',true)===true;
showSound();

function recordKey(){return 'rank.'+mode+'.'+level}
function times(){
  const values=read(recordKey(),[]);
  return Array.isArray(values)?values.filter(n=>Number.isSafeInteger(n)&&n>=0).sort((a,b)=>a-b).slice(0,3):[];
}
function drawRecords(){
  $('category').textContent=modes[mode]+' · '+levels[level];
  const values=times();
  $('tops').replaceChildren();
  for(let i=0;i<3;i++){
    const li=document.createElement('li'),time=values[i]==null?'--:--':formatTime(values[i]);
    li.innerHTML=medal(i);
    li.append(time);
    li.classList.toggle('empty',values[i]==null);
    li.setAttribute('aria-label',(i+1)+'위 '+(values[i]==null?'기록 없음':time));
    $('tops').append(li);
  }
}
function pick(){
  const list=PUZZLES.filter(p=>p.mode===mode&&p.level===level&&p!==puzzle);
  return list[Math.floor(Math.random()*list.length)];
}
function buildCages(){
  const board=$('board');
  board.classList.toggle('killer',!!mode);
  board.querySelector('svg')?.remove();
  totals.fill(null);
  if(!mode)return;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 900 900');
  svg.setAttribute('aria-hidden','true');
  svg.classList.add('cages');
  for(const {cells:region,sum} of puzzle.cages){
    totals[Math.min(...region)]=sum;
    let d='';
    for(const i of region){
      const x=i%9*100,y=Math.floor(i/9)*100;
      const l=i%9===0||!region.includes(i-1), r=i%9===8||!region.includes(i+1);
      const t=!region.includes(i-9),b=!region.includes(i+9);
      const seg=(a,b,c,e)=>{d+='M'+(x+a)+' '+(y+b)+'L'+(x+c)+' '+(y+e)};
      if(t)seg(l?7:0,7,r?93:100,7);
      if(b)seg(l?7:0,93,r?93:100,93);
      if(l)seg(7,t?7:0,7,b?93:100);
      if(r)seg(93,t?7:0,93,b?93:100);
      for(const dx of [-1,1])for(const dy of [-1,1]){
        if((dx===1?r:l)||(dy===1?b:t)||region.includes(i+dx+9*dy))continue;
        const a=dx===1?100:0,c=dy===1?100:0;
        seg(a,c-dy*7,a-dx*7,c-dy*7);seg(a-dx*7,c-dy*7,a-dx*7,c);
      }
    }
    const path=document.createElementNS(ns,'path');
    for(const [k,v] of Object.entries({d,stroke:'#537066','stroke-width':2.4,'stroke-dasharray':'5 5',fill:'none','stroke-linecap':'round'}))path.setAttribute(k,v);
    svg.append(path);
  }
  board.append(svg);
}
function render(){
  const values=game?.values||Array.from(puzzle.givens,Number);
  const same=values[selected], cage=puzzle.cages.find(c=>c.cells.includes(selected));
  for(let i=0;i<81;i++){
    const el=cells[i],v=values[i],fixed=puzzle.givens[i]!=='0';
    const peer=selected>=0&&(Math.floor(i/9)===Math.floor(selected/9)||i%9===selected%9||
      (Math.floor(i/27)===Math.floor(selected/27)&&Math.floor(i%9/3)===Math.floor(selected%9/3))||cage?.cells.includes(i));
    el.className='cell'+(!fixed?' user':'')+(peer?' peer':'')+(same&&v===same?' equal':'')+(i===selected?' selected':'')+(game?.conflict(i)?' error':'');
    el.tabIndex=i===(selected<0?0:selected)?0:-1;
    el.textContent=v||'';
    if(game?.notes[i]){
      const mini=document.createElement('span');
      mini.className='mini';
      for(let d=1;d<=9;d++){
        const s=document.createElement('i');
        s.textContent=(game.notes[i]&(1<<d))?d:'';
        mini.append(s);
      }
      el.append(mini);
    }
    if(totals[i]){
      const sum=document.createElement('span');sum.className='sum';sum.textContent=totals[i];el.append(sum);
    }
    const region=puzzle.cages.find(c=>c.cells.includes(i));
    const memos=el.querySelector('.mini')?.textContent;
    el.setAttribute('aria-label', (Math.floor(i/9)+1)+'행 '+(i%9+1)+'열 '+(v||'빈칸')+(fixed?' 고정':'')+(region?' 합계 '+region.sum:'')+(memos?' 메모 '+memos.split('').join(', '):''));
  }
  keys.forEach((el,i)=>{
    el.classList.toggle('done',values.filter(n=>n===i+1).length===9);
    el.classList.toggle('match',same===i+1);
  });
  $('board').inert=!!game?.paused;
  $('cover').hidden=!game?.paused;
  $('notes').setAttribute('aria-pressed',note);
  $('pause').disabled=!game||game.finished;
  icon($('pause'),game?.paused?'play':'pause');
  $('pause').title=game?.paused?'계속하기':'일시정지';
  $('pause').setAttribute('aria-label',$('pause').title);
  $('startText').textContent=game?'새 게임':'게임 시작';
  $('time').textContent=formatTime(game?.elapsed);
  for(const [id,value] of [['modes',mode],['levels',level]])
    Array.from($(id).children).forEach((btn,i)=>btn.setAttribute('aria-pressed',i===value));
}
function checkpoint(){
  if(game&&!game.finished)save('active',{id:PUZZLES.indexOf(puzzle),state:game.snapshot(),selected,note});
}
function setup(){
  buildCages();drawRecords();render();
  save('option',[mode,level]);
}
function preview(m,l){
  mode=m;level=l;game=null;note=false;selected=-1;puzzle=pick();
  save('active',null);setup();
}
function begin(){
  game=new Game(puzzle);
  if(selected<0||puzzle.givens[selected]!=='0')selected=puzzle.givens.indexOf('0');
  render();checkpoint();tick();
}
function pause(){
  if(!game||game.finished)return;
  if(game.paused)game.resume();else game.pause();
  render();checkpoint();
}
function modal(title,lines,action,callback,kind=''){
  const dlg=$('dialog'),live=game&&!game.finished&&!game.paused;
  if(live)pause();
  $('heading').textContent=title;
  $('content').replaceChildren();
  $('content').className=kind;
  lines.forEach((line,i)=>{
    const p=document.createElement(kind==='win'&&i===1?'strong':'p');
    p.textContent=line;$('content').append(p);
  });
  $('award').hidden=kind!=='win';
  $('ok').textContent=action;
  $('back').hidden=!callback;
  $('back').textContent=kind==='win'?'판 보기':'취소';
  dlg.returnValue='';
  dlg.onclose=()=>{
    if(live&&game?.paused)pause();
    if(dlg.returnValue==='ok'&&callback)callback();
  };
  dlg.showModal();
}
$('close').onclick=$('back').onclick=()=>$('dialog').close();
$('ok').onclick=()=>$('dialog').close('ok');
$('help').onclick=()=>modal('게임 방법',[
 '가로줄, 세로줄, 굵은 선으로 나뉜 3×3 칸에 1부터 9까지 한 번씩 넣어 줘.',
 '킬러 스도쿠에서는 점선 안 숫자의 합이 왼쪽 위의 수와 같아야 해. 같은 점선 안에서는 숫자를 중복해서 쓸 수 없어.',
 '메모를 켜면 후보 숫자를 적을 수 있어. 빨간색은 규칙에 어긋난다는 뜻이야. 힌트를 누르면 한 칸을 채워 줘.',
 '방향키로 이동하고 숫자 키로 입력해. 지우기는 Delete, 메모는 M, 실행 취소는 Ctrl+Z야.',
 '일시정지한 시간은 기록에서 빠져. 상위 3개 기록은 게임 종류와 난이도별로 이 브라우저에 저장돼.'
],'확인',null,'rules');
function replaceGame(callback){
  if(game&&!game.finished)modal('새 게임을 시작할까?',['지금 풀고 있는 판의 진행 상황이 사라져.'],'새 게임',callback);
  else callback();
}
function change(m,l){
  if(mode===m&&level===l)return;
  const active=game&&!game.finished;
  replaceGame(()=>{preview(m,l);if(active)begin()});
}
function next(){preview(mode,level);begin()}
$('start').onclick=()=>game?replaceGame(next):begin();
$('pause').onclick=$('resume').onclick=pause;
Array.from($('modes').children).forEach((el,i)=>el.onclick=()=>change(i,level));
Array.from($('levels').children).forEach((el,i)=>el.onclick=()=>change(mode,i));
function afterMove(){
  tick();render();
  if(!game.finished){checkpoint();return}
  const ms=Math.floor(game.elapsed/1000)*1000;
  const result=rank(times(),ms);
  save(recordKey(),result.records);save('active',null);drawRecords();
  modal(result.best?'신기록 달성!':'퍼즐 완성!',[
    modes[mode]+' 스도쿠 · '+levels[level],formatTime(ms),
    result.place?'내 기록 '+result.place+'위에 올랐어!':'모든 칸을 정확히 채웠어!'
  ],'한 판 더',next,'win');
}
function ready(){
  if(game?.finished){toast('새 게임을 눌러 다음 판에 도전해 봐.');return false}
  if(game?.paused){toast('계속하기를 눌러 줘.');return false}
  return true;
}
function type(n){
  if(!ready())return;
  if(selected<0){toast('먼저 빈칸을 선택해 줘.');return}
  if(puzzle.givens[selected]!=='0'){toast('처음부터 있던 숫자는 바꿀 수 없어.');return}
  if(!game)begin();
  if(game.input(selected,n,note))afterMove();
  else if(note&&game.values[selected])toast('숫자를 지우면 메모할 수 있어.');
}
$('undo').onclick=()=>{if(ready()){if(game?.undo())afterMove();else toast('되돌릴 입력이 없어.')}};
$('erase').onclick=()=>{if(ready()){if(game?.erase(selected))afterMove();else toast('지울 숫자나 메모를 선택해 줘.')}};
$('notes').onclick=()=>{if(ready()){note=!note;render();checkpoint()}};
$('hint').onclick=()=>{
  if(!ready())return;
  if(!game)begin();
  const i=game.hint(selected);
  if(i>=0){selected=i;afterMove()}
};
for(let i=0;i<81;i++){
  const c=document.createElement('button');
  c.onclick=()=>{selected=i;render()};
  cells.push(c);$('board').append(c);
}
for(let i=1;i<=9;i++){
  const key=document.createElement('button');key.textContent=i;
  key.onclick=()=>type(i);keys.push(key);$('pad').append(key);
}
document.addEventListener('keydown',e=>{
  if($('dialog').open||e.altKey)return;
  if(e.ctrlKey||e.metaKey){
    if(e.code==='KeyZ'){e.preventDefault();$('undo').click()}return;
  }
  if(e.key==='Escape'){pause();return}
  if(game?.paused)return;
  if(/^([1-9])$/.test(e.key))type(Number(e.key));
  else if(['0','Delete','Backspace'].includes(e.key))$('erase').click();
  else if(e.code==='KeyM')$('notes').click();
  else if(e.key.startsWith('Arrow')){
    if(selected<0)selected=0;
    else if(e.key==='ArrowUp'&&selected>=9)selected-=9;
    else if(e.key==='ArrowDown'&&selected<72)selected+=9;
    else if(e.key==='ArrowLeft'&&selected%9>0)selected--;
    else if(e.key==='ArrowRight'&&selected%9<8)selected++;
    render();cells[selected].focus();
  }else return;
  e.preventDefault();
});
function init(){
  const active=read('active',null);
  if(active&&Number.isInteger(active.id)&&PUZZLES[active.id]){
    try{
      puzzle=PUZZLES[active.id];mode=puzzle.mode;level=puzzle.level;
      game=Game.restore(puzzle,active.state);
      selected=Number.isInteger(active.selected)&&active.selected>=0&&active.selected<81?active.selected:-1;
      note=active.note===true;
      if(!game.finished){setup();return}
    }catch{save('active',null)}
  }
  const opt=read('option',[]);
  preview([0,1].includes(opt[0])?opt[0]:0,[0,1,2].includes(opt[1])?opt[1]:0);
}
init();
setInterval(()=>{if(game&&!game.paused&&!game.finished)$('time').textContent=formatTime(game.elapsed)},200);
setInterval(()=>{if(game&&!game.paused&&!game.finished&&!document.hidden)checkpoint()},5000);
function background(){if(game&&!game.paused&&!game.finished)pause()}
window.addEventListener('pagehide',background);
document.addEventListener('visibilitychange',()=>{if(document.hidden)background()});
