'use strict';
const $ = id => document.getElementById(id);
const places = [
 ['臺北市','信義區',25.0375,121.5637,1],
 ['新北市','板橋區',25.012,121.4657,1],
 ['基隆市','中正區',25.1317,121.7447,1],
 ['桃園市','桃園區',24.9932,121.301,1],
 ['新竹市','北區',24.8066,120.9686,1],
 ['新竹縣','竹北市',24.827,121.0129,1],
 ['苗栗縣','苗栗市',24.5649,120.8208,2],
 ['臺中市','西屯區',24.1618,120.6469,2],
 ['彰化縣','彰化市',24.0755,120.5446,2],
 ['南投縣','南投市',23.9026,120.6907,2],
 ['雲林縣','斗六市',23.6991,120.5263,2],
 ['嘉義市','東區',23.4811,120.4535,3],
 ['嘉義縣','太保市',23.4588,120.2931,3],
 ['臺南市','安平區',22.9921,120.185,3],
 ['高雄市','苓雅區',22.621,120.3118,3],
 ['屏東縣','屏東市',22.683,120.488,3],
 ['宜蘭縣','宜蘭市',24.7306,121.7631,4],
 ['花蓮縣','花蓮市',23.9913,121.6198,4],
 ['臺東縣','臺東市',22.7554,121.1505,4],
 ['澎湖縣','馬公市',23.57,119.5664,5],
 ['金門縣','金城鎮',24.4368,118.3186,5],
 ['連江縣','南竿鄉',26.1577,119.9519,5]
].map(([name,area,lat,lon,region],id)=>({name,area,lat,lon,region,id}));
const regions=['全部','北部','中部','南部','東部','離島'];
const metrics={
 temp:['氣溫','°C','temperature_2m',1],
 feel:['體感','°C','apparent_temperature',1],
 hum:['濕度','%','relative_humidity_2m',0],
 rain:['雨量','mm','precipitation',2],
 wind:['風速','m/s','wind_speed_10m',1]
};
const keys=Object.keys(metrics);
const url='https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({
 latitude:places.map(p=>p.lat).join(','),longitude:places.map(p=>p.lon).join(','),
 current:[...keys.map(k=>metrics[k][2]),'weather_code','is_day'].join(','),
 hourly:'temperature_2m',forecast_hours:25,wind_speed_unit:'ms',timezone:'Asia/Taipei'
});
const valid=Number.isFinite;
const cacheKey='isle-weather-v1';
let metric='temp', region=0, desc=true, busy=false, stamp=0, failed=false;
function fmt(p,k,unit=true){
 if(!valid(p[k]))return '—';
 let val=p[k].toFixed(metrics[k][3]);
 if(k==='rain')val=String(+val);
 const suffix=k==='temp'||k==='feel'?'°':k==='hum'?'%':'';
 return val+(unit?metrics[k][1]:suffix);
}
function wx(p){
 const code=p.code;
 if(!valid(code))return '—';
 let label=({0:'晴',1:'晴時多雲',2:'多雲',3:'陰',45:'霧',48:'霧',51:'毛毛雨',53:'毛毛雨',55:'毛毛雨',56:'凍雨',57:'凍雨',61:'小雨',63:'中雨',65:'大雨',66:'凍雨',67:'凍雨',71:'小雪',73:'中雪',75:'大雪',77:'雪粒',80:'短暫雨',81:'陣雨',82:'強陣雨',85:'陣雪',86:'強陣雪',95:'雷雨',96:'雷雨伴冰雹',99:'雷雨伴冰雹'})[code];
 if(!label)return '—';
 const cloud='<path fill="var(--cloud)" d="M8 22a5.5 5.5 0 0 1-.7-11A8 8 0 0 1 22.6 12a5 5 0 1 1 1 10Z"/>';
 const sky=p.day?'<circle cx="16" cy="16" r="7" fill="#ffbf52" stroke="#b36b1c"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2" stroke="#d2882b"/>':'<path fill="#f2d38e" d="M20 3A13 13 0 1 0 29 21Q11 22 20 3Z"/>';
 const rain='<path d="M11 25l-2 4m9-4-2 4m9-4-2 4" stroke="#4495bb" stroke-width="2.5"/>';
 let icon=code===0?sky:code<3?'<g transform="translate(10 -2) scale(.72)">'+sky+'</g><g transform="translate(-1 5) scale(.93)">'+cloud+'</g>':code===3?'<g transform="translate(3 -2) scale(.92)">'+cloud+'</g><g transform="translate(-1 5) scale(.92)">'+cloud+'</g>':cloud+(code<50?'<path d="M4 25h22M9 29h20"/>':code>=95?'<path fill="#ffbd45" d="M15 17h6l-4 6h4l-9 8 2-6h-4z"/>':(code>=71&&code<=77)||code===85||code===86?'<path d="M9 26h.1M16 29h.1M23 26h.1" stroke-width="3"/>':rain);
 return '<span class="wx" title="'+label+'"><svg aria-hidden="true" viewBox="0 0 32 32" stroke="var(--muted)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none">'+icon+'</svg><span>'+label+'</span></span>';
}
function summary(){
 const list=places.filter(p=>valid(p.temp)).sort((a,b)=>b.temp-a.temp);
 const hi=list[0],lo=list.at(-1);
 $('summary').innerHTML=['最高溫','最低溫','全臺溫差'].map((name,i)=>{
  const p=[hi,lo][i], n=p?p.temp:hi&&list.length>1?hi.temp-lo.temp:null;
  const tied=p?list.filter(x=>x.temp===n):[];
  const title=tied.map(x=>x.name).join('、');
  const icon=['M12 21V3m-7 7 7-7 7 7','M12 3v18m-7-7 7 7 7-7','M3 12h18m-5-5 5 5-5 5M8 7l-5 5 5 5'][i];
  return '<div class="stat"><label><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icon+'"/></svg>'+name+'</label><div class="value"><strong class="'+['high','low',''][i]+'">'+(valid(n)?n.toFixed(1)+'<small>°C</small>':'—')+'</strong>'+(p?'<span title="'+title+'">'+p.name+(tied.length>1?'等'+tied.length+'地':'')+'</span>':'')+'</div></div>';
 }).join('');
}
const arrow=on=>'<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true">'+(on?'<path transform="rotate('+(desc?0:180)+' 8 8)" d="M8 2v12m-5-5 5 5 5-5"/>':'<path d="m5 6 3-3 3 3m-6 4 3 3 3-3"/>')+'</svg>';
function controls(){
 $('regions').innerHTML=regions.map((r,i)=>'<button aria-pressed="false"><span>'+r+'</span></button>').join('');
 [...$('regions').children].forEach((btn,i)=>btn.onclick=()=>{region=i;render()});
 $('fields').innerHTML='<th scope="col">縣市</th><th scope="col">天氣</th>'+keys.map(k=>'<th scope="col"><button data-key="'+k+'">'+metrics[k][0]+'</button></th>').join('');
 $('fields').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
  desc=btn.dataset.key===metric?!desc:true;metric=btn.dataset.key;render();
 });
 $('metric').innerHTML=keys.map(k=>'<option value="'+k+'">'+metrics[k][0]+' ('+metrics[k][1]+')</option>').join('');
 $('metric').onchange=e=>{metric=e.target.value;desc=true;render()};
 for(const id of ['first','second']){
  $(id).innerHTML=places.map(p=>'<option value="'+p.id+'">'+p.name+'</option>').join('');
  $(id).onchange=pair;
 }
 document.querySelectorAll('.select').forEach(s=>s.insertAdjacentHTML('beforeend',editorialIcon('chevron-down',16)));
 $('refresh').innerHTML=editorialIcon('refresh',21);
 $('close').innerHTML=editorialIcon('close',21);
 $('close').onclick=()=>$('compare').close();
 $('compare').onclick=e=>{if(e.target===$('compare')&&!e.target.matches(':hover'))$('compare').close()};
 $('refresh').onclick=$('retry').onclick=load;
 theme.bind($('theme'));
}
function table(){
 const sorted=places.filter(p=>!region||p.region===region).sort((a,b)=>{
  if(!valid(a[metric])||!valid(b[metric]))return Number(valid(b[metric]))-Number(valid(a[metric]));
  return (desc?-1:1)*(a[metric]-b[metric]);
 });
 [...$('regions').children].forEach((btn,i)=>{
  btn.setAttribute('aria-pressed',region===i);
  btn.firstChild.classList.toggle('ed-underline',region===i);
 });
 $('metric').value=metric;
 $('fields').querySelectorAll('button').forEach(btn=>{
  const k=btn.dataset.key,on=metric===k;
  if(on)btn.parentElement.setAttribute('aria-sort',desc?'descending':'ascending');
  else btn.parentElement.removeAttribute('aria-sort');
  btn.innerHTML=metrics[k][0]+(k==='rain'||k==='wind'?'<small class="unit"> '+metrics[k][1]+'</small>':'')+arrow(on);
  btn.title=metrics[k][0]+'（'+metrics[k][1]+'），點選由'+(on&&desc?'低到高':'高到低')+'排序';
 });
 const focused=document.activeElement.closest('#rows tr')?.dataset.id;
 $('rows').innerHTML=sorted.map(p=>'<tr data-id="'+p.id+'"><td><button '+(stamp?'':'disabled ')+'aria-label="比較'+p.name+'與其他縣市">'+p.name+'</button></td><td>'+wx(p)+'</td>'+keys.map(k=>'<td class="'+(metric===k?'em':'')+'">'+fmt(p,k,false)+'</td>').join('')+'</tr>').join('');
 if(focused)$('rows').querySelector('[data-id="'+focused+'"] button')?.focus({preventScroll:true});
 $('context').textContent='共 '+sorted.length+' 個縣市。氣溫、體感以 °C 表示，雨量為前 15 分鐘累積量（mm），風速單位為 m/s。';
}
function drawMap(){
 let values=places.map(p=>p[metric]).filter(valid);
 const min=Math.min(...values),max=Math.max(...values);
 let palette=['#679ec7','#80c6bf','#c3d9a6','#f4da88','#f3aa65','#df7550'];
 if(metric==='hum'||metric==='rain')palette=['#dce8e1','#a3d7cb','#6cbac1','#488fbc','#42619c'];
 if(metric==='wind')palette=['#e0dfc5','#a8d6bc','#73bcab','#478e98','#475c8b'];
 function fill(p){
  if(!valid(p[metric]))return 'var(--line)';
  if(min===max)return palette[0];
  const f=(p[metric]-min)/(max-min)*(palette.length-1),i=Math.floor(f);
  return 'color-mix(in srgb,'+palette[i]+' '+(100-(f-i)*100)+'%,'+(palette[i+1]||palette[i])+')';
 }
 const marks=[
  [0,314,53,402,23],[2,336,43,420,82],[16,338,99,420,147],[17,302,208,395,237],
  [18,248,339,343,352],[15,197,398,276,452],
  [3,276,74,189,34],[4,242,90,153,96],[7,211,168,139,164],
  [11,178,261,97,287],[13,153,319,76,346],[14,161,375,73,416]
 ];
 function label(id,x,y){
  const p=places[id];
  return '<g class="caption" text-anchor="middle" transform="translate('+x+' '+y+')" data-id="'+id+'"><rect x="-44" y="-22" width="88" height="51" fill="transparent"/><text y="-2">'+p.name+'</text><text class="num" y="22">'+fmt(p,metric,false)+'</text></g>';
 }
 let paths=places.map(p=>'<path data-id="'+p.id+'" class="land" d="'+borders[p.name]+'" fill="'+fill(p)+'"><title>'+p.name+' '+fmt(p,metric)+'</title></path>').join('');
 let tags=marks.map(([id,x,y,a,b])=>{
  const side=a>x?1:-1;
  return '<g pointer-events="none"><path class="leader" d="M'+x+','+y+' L'+(a-side*52)+','+b+' H'+(a-side*33)+'"/><circle cx="'+x+'" cy="'+y+'" r="3.4" fill="var(--ink)" stroke="var(--bg)" stroke-width="1.4"/></g>'+label(id,a,b);
 }).join('');
 $('map').innerHTML='<g fill="none" stroke="var(--line)" stroke-dasharray="3 4"><path d="M95 3V263M7 94H95M7 186H95"/></g>'+paths+tags+
 [21,20,19].map((id,i)=>label(id,51,18+i*92)).join('')+
 '<g transform="translate(442 419)" fill="var(--muted)" text-anchor="middle"><text y="-12" font-size="14">N</text><path d="M0 -5L-7 21L0 16L7 21Z"/><path d="M0 -2V15L5 18Z" fill="var(--bg)"/></g>';
 $('legend').innerHTML=values.length?'<div class="leg">'+fmt({[metric]:min},metric)+'<i style="background:'+(min===max?palette[0]:'linear-gradient(90deg,'+palette.join(',')+')')+'"></i>'+fmt({[metric]:max},metric)+'</div>':'';
}
function interact(){
 for(const el of [$('map'),$('rows')]){
  el.onclick=e=>{
   const item=e.target.closest('[data-id]');
   if(!item||!stamp)return;
   const id=+item.dataset.id;
   $('first').value=id;
   $('second').value=id===0?14:0;
   highlight(null);pair();$('compare').showModal();$('compare').scrollTop=0;
  };
  el.onpointermove=e=>{
   const id=e.target.closest('[data-id]')?.dataset.id;
   highlight(id);
   if(id&&el===$('map')){
    const tip=$('tooltip'),box=el.getBoundingClientRect(),p=places[id];
    tip.textContent=p.name+'　'+fmt(p,metric);tip.hidden=false;
    tip.style.left=Math.max(72,Math.min(box.width-72,e.clientX-box.left))+'px';
    tip.style.top=(e.clientY-box.top-9)+'px';
   }
  };
  el.onpointerleave=()=>highlight(null);
 }
}
function highlight(id){
 document.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));
 $('tooltip').hidden=true;
 if(id!=null)document.querySelectorAll('[data-id="'+id+'"]').forEach(el=>el.classList.add('active'));
}
function render(){
 summary();table();drawMap();
 if($('compare').open)pair();
}
function pair(){
 const a=places[$('first').value],b=places[$('second').value];
 for(let i=0;i<places.length;i++){
  $('first').options[i].disabled=i===b.id;
  $('second').options[i].disabled=i===a.id;
 }
 $('asof').textContent=places[0].time.replace('T',' ')+' 臺灣時間 · 模型估算'+(failed?'（上次資料）':'');
 const row=(title,left,right)=>'<div class="match"><span>'+left+'</span><small>'+title+'</small><span>'+right+'</span></div>';
 const diff=a.temp-b.temp;
 $('comparison').innerHTML=row('代表地點',a.area,b.area)+row('天氣',wx(a),wx(b))+
 keys.map(k=>row(k==='rain'?'近 15 分鐘雨量':metrics[k][0],fmt(a,k),fmt(b,k))).join('')+
 '<p id="delta">'+(!valid(a.temp)||!valid(b.temp)?'氣溫資料不足':diff===0?'兩地氣溫相同':a.name+'比'+b.name+(diff>0?'高 ':'低 ')+Math.abs(diff).toFixed(1)+'°C')+'</p>';
 const times=a.hours,temps=[a.series,b.series],values=temps.flat().filter(valid);
 const lo=Math.floor(Math.min(...values))-1,hi=Math.ceil(Math.max(...values))+1;
 const x=i=>36+i*18,y=v=>135-(v-lo)*124/(hi-lo);
 let chart='';
 if(values.length){
  for(const v of [lo,(lo+hi)/2,hi]){
   chart+='<path d="M36 '+y(v)+'H450" stroke="var(--line)"/><text x="30" y="'+(y(v)+5)+'" text-anchor="end">'+v+'</text>';
  }
  for(const i of [0,6,12,18,23])chart+='<text x="'+x(i)+'" y="159" text-anchor="middle">'+times[i].slice(11)+'</text>';
  temps.forEach((series,index)=>{
   const path=series.map((v,i)=>valid(v)?(valid(series[i-1])?'L':'M')+x(i)+' '+y(v):'').join('');
   chart+='<path d="'+path+'" fill="none" stroke="var(--'+(index?'red':'accent')+')" stroke-width="3" stroke-linejoin="round" '+(index?'stroke-dasharray="6 3"':'')+'/>';
  });
 }
 $('plot').innerHTML=values.length?'<svg viewBox="0 0 480 170" aria-hidden="true" fill="var(--muted)" font-size="16">'+chart+'</svg><small>實線　'+a.name+'　　虛線　'+b.name+'</small>':'暫無逐時預報';
 $('hourly').querySelector('table').innerHTML='<thead><tr><th>臺灣時間</th><th>'+a.name+'</th><th>'+b.name+'</th></tr></thead><tbody>'+
 times.map((t,i)=>'<tr><td>'+t.slice(5).replace('T',' ')+'</td>'+temps.map(s=>'<td>'+fmt({temp:s[i]},'temp')+'</td>').join('')+'</tr>').join('')+'</tbody>';
}
const ageLimit=30*60*1000;
function apply(rows,cached=false){
 const iso=t=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t);
 if(!Array.isArray(rows)||rows.length!==places.length)throw Error('count');
 const time=rows[0].current.time,at=Date.parse(time+':00+08:00');
 const age=Date.now()-at;
 if(!iso(time)||!valid(at)||age< -900000||age>(cached?6*3600000:ageLimit)||at<stamp)throw Error('time');
 const next=rows.map(({current:c,hourly:h,location_id},i)=>{
  if((location_id??0)!==i||c.time!==time||c.interval!==900||h.time.length!==25||!h.time.every(iso)||h.temperature_2m.length!==25)throw Error('format');
  let point={time,day:c.is_day===1,code:c.weather_code,hours:h.time.slice(1),series:h.temperature_2m.slice(1)};
  for(const k of keys){
   const v=c[metrics[k][2]];
   point[k]=valid(v)?Number(v.toFixed(metrics[k][3])):null;
  }
  return point;
 });
 if(!next.some(p=>valid(p.temp)))throw Error('empty');
 next.forEach((p,i)=>Object.assign(places[i],p));
 stamp=at;
}
function status(){
 const old=failed||Date.now()-stamp>ageLimit;
 $('refresh').disabled=$('retry').disabled=busy;
 $('time').classList.toggle('live',!!stamp&&!old);
 const t=places[0].time;
 $('time').innerHTML=busy?'更新中…':!stamp?'未取得資料':'<span class="date">'+t.slice(5,10).replace('-','/')+' 臺灣時間</span>'+t.slice(11)+(old?' 舊資料':' 模型估算');
 $('notice').hidden=!failed;
 $('notice').firstChild.textContent=stamp?'更新失敗，目前顯示 '+t.replace('T',' ')+' 的資料。':'暫時無法取得天氣，請稍後再試。';
}
async function load(){
 if(busy)return;
 busy=true;status();
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),14000);
 try{
  const response=await fetch(url,{signal:ctl.signal,cache:'no-store'});
  if(!response.ok)throw Error('weather');
  const rows=await response.json();apply(rows);
  failed=false;
  try{localStorage.setItem(cacheKey,JSON.stringify(rows))}catch{}
 }catch{failed=true}
 finally{clearTimeout(timer);busy=false;render();status()}
}
controls();interact();
try{apply(JSON.parse(localStorage.getItem(cacheKey)),true)}catch{}
render();status();
if(!stamp||Date.now()-stamp>=900000)load();
function check(){
 if(!document.hidden&&(failed||Date.now()-stamp>=900000))load();
}
setInterval(check,900000);
document.addEventListener('visibilitychange',check);
window.addEventListener('online',check);
