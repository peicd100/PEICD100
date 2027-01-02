// Stable keys shared by the preview, course templates and standalone pages.
const editorialIcons = Object.freeze({
  panel:'左側欄','panel-right':'右側欄', search:'搜尋', sun:'亮色', moon:'暗色', bookmark:'收藏',
  prev:'上一頁',next:'下一頁',up:'向上',down:'向下',top:'回到頂端',bottom:'前往底部',
  'chevron-left':'收合至左','chevron-right':'展開至右','chevron-up':'收合','chevron-down':'展開',
  check:'完成',close:'關閉',plus:'新增',minus:'減少',more:'更多',sliders:'設定',list:'清單',
  grid:'格狀檢視',home:'首頁',copy:'複製',file:'文件',files:'紀錄',book:'參考答案',layers:'題單',
  upload:'上傳',download:'下載',send:'送出',launch:'另開視窗',expand:'全螢幕',shrink:'退出全螢幕',
  clock:'時間',trash:'刪除',pen:'編輯',undo:'復原',redo:'重做',code:'程式碼',terminal:'終端機',
  play:'播放',pause:'暫停',stop:'停止',info:'資訊',warning:'警告',help:'說明',mail:'郵件',
  link:'連結',filter:'篩選',refresh:'重新整理',folder:'資料夾',eye:'檢視'
});

// A small static SVG per action. Vary width along the stroke, with a soft tip.
const editorialStrokes = (() => {
  const ink=(...points)=>{
    let d='';
    for(let i=2;i<points.length;i+=2){
      const x=points[i-2],y=points[i-1],u=points[i],v=points[i+1];
      const length=Math.hypot(u-x,v-y);
      if(!length)continue;
      const dx=(y-v)/length,dy=(u-x)/length;
      const point=(t,w)=>[(x+(u-x)*t+w*dx).toFixed(2),(y+(v-y)*t+w*dy).toFixed(2)].join(' ');
      const a=i===2?.48:.72,b=i===points.length-2?.39:.72;
      d+='M'+point(0,a)+'Q'+point(.42,1.25)+' '+point(1,b)+'Q'+point(1+.95/length,0)+' '+point(1,-b)+
         'Q'+point(.48,-1.1)+' '+point(0,-a)+'Q'+point(-1.12/length,0)+' '+point(0,a)+'Z';
    }
    return '<path d="'+d+'"/>';
  };
  const ring=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="currentColor" stroke-width="1.55"/>';
  const dot=(x,y,r=1.32)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+(r*.93)+'"/>';
  const box=(x,y,u,v)=>ink(x,y,u,y,u,v,x,v,x,y);
  const turn=(d,deg)=>'<g transform="rotate('+deg+' 12 12)">'+d+'</g>';
  const mirror=d=>'<g transform="translate(24 0) scale(-1 1)">'+d+'</g>';
  const repeat=d=>d+turn(d,90)+turn(d,180)+turn(d,270);
  const chev=ink(8,5,15,12,8,19),arr=ink(4,12,20,12)+ink(13,5,20,12,13,19);
  const undo=ink(8,5,3,10,8,15)+ink(3,10,15,10)+'<path d="M15 9C23 9 24 20 15 21C21 19 22 11 15 11Z"/>';
  const tray=ink(3,15,3,20,21,20,21,15);
  const arc='<path d="M3 12A9 9 0 0 1 20 7L18.4 8C15 1 5 4 3 12Z"/>'+ink(20,2,20,8,14,8);
  return Object.freeze({
    search:ring(10,10,7)+ink(15,15,21,21),
    up:turn(arr,-90),down:turn(arr,90),top:ink(3,3,21,3)+ink(12,21,12,7)+ink(5,14,12,7,19,14),
    bottom:ink(3,21,21,21)+ink(12,3,12,17)+ink(5,10,12,17,19,10),
    'chevron-right':chev,'chevron-left':mirror(chev),'chevron-up':turn(chev,-90),'chevron-down':turn(chev,90),
    close:ink(5,5,19,19)+ink(19,5,5,19),plus:ink(4,12,20,12)+ink(12,4,12,20),minus:ink(4,12,20,12),
    more:dot(4,12,1.55)+dot(12,12,1.55)+dot(20,12,1.55),
    sliders:ink(3,7,7,7)+ring(9,7,2.3)+ink(12,7,21,7)+ink(3,17,12,17)+ring(15,17,2.3)+ink(18,17,21,17),
    list:[5,12,19].map(y=>dot(4,y)+ink(9,y,21,y)).join(''),
    grid:box(3,4,21,20)+ink(9,4,9,20)+ink(15,4,15,20)+ink(3,12,21,12),
    home:ink(2,11,12,3,22,11)+ink(5,9,5,21,10,21,10,14,14,14,14,21,19,21,19,9),
    copy:box(8,8,21,21)+ink(4,16,3,16,3,3,16,3,16,4),
    file:ink(4,3,14,3,20,9,20,21,4,21,4,3)+ink(14,3,14,9,20,9)+ink(8,13,16,13)+ink(8,17,14,17),
    files:box(3,7,21,20)+ink(5,7,5,3,19,3,19,7)+ink(9,11,15,11),
    book:ink(12,6,7,4,2,5,2,19,7,18,12,20,17,18,22,19,22,5,17,4,12,6,12,20),
    layers:ink(2,7,12,2,22,7,12,12,2,7)+ink(2,12,12,17,22,12)+ink(2,17,12,22,22,17),
    upload:tray+ink(12,15,12,3)+ink(6,9,12,3,18,9),download:tray+ink(12,3,12,15)+ink(6,9,12,15,18,9),
    send:ink(21,3,14,21,10,14,3,10,21,3,10,14),launch:ink(14,3,21,3,21,10)+ink(21,3,10,14)+ink(9,5,4,5,4,20,19,20,19,15),
    expand:repeat(ink(4,10,4,4,10,4)),shrink:repeat(ink(4,9,9,9,9,4)),
    clock:ring(12,12,9)+ink(12,6,12,12,16,15),trash:ink(3,6,21,6)+ink(8,6,8,3,16,3,16,6)+ink(5,6,6,21,18,21,19,6)+ink(10,10,10,17)+ink(14,10,14,17),
    pen:ink(4,16,17,3,21,7,8,20,3,21,4,16)+ink(14,6,18,10),undo,redo:mirror(undo),
    code:ink(7,7,2,12,7,17)+ink(17,7,22,12,17,17)+ink(14,4,10,20),
    terminal:ink(3,5,10,12,3,19)+ink(12,19,21,19),stop:box(5,5,19,19),
    info:ring(12,12,9)+dot(12,8)+ink(12,11,12,17),warning:ink(12,3,22,20,2,20,12,3)+ink(12,9,12,13)+dot(12,16.5),
    help:ring(12,12,9)+dot(12,17)+'<path d="M8 10C8 4 17 5 16 10Q15 12 13 13L12 15Q10 13 13.5 10Q16 7 11 8Z"/>',
    mail:box(2,5,22,19)+ink(2,6,12,14,22,6),link:ink(9,15,15,9)+
      '<path d="M6 11C-4 20 6 28 14 18L13 17C5 25 0 19 7 12ZM18 13C28 4 18 -4 10 6L11 7C19 -1 24 5 17 12Z"/>',
    filter:ink(2,4,22,4,14,13,14,19,10,21,10,13,2,4),refresh:arc+turn(arc,180),
    folder:ink(3,4,10,4,12,7,21,7,21,20,3,20,3,4)+ink(3,10,21,10),
    eye:ink(2,12,6,7,12,5,18,7,22,12,18,17,12,19,6,17,2,12)+ring(12,12,3)
  });
})();
/* Small, static silhouettes. No font, canvas measurements or remote sprite. */
function editorialIcon(name, size=20, selected=false) {
  const arrow='M9 52Q29 46 80 46L82 52Q32 56 9 52ZM53 17Q71 30 87 46Q90 49 87 53Q70 69 51 83Q61 67 79 49Q62 32 53 17Z';
  const outlines={
    panel:'M29 13L76 12Q89 12 89 25L89 73Q89 86 76 86L24 87Q11 87 11 74L11 26Q11 13 29 13ZM28 19Q17 19 17 27L17 73Q17 81 25 81L76 80Q83 80 83 72L83 25Q83 18 76 18ZM36 19L42 19Q40 52 41 80L37 80Q33 46 36 19Z',
    bookmark:'M20 87Q19 49 20 21Q20 10 30 10L69 9Q80 9 80 21L78 87L73 85L74 22Q74 15 68 15L31 16Q26 16 26 22L25 85ZM22 87Q34 75 49 65Q52 64 54 67L78 87Q63 80 50 72Q34 83 22 87Z',
    sun:'M61 31C43 25 31 37 31 51C31 76 65 77 69 53C71 42 65 33 56 28C71 29 77 42 75 55C71 87 23 83 24 50C25 30 46 19 61 31Z',
    moon:'M43 12C20 24 11 47 24 67C41 92 77 84 89 54C83 93 36 103 16 71C1 46 17 17 43 12ZM43 12C39 44 59 60 89 54C60 70 29 47 43 12Z',
    prev:arrow, next:arrow,
    check:'M10 49Q20 50 38 68Q64 36 91 20Q65 46 42 76Q38 81 34 76Q23 62 10 49Z',
    play:'M23 12Q51 25 84 46Q89 50 83 54Q53 73 23 88Q43 72 77 50Q47 30 23 12ZM22 15L27 17Q29 44 27 84L23 87Q20 45 22 15Z',
    pause:'M29 16L33 15Q37 48 32 84L29 84Q25 51 29 16ZM68 16L70 16Q76 45 70 84L66 84Q63 41 68 16Z'
  };
  if(!Object.hasOwn(editorialIcons,name))return '';
  const px=Number.isFinite(size)&&size>0?size:20;
  if(Object.hasOwn(editorialStrokes,name))
    return '<svg class="glyph" data-ink="'+name+'" width="'+px+'" height="'+px+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor" stroke="none">'+editorialStrokes[name]+'</svg>';
  const right=name==='panel-right';
  const inside=right||name==='panel'?'M17 20H37V80H17Z':name==='bookmark'?'M24 15L77 13L74 83L49 68L23 86Z':'';
  const fill=inside?'<path class="solid" opacity="'+(selected?1:0)+'" d="'+inside+'"/>':'';
  const rays=name==='sun'?Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+' 50 50)" d="M50 3Q56 10 50 17Q44 10 50 3Z"/>').join(''):'';
  return '<svg class="glyph" data-ink="'+name+'" width="'+px+'" height="'+px+'" viewBox="0 0 100 100" aria-hidden="true" focusable="false" fill="currentColor" stroke="none">'+
    '<g'+(right||name==='prev'?' transform="translate(100 0) scale(-1 1)"':'')+'>'+fill+'<path d="'+outlines[right?'panel':name]+'"/>'+rays+'</g></svg>';
}

/* Call in <head>, before painting. Use one key per site or course collection. */
function createEditorialTheme({key='appearance', storage, initial}={}) {
  const root=document.documentElement;
  const valid=value=>value==='light'||value==='dark';
  if(storage===undefined)try{storage=window.localStorage}catch{}
  const read=()=>{try{return storage?.getItem(key)}catch{return null}};
  const stored=read();
  let value=valid(initial)?initial:valid(stored)?stored:
    matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  let render=()=>{};
  function apply(next,persist){
    value=next;
    root.dataset.theme=next;
    root.style.colorScheme=next;
    if(persist)try{storage?.setItem(key,next)}catch{}
    render(next);
  }
  apply(value,stored!==value);
  const sync=()=>{
    const next=read();
    if(valid(next)&&next!==value)apply(next,false);
  };
  window.addEventListener('storage',sync);
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
  return {
    get value(){return value},
    bind(button,changed=()=>{}){
      button.type='button';
      button.classList.add('ed-theme');
      render=theme=>{
        const dark=theme==='dark';
        button.title=dark?'切換為亮色':'切換為暗色';
        button.setAttribute('aria-label',button.title);
        button.innerHTML=editorialIcon(dark?'sun':'moon',21);
        changed(theme);
      };
      button.onclick=()=>apply(value==='dark'?'light':'dark',true);
      render(value);
    }
  };
}
