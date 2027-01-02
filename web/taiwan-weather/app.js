'use strict';
// id, 全名, 短名, 代表點, 緯度, 經度, 方塊列, 方塊欄
const PLACES = [
  ['KEE','基隆市','基隆','中正區',25.1317,121.7447,1,6],
  ['TPE','臺北市','臺北','信義區',25.0375,121.5637,1,5],
  ['NWT','新北市','新北','板橋區',25.0120,121.4657,2,5],
  ['TAO','桃園市','桃園','桃園區',24.9932,121.3010,2,4],
  ['HSZ','新竹市','新竹市','北區',24.8066,120.9686,3,3],
  ['HSQ','新竹縣','新竹縣','竹北市',24.8270,121.0129,3,4],
  ['ILA','宜蘭縣','宜蘭','宜蘭市',24.7306,121.7631,3,5],
  ['MIA','苗栗縣','苗栗','苗栗市',24.5649,120.8208,4,3],
  ['TXG','臺中市','臺中','西屯區',24.1618,120.6469,4,4],
  ['CHA','彰化縣','彰化','彰化市',24.0755,120.5446,5,3],
  ['NAN','南投縣','南投','南投市',23.9026,120.6907,5,4],
  ['HUA','花蓮縣','花蓮','花蓮市',23.9913,121.6198,5,5],
  ['YUN','雲林縣','雲林','斗六市',23.6991,120.5263,6,3],
  ['CYI','嘉義市','嘉義市','東區',23.4811,120.4535,6,4],
  ['CYQ','嘉義縣','嘉義縣','太保市',23.4588,120.2931,7,3],
  ['TNN','臺南市','臺南','安平區',22.9921,120.1850,8,3],
  ['KHH','高雄市','高雄','苓雅區',22.6210,120.3118,8,4],
  ['PIF','屏東縣','屏東','屏東市',22.6830,120.4880,9,4],
  ['TTT','臺東縣','臺東','臺東市',22.7554,121.1505,8,5],
  ['PEN','澎湖縣','澎湖','馬公市',23.5700,119.5664,7,1],
  ['KIN','金門縣','金門','金城鎮',24.4368,118.3186,4,1],
  ['LIE','連江縣','連江','南竿鄉',26.1577,119.9519,1,1],
].map(([id,full,name,seat,lat,lon,r,c]) => ({id,full,name,seat,lat,lon,r,c}));
const byId = new Map(PLACES.map(p => [p.id,p]));

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const r0 = v => String(Math.round(v) || 0);
const r1 = v => (Math.round(v*10)/10 || 0).toFixed(1);
// 蒲福風級上限（公尺／秒），中央氣象署同用此分級
const BF = [.3,1.6,3.4,5.5,8,10.8,13.9,17.2,20.8,24.5,28.5,32.7,37,41.5,46.2,51,56.1];
const beaufort = v => { const i = BF.findIndex(x => v < x); return i < 0 ? 17 : i; };
const DIR = ['北','東北','東','東南','南','西南','西','西北'];

const METRICS = {
  temp:{label:'氣溫',unit:'°C',short:'°',f:r1,hour:'temperature_2m',scale:'heat',range:true,note:'圓點是現在，橫帶是今天的最低到最高溫。',title:'氣溫'},
  feel:{label:'體感',unit:'°C',short:'°',f:r1,hour:'apparent_temperature',scale:'heat',range:true,note:'綜合溫度、濕度、風和日照。圓點是現在，橫帶是今天的低到高。',title:'體感溫度'},
  rain:{label:'降雨機率',unit:'%',short:'%',f:r0,hour:'precipitation_probability',scale:'rain',max:100,note:'目前這個整點小時內，降雨超過 0.1 毫米的機率。',title:'降雨機率'},
  hum:{label:'濕度',unit:'%',short:'%',f:r0,hour:'relative_humidity_2m',scale:'hum',max:100,note:'離地 2 公尺的相對濕度。',title:'相對濕度'},
  wind:{label:'風速',unit:' m/s',short:'',f:r1,hour:'wind_speed_10m',scale:'wind',max:15,note:'離地 10 公尺的平均風速，單位是公尺／秒。',title:'風速（公尺／秒）'},
};
const SCALES = {
  heat:{ticks:[5,13,21,29,37],unit:'°C',light:['#1d4f7c','#6f9dbd','#e6e1d3','#e0955f','#a4371f'],dark:['#8cc0e6','#4a7695','#42403c','#a85f35','#f5a079']},
  rain:{ticks:[0,50,100],unit:'%',light:['#e9ebe6','#84aeca','#1f5f95'],dark:['#343a3e','#4c7896','#8cc0e6']},
  hum:{ticks:[30,65,100],unit:'%',light:['#e9ece2','#82b5ab','#17665f'],dark:['#343a39','#45857c','#85d3c6']},
  wind:{ticks:[0,7.5,15],unit:' m/s',light:['#ebe7e6','#a89bc8','#56457f'],dark:['#38363d','#74659f','#bdadea']},
};
const SLOTS = 4, MAX_AGE = 10*60e3, CACHE = 'taiwan-weather:data:1';
const DEFAULT = ['TPE','TXG','KHH',null];

const $ = s => document.querySelector(s);
const el = (tag, props={}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k,v] of Object.entries(props)) {
    if (k.startsWith('--')) n.style.setProperty(k,v);
    else if (k in n && k !== 'style') n[k] = v;
    else n.setAttribute(k,v);
  }
  n.append(...kids.filter(k => k != null));
  return n;
};

/* ---- 狀態與網址 ---- */
const state = {metric:'temp',slots:[...DEFAULT],desc:true,data:null,at:0,busy:false};
function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  state.metric = Object.hasOwn(METRICS,q.get('m')) ? q.get('m') : 'temp';
  if (q.has('c')) {
    const ids = [...new Set(q.get('c').split(','))].filter(i => byId.has(i)).slice(0,SLOTS);
    state.slots = Array.from({length:SLOTS},(_,i) => ids[i] ?? null);
  } else state.slots = [...DEFAULT];
}
function writeHash() {
  const c = state.slots.filter(Boolean).join(',');
  history.replaceState(null,'','#m='+state.metric+'&c='+c);
}

/* ---- 資料 ---- */
const API = 'https://api.open-meteo.com/v1/forecast?' + [
  'latitude='+PLACES.map(p => p.lat).join(','),
  'longitude='+PLACES.map(p => p.lon).join(','),
  'current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,is_day',
  'hourly=temperature_2m,apparent_temperature,precipitation_probability,relative_humidity_2m,wind_speed_10m',
  'daily=temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum',
  'forecast_hours=25','forecast_days=1','wind_speed_unit=ms','timezone=Asia%2FTaipei'
].join('&');

const valid = rows => Array.isArray(rows) && rows.length === PLACES.length && rows.every(r => r?.current?.time && r.hourly?.time?.length);
function shape(rows) {
  return new Map(PLACES.map((p,i) => {
    const {current:c,hourly:h,daily:d} = rows[i];
    return [p.id,{
      time:c.time,code:c.weather_code,day:c.is_day===1,dir:c.wind_direction_10m,hourly:h,
      temp:c.temperature_2m,feel:c.apparent_temperature,hum:c.relative_humidity_2m,wind:c.wind_speed_10m,
      // 逐時機率代表「前一小時」，所以目前這一小時要看下一個整點
      rain:h.precipitation_probability?.[1],
      tempLo:d?.temperature_2m_min?.[0],tempHi:d?.temperature_2m_max?.[0],
      feelLo:d?.apparent_temperature_min?.[0],feelHi:d?.apparent_temperature_max?.[0],
      sum:d?.precipitation_sum?.[0]
    }];
  }));
}
function useRows(rows, at) { state.data = shape(rows); state.at = at; }
function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE));
    if (c && valid(c.rows) && Date.now()-c.at < 6*3600e3) useRows(c.rows,c.at);
  } catch {}
}
async function load(force) {
  if (state.busy || (!force && state.data && Date.now()-state.at < MAX_AGE)) return;
  state.busy = true; busy();
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(),15000);
  try {
    const res = await fetch(API,{signal:stop.signal});
    if (!res.ok) throw Object.assign(Error('http'),{status:res.status});
    const rows = await res.json();
    if (!valid(rows)) throw Error('shape');
    useRows(rows,Date.now());
    try { localStorage.setItem(CACHE,JSON.stringify({at:state.at,rows})); } catch {}
    notice('');
    if (force) say('已更新');
  } catch (e) {
    const why = !navigator.onLine ? '目前沒有網路連線。' : e.status === 429 ? '查詢次數暫時達到上限，過一會兒再試。' :
      e.name === 'AbortError' ? '等了 15 秒還沒有回應。' : '暫時連不上氣象資料。';
    notice(why + (state.data ? '畫面上是 '+clock(anyTime())+' 的舊資料。' : ''));
  } finally {
    clearTimeout(timer); state.busy = false; busy(); render();
  }
}
const anyTime = () => state.data.values().next().value.time;
const clock = t => t.slice(11,16);

/* ---- 文字 ---- */
function weather(code) {
  if (code === 0) return ['晴','sun'];
  if (code === 1) return ['晴時多雲','sun'];
  if (code === 2) return ['多雲','part'];
  if (code === 3) return ['陰','cloud'];
  if (code === 45 || code === 48) return ['有霧','fog'];
  if (code >= 51 && code <= 57) return ['毛毛雨','rain'];
  if (code === 65 || code === 67 || code === 82) return ['大雨','rain'];
  if (code === 61 || code === 80) return ['小雨','rain'];
  if (code >= 61 && code <= 81 && (code < 70 || code > 77)) return ['有雨','rain'];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['降雪','snow'];
  if (code >= 95) return ['雷雨','storm'];
  return ['–',''];
}
const CLOUD = '<path d="M6 17.500C2.500 17.500 2.300 12.800 5.600 12.300C5.600 7.600 12 6.600 13.600 10.400C17.600 8.800 20.600 12 19.300 14.600C21.600 15.400 20.800 17.600 18.600 17.500Z"/>';
const LOW = '<g transform="translate(0 -4)">'+CLOUD+'</g>';
const ICONS = {
  sun:'<circle cx="12" cy="12" r="4.300"/><path d="M12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',
  moon:'<path d="M10 3.500C4 5.500 2.500 12.500 6.500 17C10.500 21.500 18 20.500 20.500 14.500C13.500 17 7.500 11 10 3.500Z"/>',
  part:'<path d="M8.500 7.500C9.500 3.500 15.500 3 17 7C17.500 8 17.500 9 17.200 9.800M12.800 1.500V2.800M19 3.500l-1 .9M21.500 8.500H20"/><g transform="translate(-.5 3)">'+CLOUD+'</g>',
  partnight:'<path d="M14 2.500C11.500 6 14.500 10 18.500 9.500C18 10.500 17.500 11 17 11.300M10.500 8C10.500 5 12 3 14 2.500"/><g transform="translate(-.5 3)">'+CLOUD+'</g>',
  cloud:CLOUD, fog:LOW+'<path d="M4 17.500h13M8 21h12"/>',
  rain:LOW+'<path d="M8 16.500 6.800 20M12.500 16.500 11.300 20M17 16.500 15.800 20"/>',
  snow:LOW+'<path d="M7 18h.1M12 18h.1M17 18h.1M9.500 21h.1M14.500 21h.1" stroke-width="2.600"/>',
  storm:LOW+'<path d="M13 14.500 10 18.500h4L11 22.500"/>',
};
function icon(d) {
  let k = weather(d.code)[1];
  if (!d.day && k === 'sun') k = 'moon';
  if (!d.day && k === 'part') k = 'partnight';
  return k ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">'+ICONS[k]+'</svg>' : '';
}
const show = (v,m,unit=m.unit) => isNum(v) ? m.f(v)+unit : '–';
function headline() {
  const m = METRICS[state.metric], rows = PLACES.map(p => [p.full,state.data.get(p.id)[state.metric]]).filter(r => isNum(r[1]));
  if (!rows.length) return '暫時沒有'+m.label+'資料';
  // 依畫面上的位數判斷並列，避免寫「最高」卻和別人顯示一樣
  const vals = rows.map(r => Number(m.f(r[1]))), hi = Math.max(...vals), lo = Math.min(...vals);
  const who = x => { const n = rows.filter((_,i) => vals[i] === x).map(r => r[0]); return n.length > 2 ? n[0]+'等 '+n.length+' 個縣市' : n.join('和'); };
  if (hi === lo) return '現在 22 縣市的'+m.label+'都是 '+m.f(hi)+m.unit;
  const H = who(hi), L = who(lo);
  switch (state.metric) {
    case 'temp': case 'feel': {
      const gap = r1(hi-lo).replace(/\.0$/,''), pre = state.metric === 'feel' ? '體感' : '現在';
      return pre+H+(hi >= 28 ? '最熱' : '最暖')+'，'+L+(lo >= 22 ? '最涼' : '最冷')+'，相差 '+gap+' 度';
    }
    case 'rain': return hi < 30 ? '這一小時各地都不太會下雨，最高是'+H+'的 '+hi+'%' : '這一小時'+H+'最可能下雨，機率 '+hi+'%';
    case 'hum': return '現在'+H+'最潮濕，'+L+'最乾爽，差 '+(hi-lo)+' 個百分點';
    case 'wind': return '現在'+H+'風最大，約 '+beaufort(hi)+' 級風';
  }
}

/* ---- 顏色 ---- */
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
function fill(v, scale) {
  const s = SCALES[scale], stops = s[theme.value].map(rgb), t = s.ticks;
  const x = Math.min(t.at(-1),Math.max(t[0],v));
  let i = t.findIndex(k => x <= k); i = Math.max(1,i);
  const f = (x-t[i-1])/(t[i]-t[i-1]);
  return stops[i].map((c,k) => Math.round(stops[i-1][k]+(c-stops[i-1][k])*f));
}
function on(c) {
  const L = c.map(v => (v/=255) <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((a,v,i) => a+v*[.2126,.7152,.0722][i],0);
  return 1.05/(L+.05) >= (L+.05)/.05 ? '#ffffff' : '#000000';
}
const slotOf = id => state.slots.indexOf(id);
const slotColor = id => slotOf(id) < 0 ? 'transparent' : 'var(--s'+(slotOf(id)+1)+')';

/* ---- 骨架 ---- */
const tiles = new Map(), rows = new Map();
for (const p of PLACES) {
  const t = el('button',{type:'button',className:'tile'});
  t.style.gridArea = p.r+'/'+p.c;
  t.innerHTML = '<span class="n">'+p.name+'</span><span class="v">–</span>';
  const b = el('button',{type:'button',className:'row'});
  for (const n of [t,b]) {
    n.onclick = () => toggle(p.id);
    n.onpointerenter = e => { if (e.pointerType === 'mouse') hot(p.id); };
    n.onpointerleave = () => hot(null);
    n.onfocus = () => { if (n.matches(':focus-visible')) hot(p.id); };
    n.onblur = () => hot(null);
  }
  tiles.set(p.id,t); rows.set(p.id,{b,li:el('li',{},b)});
}
$('#map').append(...PLACES.toSorted((a,b) => a.r-b.r || a.c-b.c).map(p => tiles.get(p.id)));
for (const [k,m] of Object.entries(METRICS)) {
  const input = el('input',{type:'radio',name:'metric',value:k});
  input.onchange = () => { state.metric = k; writeHash(); render(); };
  $('#metrics').append(el('label',{},input,el('span',{textContent:m.label})));
}
$('#refresh').innerHTML = editorialIcon('refresh',20);
$('#refresh').onclick = () => load(true);
$('#notice button').onclick = () => load(true);
$('#order').onclick = () => { state.desc = !state.desc; renderRank(); };

let lastHot = null, lastNote = null;
function hot(id) {
  for (const k of [lastHot,id]) if (k) { tiles.get(k).classList.toggle('hot',k===id); rows.get(k).b.classList.toggle('hot',k===id); }
  lastHot = id; readout(id);
}
function readout(id) {
  const out = $('#readout');
  if (!state.data) { out.textContent = ''; return; }
  // 滑鼠離開後留著上一則操作結果，連結才點得到
  if (!id && lastNote) { out.replaceChildren(...lastNote); return; }
  if (!id) { out.textContent = '點縣市可加入下方的並排比較，最多 4 個。'; return; }
  const p = byId.get(id), d = state.data.get(id);
  out.replaceChildren(el('b',{textContent:p.full+p.seat}),'　'+weather(d.code)[0]+'，氣溫 '+show(d.temp,METRICS.temp)+'，體感 '+show(d.feel,METRICS.feel)+
    '，降雨機率 '+show(d.rain,METRICS.rain)+'，濕度 '+show(d.hum,METRICS.hum)+'，風速 '+show(d.wind,METRICS.wind));
}
let sayTimer;
function say(text) { $('#say').textContent = ''; clearTimeout(sayTimer); sayTimer = setTimeout(() => $('#say').textContent = text,30); }
function toggle(id) {
  const i = slotOf(id), name = byId.get(id).full, out = $('#readout');
  let msg;
  if (i >= 0) { state.slots[i] = null; msg = '已移除'+name+'。'; }
  else {
    const free = state.slots.indexOf(null);
    if (free < 0) msg = '已經選了 4 個縣市，先移除一個才能加入'+name+'。';
    else { state.slots[free] = id; msg = '已把'+name+'加入比較。'; }
  }
  writeHash(); renderPicks(); renderCompare(); say(msg);
  const a = el('a',{href:'#compare',textContent:'看並排比較'});
  a.onclick = e => { e.preventDefault(); $('#compare').scrollIntoView(); $('#compare').focus({preventScroll:true}); };
  lastNote = [el('b',{textContent:msg}),' ',a];
  out.replaceChildren(...lastNote);
}
function notice(text) { $('#notice').hidden = !text; $('#notice span').textContent = text; }
function busy() {
  $('#refresh').disabled = state.busy;
  $('#notice button').disabled = state.busy;
  $('#overview').classList.toggle('busy',state.busy);
  $('#overview').setAttribute('aria-busy',state.busy);
  if (state.busy) $('#stamp').textContent = '更新中…';
}

/* ---- 繪製 ---- */
function render() {
  const m = METRICS[state.metric];
  const input = document.querySelector('input[value="'+state.metric+'"]');
  if (!input.checked) input.checked = true;
  ink.refresh();
  if (!state.data) {
    if (!state.busy) { $('#headline').textContent = '還沒拿到天氣資料'; $('#stamp').textContent = ''; }
    $('#compare-body').hidden = true;
    renderPicks();
    return;
  }
  if (!state.busy) $('#stamp').textContent = clock(anyTime())+' 的資料';
  // 一個分句一塊，窄版換行時不拆開縣市名
  $('#headline').replaceChildren(...headline().split(/(?<=，)/).map(t => el('span',{textContent:t})));
  const s = SCALES[m.scale];
  for (const p of PLACES) {
    const d = state.data.get(p.id), v = d[state.metric], t = tiles.get(p.id);
    if (isNum(v)) { const c = fill(v,m.scale); t.style.setProperty('--fill','rgb('+c+')'); t.style.setProperty('--on',on(c)); }
    else { t.style.removeProperty('--fill'); t.style.removeProperty('--on'); }
    t.innerHTML = '<span class="n">'+p.name+'</span><span class="v">'+show(v,m,m.short)+'</span>'+icon(d);
    t.setAttribute('aria-label',p.full+'，'+weather(d.code)[0]+'，'+m.label+' '+show(v,m));
  }
  const line = s.ticks.map((t,i) => s[theme.value][i]+' '+(t-s.ticks[0])/(s.ticks.at(-1)-s.ticks[0])*100+'%').join(',');
  $('#legend').innerHTML = '<i style="background:linear-gradient(90deg,'+line+')"></i><div>'+s.ticks.map(t => '<span>'+t+s.unit+'</span>').join('')+'</div>';
  renderRank(); renderPicks(); renderCompare(); readout(lastHot);
}
function niceTicks(lo,hi,n) {
  const raw = (hi-lo)/n || 1, mag = 10**Math.floor(Math.log10(raw)), step = [1,2,5,10].find(k => k*mag >= raw)*mag;
  const a = Math.floor(lo/step)*step, out = [];
  for (let x = a; x < hi+step*.999; x += step) out.push(Number(x.toFixed(6)));
  return out;
}
function renderRank() {
  if (!state.data) return;
  const key = state.metric, m = METRICS[key];
  $('#order').textContent = state.desc ? '改成由低到高' : '改成由高到低';
  $('#rank-title').textContent = m.label+'排行';
  $('#rank-note').textContent = m.note;
  const list = PLACES.map(p => ({p,d:state.data.get(p.id)}));
  const nums = list.flatMap(({d}) => m.range ? [d[key],d[key+'Lo'],d[key+'Hi']] : [d[key]]).filter(isNum);
  const ticks = m.range ? niceTicks(Math.min(...nums),Math.max(...nums),5) : m.max === 100 ? [0,50,100] : niceTicks(0,Math.max(5,...nums),4);
  const a = ticks[0], z = ticks.at(-1), pos = v => (v-a)/(z-a)*100;
  $('#axis').innerHTML = '<div>'+ticks.map(t => '<span style="left:'+pos(t)+'%">'+t+m.short+'</span>').join('')+'</div>';
  const has = list.filter(x => isNum(x.d[key])).sort((x,y) => (state.desc ? 1 : -1)*(y.d[key]-x.d[key]));
  const sorted = [...has,...list.filter(x => !isNum(x.d[key]))];
  // 顯示值相同就同名次
  let place = 0, prev;
  const focused = document.activeElement;
  $('#rank').replaceChildren(...sorted.map(({p,d},i) => {
    const v = d[key], {b,li} = rows.get(p.id), text = show(v,m);
    if (text !== prev) place = i+1; prev = text;
    let plot = '';
    if (isNum(v)) {
      if (m.range) {
        const lo = Math.min(v,d[key+'Lo'] ?? v), hi = Math.max(v,d[key+'Hi'] ?? v);
        plot = '<span class="band" style="left:'+pos(lo)+'%;width:'+(pos(hi)-pos(lo))+'%"></span><span class="dot" style="left:'+pos(v)+'%;--fill:rgb('+fill(v,m.scale)+')"></span>';
      } else plot = '<span class="bar" style="width:'+pos(v)+'%"></span>';
    }
    b.innerHTML = '<span class="i">'+(isNum(v) ? place : '–')+'</span><span class="n">'+p.name+'</span><span class="w">'+weather(d.code)[0]+'</span><span class="plot" aria-hidden="true">'+plot+'</span><span class="v">'+text+'</span>';
    return li;
  }));
  if (focused?.classList.contains('row')) focused.focus({preventScroll:true});
}
function renderPicks() {
  for (const p of PLACES) for (const n of [tiles.get(p.id),rows.get(p.id).b]) {
    n.setAttribute('aria-pressed',slotOf(p.id) >= 0);
    n.style.setProperty('--slot',slotColor(p.id));
  }
  const used = state.slots.filter(Boolean);
  const chips = used.map(id => {
    const b = el('button',{type:'button',className:'chip','--slot':slotColor(id)},el('i'),byId.get(id).full);
    b.insertAdjacentHTML('beforeend',editorialIcon('close',14));
    b.setAttribute('aria-label','移除'+byId.get(id).full);
    b.onclick = () => { toggle(id); ($('#picked select') ?? $('#picked button'))?.focus(); };
    return b;
  });
  if (used.length < SLOTS) {
    const s = el('select',{},el('option',{value:'',textContent:'加入縣市'}),...PLACES.filter(p => slotOf(p.id) < 0).map(p => el('option',{value:p.id,textContent:p.full})));
    s.setAttribute('aria-label','加入要比較的縣市');
    s.onchange = () => { if (s.value) { toggle(s.value); ($('#picked select') ?? $('#picked button')).focus(); } };
    chips.push(s);
  }
  $('#picked').replaceChildren(...chips);
}
const hourText = t => Number(t.slice(11,13))+' 時';
function renderCompare() {
  const ids = state.slots.filter(Boolean), body = $('#compare-body');
  if (!state.data) return;
  body.hidden = !ids.length;
  if (!ids.length) return;
  const m = METRICS[state.metric], D = ids.map(id => state.data.get(id));
  const head = first => '<thead><tr><th scope="col">'+first+'</th>'+ids.map(id => '<th scope="col" style="--slot:'+slotColor(id)+'"><i></i>'+byId.get(id).full+'</th>').join('')+'</tr></thead>';
  const lines = [
    ['天氣',d => weather(d.code)[0]],
    ['氣溫',d => show(d.temp,METRICS.temp)],
    ['體感溫度',d => show(d.feel,METRICS.feel)],
    ['今天低溫到高溫',d => isNum(d.tempLo) && isNum(d.tempHi) ? r1(d.tempLo)+' 到 '+r1(d.tempHi)+'°C' : '–'],
    ['這一小時降雨機率',d => show(d.rain,METRICS.rain)],
    ['今天全天雨量預估',d => isNum(d.sum) ? r1(d.sum)+' 毫米' : '–'],
    ['相對濕度',d => show(d.hum,METRICS.hum)],
    ['風',d => isNum(d.wind) ? (isNum(d.dir) ? DIR[Math.round(d.dir/45)%8]+'風 ' : '')+r1(d.wind)+' m/s（'+beaufort(d.wind)+' 級）' : '–'],
  ];
  $('#facts').style.setProperty('--cols',ids.length);
  $('#facts').innerHTML = '<caption class="sr">所選縣市現在的天氣</caption>'+head('現在')+'<tbody>'+lines.map(([n,f]) => '<tr><th scope="row">'+n+'</th>'+D.map(d => '<td>'+f(d)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  // 窄版改用格線排版，明確標出角色以保留表格語意
  for (const [q,r] of [['thead,tbody','rowgroup'],['tr','row'],['thead th','columnheader'],['tbody th','rowheader'],['td','cell']]) for (const n of $('#facts').querySelectorAll(q)) n.setAttribute('role',r);
  const T = D[0].hourly.time;
  $('#hour-table').innerHTML = '<caption class="sr">未來 24 小時'+m.label+'</caption>'+head('時間')+'<tbody>'+T.map((t,i) => '<tr><th scope="row">'+(t.slice(0,10) === T[0].slice(0,10) ? '今天 ' : '明天 ')+hourText(t)+'</th>'+D.map(d => '<td>'+show(d.hourly[m.hour]?.[i],m)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  $('#chart-title').textContent = '未來 24 小時的'+m.title;
  drawChart(ids,D,m);
}
function drawChart(ids,D,m) {
  const box = $('#chart'), W = box.clientWidth;
  if (!W) return;
  const T = D[0].hourly.time, n = T.length, S = D.map(d => d.hourly[m.hour] ?? []);
  const nums = S.flat().filter(isNum);
  if (!nums.length) { box.innerHTML = '<p class="empty">暫時沒有逐時'+m.label+'資料。</p>'; return; }
  const narrow = W < 560, H = narrow ? 260 : 300, top = 14, bottom = 44, left = 40;
  const ticks = m.max === 100 ? [0,25,50,75,100] : niceTicks(m.range ? Math.min(...nums)-.5 : 0,Math.max(...nums,m.range ? -99 : 5),4);
  const lo = ticks[0], hi = ticks.at(-1), y = v => top+(hi-v)/(hi-lo)*(H-top-bottom);
  // 線尾彼此夠開才直接標名，否則由上方色籤辨識
  const ends = S.map(s => s[n-1]).map(v => isNum(v) ? y(v) : null);
  const sorted = ends.filter(v => v !== null).sort((a,b) => a-b);
  const named = sorted.length === ids.length && sorted.every((v,i) => !i || v-sorted[i-1] >= 17);
  const right = named ? 60 : 14, x = i => left+i/(n-1)*(W-left-right), every = narrow ? 6 : 3;
  let g = ticks.map(t => '<line class="grid" x1="'+left+'" x2="'+(W-right)+'" y1="'+y(t)+'" y2="'+y(t)+'"/><text x="'+(left-8)+'" y="'+(y(t)+4)+'" text-anchor="end">'+t+m.short+'</text>').join('');
  T.forEach((t,i) => {
    const h = Number(t.slice(11,13));
    if (h%every === 0) g += '<text x="'+x(i)+'" y="'+(H-bottom+20)+'" text-anchor="middle">'+h+' 時</text>';
    if (h === 0 && i) g += '<line class="grid" x1="'+x(i)+'" x2="'+x(i)+'" y1="'+top+'" y2="'+(H-bottom)+'"/><text x="'+x(i)+'" y="'+(H-bottom+37)+'" text-anchor="middle">明天</text>';
  });
  S.forEach((s,k) => {
    let d = '', pen = false;
    s.forEach((v,i) => { if (isNum(v)) { d += (pen ? 'L' : 'M')+x(i).toFixed(1)+' '+y(v).toFixed(1); pen = true; } else pen = false; });
    const c = slotColor(ids[k]);
    g += '<path class="line" style="stroke:'+c+'" d="'+d+'"/>';
    if (ends[k] !== null) g += '<circle class="pt" r="5" cx="'+x(n-1)+'" cy="'+ends[k]+'" style="fill:'+c+'"/>';
    if (named) g += '<text class="end" x="'+(x(n-1)+10)+'" y="'+(ends[k]+4.5)+'">'+byId.get(ids[k]).name+'</text>';
  });
  box.innerHTML = '<svg height="'+H+'" viewBox="0 0 '+W+' '+H+'" tabindex="0" role="img"><g>'+g+'</g><g class="over"></g></svg><div class="tip" hidden></div>';
  const svg = box.firstChild, over = svg.querySelector('.over'), tip = box.lastChild;
  svg.setAttribute('aria-label',ids.map(i => byId.get(i).full).join('、')+'未來 24 小時'+m.label+'折線圖。可用左右鍵逐時查看，或展開下方的逐時數字。');
  let at = 0;
  const hide = () => { over.innerHTML = ''; tip.hidden = true; };
  const point = i => {
    at = Math.min(n-1,Math.max(0,i));
    over.innerHTML = '<line class="cross" x1="'+x(at)+'" x2="'+x(at)+'" y1="'+top+'" y2="'+(H-bottom)+'"/>'+S.map((s,k) => isNum(s[at]) ? '<circle class="pt" r="5" cx="'+x(at)+'" cy="'+y(s[at])+'" style="fill:'+slotColor(ids[k])+'"/>' : '').join('');
    tip.innerHTML = '<span>'+(T[at].slice(0,10) === T[0].slice(0,10) ? '今天 ' : '明天 ')+hourText(T[at])+'</span>'+
      ids.map((id,k) => ({id,v:S[k][at]})).sort((a,b) => (b.v ?? -1e9)-(a.v ?? -1e9)).map(({id,v}) => '<div><i style="--slot:'+slotColor(id)+'"></i>'+byId.get(id).name+'<b>'+show(v,m)+'</b></div>').join('');
    tip.hidden = false;
    const w = tip.offsetWidth, px = x(at);
    tip.style.left = (px+14+w > W ? Math.max(0,px-14-w) : px+14)+'px';
  };
  const move = e => point(Math.round((e.clientX-svg.getBoundingClientRect().left-left)/(W-left-right)*(n-1)));
  svg.onpointermove = move; svg.onpointerdown = move;
  svg.onpointerleave = e => { if (e.pointerType === 'mouse') hide(); };
  svg.onfocus = () => { if (svg.matches(':focus-visible')) point(at); };
  svg.onblur = hide;
  svg.onkeydown = e => {
    const to = {ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:n-1}[e.key];
    if (to !== undefined) { e.preventDefault(); point(to); } else if (e.key === 'Escape') hide();
  };
}

/* ---- 啟動 ---- */
const ink = mountInkMarks($('#metrics'),'label:has(input:checked) > span');
readHash(); readCache();
theme.bind($('#appearance'),() => { if (state.data) render(); });
render();
load(false);
let lastW = 0;
new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w && w !== lastW) { lastW = w; renderCompare(); } }).observe($('#chart'));
addEventListener('hashchange',() => { readHash(); render(); });
addEventListener('online',() => load(false));
document.addEventListener('visibilitychange',() => { if (!document.hidden) load(false); });
setInterval(() => { if (!document.hidden) load(false); },60e3);
