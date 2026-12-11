"use strict";
try{
  if(!localStorage.getItem("momentum_session")&&!sessionStorage.getItem("momentum_session")) document.body.classList.add("auth-locked");
}catch(e){ document.body.classList.add("auth-locked"); }
/* ============================================================
   Momentum — local-first habit & task tracker
   All data in localStorage under one versioned key.
   ============================================================ */
const LS_KEY = "momentum-tracker-v1";
const ICONS = ["🏃","🚶","💪","🏋️","🧘","💧","🥗","🍎","💊","😴","📚","📖","✍️","💻","🎨","🎵","🎸","🧹","🧺","💰","📵","🧠","❤️","⭐","🔥","🌱","☀️","🚭","🍬","🧊"];
const COLORS = ["#10b981","#14b8a6","#0ea5e9","#8b5cf6","#f43f5e","#f59e0b","#f97316","#84cc16","#ec4899","#06b6d4"];
const MILESTONES = [7,14,21,30,60,90,100,180,365];
const SVG_PENCIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>';
const SVG_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>';
const SVG_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const SVG_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const SVG_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

/* ---------------- date utils (local, no UTC shift) ---------------- */
const pad2 = n => String(n).padStart(2,"0");
function dateToDs(d){ return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate()); }
function dsToDate(ds){ const p=ds.split("-").map(Number); return new Date(p[0],p[1]-1,p[2]); }
let dayResetEnabled=false, dayResetTimeStr="00:00";
try{
  dayResetEnabled=localStorage.getItem("momentum_day_reset_custom_enabled")==="true";
  const rt=localStorage.getItem("momentum_day_reset_time");
  if(rt&&/^\d{2}:\d{2}$/.test(rt)) dayResetTimeStr=rt;
}catch(e){}
function todayStr(){
  const now=new Date();
  if(dayResetEnabled){
    const parts=dayResetTimeStr.split(":");
    const reset=new Date(now); reset.setHours(+parts[0]||0,+parts[1]||0,0,0);
    if(now<reset) now.setDate(now.getDate()-1);
  }
  return dateToDs(now);
}
function addDays(ds,n){ const d=dsToDate(ds); d.setDate(d.getDate()+n); return dateToDs(d); }
function diffDays(a,b){ return Math.round((dsToDate(b)-dsToDate(a))/86400000); }
function weekStart(ds){ const d=dsToDate(ds); const dow=(typeof DB!=="undefined"&&DB.weekStart==="Sunday")? d.getDay() : (d.getDay()+6)%7; d.setDate(d.getDate()-dow); return dateToDs(d); }
function fmtDay(ds){
  const d=dsToDate(ds), now=new Date();
  const opts={weekday:"short",month:"short",day:"numeric"};
  if(d.getFullYear()!==now.getFullYear()) opts.year="numeric";
  return d.toLocaleDateString(undefined,opts);
}
function fmtLong(ds){ const d=dsToDate(ds); return d.toLocaleDateString(undefined,{weekday:"long"})+", "+d.getDate()+" "+d.toLocaleDateString(undefined,{month:"long"})+(d.getFullYear()!==new Date().getFullYear()?", "+d.getFullYear():""); }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,8); }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function clamp(n,a,b){ return Math.max(a,Math.min(b,n)); }

/* ---------------- state ---------------- */
function emptyDB(){
  return { version:1, theme:"system", habits:[], tasks:[], focus:[],
           reminder:{enabled:false,time:"18:00",lastSent:""}, timer:null, focusDur:25, notifyFinish:true, sampleData:false, weekStart:"Monday",
           customTags:[], hiddenTags:[], tagColors:{} };
}
function loadDB(){
  try{
    const raw=localStorage.getItem(LS_KEY);
    if(!raw) return emptyDB();
    const db=JSON.parse(raw);
    if(!db || !Array.isArray(db.habits) || !Array.isArray(db.tasks)) return emptyDB();
    db.focus = Array.isArray(db.focus)?db.focus:[];
    db.reminder = db.reminder||{enabled:false,time:"18:00",lastSent:""};
    const THEME_MIGRATE={sunset:"blush",violet:"violet-dusk",graphite:"cobalt",Paper:"light",Midnight:"dark"};
    if(THEME_MIGRATE[db.theme]) db.theme=THEME_MIGRATE[db.theme];
    db.theme = ["light","ocean","blush","sage","dark","violet-dusk","midnight-pine","cobalt","system"].includes(db.theme)? db.theme : "system";
    db.weekStart = db.weekStart==="Sunday" ? "Sunday" : "Monday";
    db.focusDur = db.focusDur||25;
    if(db.notifyFinish===undefined) db.notifyFinish=true;
    if(!Array.isArray(db.customTags)) db.customTags=[];
    db.sampleData=!!db.sampleData;
    if(!Array.isArray(db.hiddenTags)) db.hiddenTags=[];
    if(!db.tagColors || typeof db.tagColors!=="object") db.tagColors={};
    return db;
  }catch(e){ return emptyDB(); }
}
let DB = loadDB();
function save(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(DB)); }catch(e){} }

let CURSOR = todayStr();                       // day shown in Today view
let CAL_MONTH = todayStr().slice(0,7)+"-01";   // first day of visible calendar month
let CAL_SELECTED = todayStr();
let VIEW = "today";
let taskFilter = "all";       // all | active | today | overdue | someday | done
let taskTag = "all";
let taskSearch = "";
let quickSelPriority="normal", quickSelTag=null;
let expandedTasks = new Set();
let editingHabitId = null, editingTaskId = null;
let pickIcon = "★", pickColor = COLORS[0];
let tempPriority = "med", tempSubs = [];

/* ---------------- theme ---------------- */
const THEME_ORDER=["light","ocean","blush","sage","dark","violet-dusk","midnight-pine","cobalt","system"];
const THEME_NAMES={light:"Light",ocean:"Ocean",blush:"Blush Rose",sage:"Sage Meadow",dark:"Dark","violet-dusk":"Violet Dusk","midnight-pine":"Midnight Pine",cobalt:"Cobalt Abyss",system:"System"};
const THEME_META={light:"#FAF9F4",ocean:"#E6F1FA",blush:"#FCEEF2",sage:"#E7F4ED",dark:"#121411","violet-dusk":"#1A1132","midnight-pine":"#0B1B17",cobalt:"#0B162C",system:"#FAF9F4"};
const THEME_PREVIEWS={
  light:{bg:"#FAF9F4",panel:"#FFFFFF",accent:"#00694D",pill:"#C2ECD7",border:"#D5DDD5"},
  ocean:{bg:"#E6F1FA",panel:"#FFFFFF",accent:"#0284C7",pill:"#BAE6FD",border:"#B8D4EB"},
  blush:{bg:"#FCEEF2",panel:"#FFFFFF",accent:"#BE185D",pill:"#FBCFE8",border:"#E5BFC9"},
  sage:{bg:"#E7F4ED",panel:"#FFFFFF",accent:"#047857",pill:"#A7F3D0",border:"#B2D6C2"},
  dark:{bg:"#121411",panel:"#0D0F0C",accent:"#6FDAB1",pill:"#284E3F",border:"#3E4943"},
  "violet-dusk":{bg:"#1A1132",panel:"#241843",accent:"#E879F9",pill:"#3B286B",border:"#443273"},
  "midnight-pine":{bg:"#0B1B17",panel:"#122721",accent:"#34D399",pill:"#193A31",border:"#274E43"},
  cobalt:{bg:"#0B162C",panel:"#132242",accent:"#38BDF8",pill:"#1E3563",border:"#2A4478"},
  system:{bg:"linear-gradient(135deg,#FAF9F4 50%,#121411 50%)",panel:"#FFFFFF",accent:"#00694D",pill:"#C2ECD7",border:"#D5DDD5"}
};
function applyTheme(){
  const resolved = DB.theme==="system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light") : DB.theme;
  document.documentElement.setAttribute("data-theme", resolved);
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta) meta.content=THEME_META[resolved]||THEME_META.light;
  syncThemePicker();
}
function renderSettingsThemes(){
  const wrap=document.getElementById("themeSwatches"); if(!wrap) return;
  wrap.innerHTML=THEME_ORDER.map(id=>{
    const pv=THEME_PREVIEWS[id]; if(!pv) return "";
    const sel=DB.theme===id;
    return '<button type="button" data-theme-id="'+id+'" aria-pressed="'+sel+'" class="theme-swatch'+(sel?" sel":"")+'"><span class="theme-swatch-bar" style="border-color:'+pv.border+'"><i style="flex:1;background:'+pv.bg+'"></i><i style="width:25%;background:'+pv.pill+'"></i><i style="width:25%;background:'+pv.accent+'"></i></span><span class="theme-swatch-name">'+(THEME_NAMES[id]||id)+'</span></button>';
  }).join("");
}
let settingsToastTimer=null;
function showSavedSettings(){
  const t=document.getElementById("settingsSaveToast"); if(!t) return;
  t.classList.add("show");
  clearTimeout(settingsToastTimer);
  settingsToastTimer=setTimeout(()=>t.classList.remove("show"),1800);
}
function syncThemePicker(){
  document.querySelectorAll("[data-theme-value]").forEach(el=>el.classList.toggle("sel", el.dataset.themeValue===DB.theme));
  if(typeof renderSettingsThemes==="function") renderSettingsThemes();
}
function buildThemePicker(){
  const picker=document.getElementById("themePicker");
  if(picker){
    picker.innerHTML=THEME_ORDER.map(t=>{
      const pv=THEME_PREVIEWS[t];
      return '<button type="button" class="theme-tile'+(DB.theme===t?" sel":"")+'" data-action="theme-pick" data-theme-value="'+t+'" aria-label="Theme: '+(THEME_NAMES[t]||t)+'">'
        +'<span class="prev" style="background:'+pv.bg+'"><i style="background:'+pv.panel+';width:72%"></i><i style="background:'+pv.accent+';width:46%"></i><i style="background:'+pv.panel+';width:88%;opacity:.75"></i></span>'
        +'<span class="tname">'+(THEME_NAMES[t]||t)+'<span class="check">✓</span></span></button>';
    }).join("");
  }
  const dotBgFor=t=>{ const pv=THEME_PREVIEWS[t]; return t==="system"? pv.bg : "linear-gradient(135deg,"+pv.accent+" 50%,"+pv.bg+" 50%)"; };
  const pop=document.getElementById("themePopList");
  if(pop){
    pop.innerHTML=THEME_ORDER.map(t=>{
      return '<button type="button" class="theme-pop-row'+(DB.theme===t?" sel":"")+'" data-action="theme-pick" data-theme-value="'+t+'"><span class="dot" style="background:'+dotBgFor(t)+'"></span>'+(THEME_NAMES[t]||t)+'<span class="check">✓</span></button>';
    }).join("");
  }
}
function themePopEl(){ return document.getElementById("themePopRoot"); }
function themePopIsOpen(){ const r=themePopEl(); return !!(r&&r.classList.contains("open")); }
function syncThemeToggleAria(){ document.querySelectorAll('[data-action="theme-toggle"]').forEach(b=>b.setAttribute("aria-expanded", themePopIsOpen()?"true":"false")); }
function openThemePopup(){ const r=themePopEl(); if(!r) return; closeFocusPopup(); r.classList.add("open"); syncThemeToggleAria(); }
function closeThemePopup(){ const r=themePopEl(); if(!r) return; r.classList.remove("open"); syncThemeToggleAria(); }
function toggleThemePopup(){ themePopIsOpen()? closeThemePopup() : openThemePopup(); }
window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",()=>{ if(DB.theme==="system") applyTheme(); });
window.addEventListener("resize",()=>positionSegThumb());

/* ---------------- habit logic ---------------- */
function habitStart(h){ return h.createdDate || todayStr(); }
function isDue(h,ds){
  if(ds < habitStart(h)) return false;
  const dow=dsToDate(ds).getDay();
  if(h.freqType==="daily") return true;
  if(h.freqType==="weekdays") return (h.days||[]).includes(dow);
  if(h.freqType==="weekly") return true;
  if(h.freqType==="interval"){ const n=Math.max(1,h.interval||2); return diffDays(habitStart(h),ds)%n===0; }
  return true;
}
function countOn(h,ds){ return (h.log && h.log[ds]) || 0; }
function isCompleteDay(h,ds){ return isDue(h,ds) && countOn(h,ds) >= (h.target||1); }
function freqLabel(h){
  if(h.freqType==="weekdays"){
    const names=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const order=[1,2,3,4,5,6,0];
    const s=order.filter(d=>(h.days||[]).includes(d)).map(d=>names[d]).join(" · ");
    return s||"Weekdays";
  }
  if(h.freqType==="weekly") return (h.timesPerWeek||3)+"× per week";
  if(h.freqType==="interval") return "Every "+(h.interval||2)+" days";
  return "Every day";
}
function weeklyCompleteDays(h,ws){
  let c=0;
  for(let i=0;i<7;i++){ const ds=addDays(ws,i); if(ds>=habitStart(h) && countOn(h,ds)>=(h.target||1)) c++; }
  return c;
}
function weeklyMet(h,ws){ return weeklyCompleteDays(h,ws) >= (h.timesPerWeek||3); }
function currentStreak(h){
  const start=habitStart(h);
  if(h.freqType==="weekly"){
    let ws=weekStart(todayStr()), s=0;
    if(!weeklyMet(h,ws)) ws=addDays(ws,-7);
    while(ws>=weekStart(start)){ if(weeklyMet(h,ws)) s++; else break; ws=addDays(ws,-7); }
    return s;
  }
  let s=0, cur=todayStr();
  if(isDue(h,cur) && !isCompleteDay(h,cur)) cur=addDays(cur,-1);
  while(cur>=start){
    if(isDue(h,cur)){ if(isCompleteDay(h,cur)) s++; else break; }
    cur=addDays(cur,-1);
  }
  return s;
}
function longestStreak(h){
  const start=habitStart(h), today=todayStr();
  if(h.freqType==="weekly"){
    let best=0,run=0,ws=weekStart(start);
    const endWs=weekStart(today);
    while(ws<=endWs){ if(weeklyMet(h,ws)){ run++; best=Math.max(best,run); } else run=0; ws=addDays(ws,7); }
    return best;
  }
  let best=0,run=0;
  for(let ds=start; ds<=today; ds=addDays(ds,1)){
    if(!isDue(h,ds)) continue;
    if(isCompleteDay(h,ds)){ run++; best=Math.max(best,run); } else run=0;
  }
  return best;
}
function habitRate(h,days){
  days=days||30;
  const end=todayStr(); let start=addDays(end,-(days-1));
  if(start<habitStart(h)) start=habitStart(h);
  if(h.freqType==="weekly"){
    const goal=h.timesPerWeek||3;
    const perWeek={}; let cur=start;
    while(cur<=end){ const ws=weekStart(cur);
      if(!perWeek[ws]) perWeek[ws]={days:0,done:0};
      perWeek[ws].days++;
      if(countOn(h,cur)>=(h.target||1)) perWeek[ws].done++;
      cur=addDays(cur,1);
    }
    let expected=0,actual=0;
    Object.keys(perWeek).forEach(ws=>{
      const w=perWeek[ws];
      expected += goal*(w.days/7);
      actual += Math.min(w.done,goal);
    });
    return expected? clamp(Math.round(actual/expected*100),0,100):0;
  }
  let due=0,done=0;
  for(let ds=start; ds<=end; ds=addDays(ds,1)){
    if(!isDue(h,ds)) continue;
    due++; if(isCompleteDay(h,ds)) done++;
  }
  return due? Math.round(done/due*100):0;
}
function totalCheckins(h){ return Object.values(h.log||{}).reduce((a,b)=>a+(b||0),0); }
function activeHabits(){ return DB.habits.filter(h=>!h.archived); }

function bumpHabit(h,ds,delta){
  const isFuture = ds>todayStr();
  if(isFuture && delta>0) return;
  const beforeComplete = countOn(h,ds)>=(h.target||1);
  const beforeStreak = ds===todayStr()? currentStreak(h):0;
  h.log=h.log||{};
  const next=clamp(countOn(h,ds)+delta,0,Math.max(1,h.target||1));
  if(next<=0) delete h.log[ds]; else h.log[ds]=next;
  save();
  if(ds===todayStr() && !beforeComplete && next>=(h.target||1)){
    const s=currentStreak(h);
    if(MILESTONES.includes(s)){ toast("★ "+s+"-day streak on "+h.name+" — amazing!"); confettiBurst(); }
    else if(s>=3 && s!==beforeStreak){ /* quiet */ }
    checkAllDoneToday();
  }
}
function checkAllDoneToday(){
  const due=activeHabits().filter(h=>isDue(h,todayStr()));
  if(due.length && due.every(h=>isCompleteDay(h,todayStr()))){
    setTimeout(()=>{ toast("★ All of today's habits done. Beautifully done."); confettiBurst(); },350);
  }
}

/* ---------------- task logic ---------------- */
const PRI_W={high:0,med:1,normal:2,low:3};
function taskBucket(t){
  if(t.done) return "done";
  if(!t.due) return "someday";
  const today=todayStr();
  if(t.due<today) return "overdue";
  if(t.due===today) return "today";
  return "upcoming";
}
function toLocalInputValue(d){
  return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate())+"T"+pad2(d.getHours())+":"+pad2(d.getMinutes());
}
function fmtRemind(ra){
  const d=new Date(ra); if(isNaN(d)) return "";
  const time=d.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
  const today=todayStr(), ds=dateToDs(d);
  if(ds===today) return "Today, "+time;
  if(ds===addDays(today,1)) return "Tomorrow, "+time;
  return fmtDay(ds)+" · "+time;
}
function dueLabel(t){
  if(!t.due) return "";
  const d=diffDays(todayStr(),t.due);
  if(d<0) return "Overdue by "+(-d)+"d";
  if(d===0) return "Due today";
  if(d===1) return "Due tomorrow";
  return fmtDay(t.due);
}
function nextRecurrenceDue(from,rule){
  let ds=from||todayStr();
  if(rule==="daily") return addDays(ds,1);
  if(rule==="weekly") return addDays(ds,7);
  if(rule==="weekdays"){ let n=addDays(ds,1); while([0,6].includes(dsToDate(n).getDay())) n=addDays(n,1); return n; }
  return null;
}
function toggleTask(t){
  t.done=!t.done;
  t.completedOn = t.done? todayStr(): null;
  if(t.done && t.recurrence && !t.spawnedId){
    const nd=nextRecurrenceDue(t.due||todayStr(), t.recurrence);
    if(nd){
      const copy=JSON.parse(JSON.stringify(t));
      copy.id=uid(); copy.done=false; copy.completedOn=null; copy.due=nd; copy.spawnedId=null; copy.created=Date.now();
      copy.subtasks=(copy.subtasks||[]).map(s=>({id:uid(),text:s.text,done:false}));
      copy.actualMin=0;
      DB.tasks.push(copy); t.spawnedId=copy.id;
    }
  }
  if(!t.done && t.spawnedId){
    const i=DB.tasks.findIndex(x=>x.id===t.spawnedId);
    if(i>=0 && !DB.tasks[i].done) DB.tasks.splice(i,1);
    t.spawnedId=null;
  }
  save();
}
function subProgress(t){ const a=t.subtasks||[]; return {done:a.filter(s=>s.done).length,total:a.length}; }

/* ---------------- toast / confetti / sound ---------------- */
let toastTimer=null;
function toast(msg){
  const el=document.getElementById("toast");
  el.textContent=msg; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),3200);
}
function confettiBurst(){
  const cv=document.getElementById("confetti"), ctx=cv.getContext("2d");
  cv.width=innerWidth; cv.height=innerHeight;
  const colors=[...COLORS,"#f59e0b"];
  const parts=Array.from({length:110},()=>({
    x:innerWidth/2+(Math.random()-0.5)*innerWidth*0.5, y:innerHeight*0.35,
    vx:(Math.random()-0.5)*11, vy:-Math.random()*10-3,
    s:Math.random()*8+4, r:Math.random()*Math.PI, vr:(Math.random()-0.5)*0.3,
    c:colors[Math.floor(Math.random()*colors.length)] }));
  const t0=performance.now();
  (function frame(now){
    const t=(now-t0)/1000;
    ctx.clearRect(0,0,cv.width,cv.height);
    parts.forEach(p=>{
      p.vy+=0.28; p.x+=p.vx; p.y+=p.vy; p.r+=p.vr;
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.r);
      ctx.globalAlpha=clamp(1-(t-0.9),0,1);
      ctx.fillStyle=p.c; ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s*0.62); ctx.restore();
    });
    if(t<1.7) requestAnimationFrame(frame); else ctx.clearRect(0,0,cv.width,cv.height);
  })(t0);
}
function beep(){
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext; if(!Ctx) return;
    const ctx=new Ctx();
    [660,660,880].forEach((f,i)=>{
      const o=ctx.createOscillator(), g=ctx.createGain();
      o.type="sine"; o.frequency.value=f;
      const t=ctx.currentTime+i*0.18;
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.22,t+0.03);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+0.2);
    });
  }catch(e){}
}

/* ---------------- shared render bits ---------------- */
function iconTile(h,size){
  return '<div class="icon-tile" style="background:'+esc(h.color||COLORS[0])+'26'+(size?";width:"+size+"px;height:"+size+"px":"")+'">'+esc(h.icon||"⭐")+'</div>';
}
function habitRowHtml(h,ds){
  const t=h.target||1, c=countOn(h,ds), done=c>=t, future=ds>todayStr();
  const streak=currentStreak(h);
  const pct=t? clamp(Math.round(c/t*100),0,100):0;
  const unit=h.unit?" "+esc(h.unit):"";
  return '<div class="habit-row'+(done?" done":"")+'">'
    + '<div class="habit-main"><div class="habit-name-row"><span class="habit-name">'+esc(h.name)+'</span>'
    + '<span class="streak-pill">'+streak+"d streak</span>"
    + (h.freqType==="weekly" ? '<span class="pill tag">'+weeklyCompleteDays(h,weekStart(ds))+"/"+(h.timesPerWeek||3)+" this week</span>" : "")
    + (done?'<span class="pill done">Done</span>':"")
    + (future?'<span class="pill">Upcoming</span>':"")
    + '</div><div class="habit-progress-row"><div class="track"><div class="fill" style="width:'+pct+"%;background:var(--accent)"+'"></div></div>'
    + '<span class="habit-count">'+c+" / "+t+unit+"</span></div></div>"
    + '<div class="habit-actions">'
    + (t>1? '<button class="stepbtn" data-action="habit-dec" data-id="'+h.id+'" data-date="'+ds+'" '+(c<=0||future?"disabled":"")+' aria-label="Decrease">−</button>' : "")
    + '<button class="stepbtn" data-action="habit-inc" data-id="'+h.id+'" data-date="'+ds+'" '+(c>=t||future?"disabled":"")+' aria-label="Increase">+</button>'
    + '<button class="checkbtn'+(done?" done":"")+'" data-action="habit-toggle" data-id="'+h.id+'" data-date="'+ds+'" aria-label="Toggle complete" title="'+(done?"Mark not done":"Mark done")+'">✓</button>'
    + "</div></div>";
}
const TASK_ICONS=[
  {id:"work",label:"Work"},{id:"slideshow",label:"Slides"},{id:"description",label:"Docs"},
  {id:"mail",label:"Email"},{id:"call",label:"Call"},{id:"groups",label:"Meeting"},
  {id:"shopping_bag",label:"Shop"},{id:"shopping_basket",label:"Groceries"},{id:"home",label:"Home"},
  {id:"cleaning_services",label:"Clean"},{id:"local_laundry_service",label:"Laundry"},{id:"build",label:"Repair"},
  {id:"pets",label:"Pets"},{id:"yard",label:"Garden"},
  {id:"medication",label:"Meds"},{id:"fitness_center",label:"Workout"},{id:"directions_run",label:"Run"},
  {id:"self_improvement",label:"Mindful"},{id:"water_drop",label:"Hydrate"},{id:"restaurant",label:"Meal"},
  {id:"bedtime",label:"Sleep"},{id:"favorite",label:"Wellness"},{id:"directions_bike",label:"Cycle"},
  {id:"spa",label:"Relax"},
  {id:"menu_book",label:"Read"},{id:"school",label:"Study"},{id:"code",label:"Code"},
  {id:"edit_note",label:"Notes"},{id:"palette",label:"Design"},{id:"music_note",label:"Music"},
  {id:"photo_camera",label:"Photo"},{id:"translate",label:"Language"},{id:"draw",label:"Sketch"},
  {id:"payments",label:"Pay"},{id:"receipt_long",label:"Bills"},{id:"account_balance",label:"Bank"},
  {id:"savings",label:"Save"},{id:"flight",label:"Flight"},{id:"directions_car",label:"Drive"},
  {id:"luggage",label:"Pack"},{id:"map",label:"Route"},{id:"train",label:"Train"},{id:"explore",label:"Trip"}
];
const DEFAULT_TAG_OBJECTS=[
  {name:"Today",icon:"wb_sunny"},
  {name:"Work",icon:"work"},
  {name:"Errands",icon:"shopping_bag"},
  {name:"Dev",icon:"code"},
  ...TASK_ICONS.filter(ic=>ic.label!=="Work").map(ic=>({name:ic.label,icon:ic.id}))
];
function loadFileCustomTags(){
  try{
    const saved=JSON.parse(localStorage.getItem("momentum_custom_tags")||"[]");
    if(Array.isArray(saved)) return saved.filter(t=>t&&typeof t.name==="string"&&t.name.trim()).map(t=>({name:t.name.trim(),icon:t.icon||"sell"}));
  }catch(e){}
  return [];
}
function saveFileCustomTags(list){
  try{ localStorage.setItem("momentum_custom_tags",JSON.stringify(list.map(t=>({name:t.name,icon:t.icon||"sell"})))); }catch(e){}
}
function getTagObjects(){
  const out=[]; const seen=new Set();
  const push=(name,icon,custom)=>{
    const key=String(name).toLowerCase();
    if(!name||seen.has(key)) return;
    seen.add(key); out.push({name,icon:icon||"sell",custom:!!custom});
  };
  DEFAULT_TAG_OBJECTS.forEach(t=>push(t.name,t.icon,false));
  loadFileCustomTags().forEach(t=>push(t.name,t.icon,true));
  (DB.customTags||[]).forEach(n=>push(n,"sell",false));
  DB.tasks.forEach(t=>{ if(t.tag) push(t.tag,t.icon||"sell",false); });
  return out;
}
function getTagObj(name){
  return getTagObjects().find(t=>t.name===name) || {name:name||"Today",icon:"sell"};
}
function priorityIconSvg(pr){
  const up1='<path d="M4 7L8 3L12 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  const up2='<path d="M4 12.5L8 8.5L12 12.5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  const up2f='<path d="M4 12.5L8 8.5L12 12.5" stroke="currentColor" stroke-opacity="0.35" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  const dn1f='<path d="M4 3.5L8 7.5L12 3.5" stroke="currentColor" stroke-opacity="0.35" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  const dn2='<path d="M4 9L8 13L12 9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  const eq1='<path d="M3.5 5.8H12.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';
  const eq2f='<path d="M3.5 10.2H12.5" stroke="currentColor" stroke-opacity="0.35" stroke-width="2.6" stroke-linecap="round"/>';
  const inner=pr==="high"? up1+up2 : pr==="med"? up1+up2f : pr==="low"? dn1f+dn2 : eq1+eq2f;
  return '<svg class="pri-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">'+inner+'</svg>';
}
function taskRowHtml(t,allowExpand){
  const sp=subProgress(t);
  const bucket=taskBucket(t);
  const duePill = t.done ? '<span class="pill done">Completed '+esc(t.completedOn?fmtDay(t.completedOn):"")+'</span>'
    : t.due ? '<span class="pill '+(bucket==="overdue"?"high":bucket==="today"?"med":"tag")+'">'+esc(dueLabel(t))+"</span>" : '<span class="pill tag">Someday</span>';
  const priPill = t.priority==="high" ? '<button type="button" class="pill high" data-action="task-cycle-priority" data-id="'+t.id+'" title="Click to change priority">'+priorityIconSvg("high")+'<span>High</span></button>' : t.priority==="low" ? '<button type="button" class="pill low" data-action="task-cycle-priority" data-id="'+t.id+'" title="Click to change priority">'+priorityIconSvg("low")+'<span>Low</span></button>' : t.priority==="normal" ? '<button type="button" class="pill normal" data-action="task-cycle-priority" data-id="'+t.id+'" title="Click to change priority">'+priorityIconSvg("normal")+'<span>Normal</span></button>' : '<button type="button" class="pill med" data-action="task-cycle-priority" data-id="'+t.id+'" title="Click to change priority">'+priorityIconSvg("med")+'<span>Medium</span></button>';
  const expanded=expandedTasks.has(t.id);
  let expand="";
  if(expanded){
    const subs=(t.subtasks||[]).map(s=>
      '<div class="sub-row"><button class="subcheck'+(s.done?" done":"")+'" data-action="subtask-toggle" data-task="'+t.id+'" data-sub="'+s.id+'">✓</button><span class="subtxt'+(s.done?" done":"")+'">'+esc(s.text)+"</span></div>"
    ).join("");
    expand='<div class="expand-box">'
      + (t.notes?'<div class="notes">'+esc(t.notes)+"</div>":"")
      + subs
      + '<div style="display:flex;gap:8px;margin-top:11px;flex-wrap:wrap">'
      + '<button class="btn small soft" data-action="task-focus" data-id="'+t.id+'">'+SVG_CLOCK+' Focus on this</button>'
      + '<button class="btn small" data-action="open-task" data-id="'+t.id+'">'+SVG_PENCIL+' Edit</button>'
      + "</div></div>";
  }
  return '<div class="task-row">'
    + '<button class="task-check'+(t.done?" done":"")+'" data-action="task-toggle" data-id="'+t.id+'" aria-label="Toggle task done">✓</button>'
    + '<div class="task-main"><div class="task-title'+(t.done?" done":"")+'" '+(allowExpand?'data-action="task-expand" data-id="'+t.id+'"':"")+">"+esc(t.title)+"</div>"
    + '<div class="task-meta">'+duePill+(t.tag?'<button type="button" class="pill tag" data-action="task-cycle-tag" data-id="'+t.id+'" title="Click to change tag"><span class="material-symbols-outlined" style="font-size:13px">'+esc(t.icon||getTagObj(t.tag).icon)+'</span><span>'+esc(t.tag)+"</span></button>":"")+priPill
    + (t.remindAt&&!t.done? '<span class="pill tag extra-meta">Notify · '+esc(fmtRemind(t.remindAt))+"</span>" : "")
    + ""
    + (t.estMin?'<span class="pill tag extra-meta">◷ est. '+t.estMin+"m"+(t.actualMin?" · logged "+t.actualMin+"m":"")+"</span>":"")
    + (sp.total?'<span class="pill tag extra-meta">☑ '+sp.done+"/"+sp.total+"</span>":"")
    + (t.recurrence?'<span class="pill tag extra-meta">↻ repeats</span>':"")
    + "</div>"+expand+"</div>"
    + '<div class="task-actions">'
    + (t.done?"":'<button class="mini-btn" data-action="task-focus" data-id="'+t.id+'" title="Start focus timer on this task" aria-label="Focus">'+SVG_CLOCK+'</button>')
    + '<button class="mini-btn" data-action="task-expand" data-id="'+t.id+'" title="Details" aria-label="Details">'+(expanded?"▴":"▾")+"</button>"
    + '<button class="mini-btn" data-action="open-task" data-id="'+t.id+'" title="Edit" aria-label="Edit">'+SVG_PENCIL+'</button>'
    + "</div>"
    + '<button type="button" class="task-del-btn" data-action="task-delete" data-id="'+t.id+'" aria-label="Delete '+esc(t.title)+'" title="Delete task"><span class="material-symbols-outlined" style="font-size:15px">delete</span></button>'
    + "</div>";
}

/* ---------------- TODAY ---------------- */
function greeting(){
  const h=new Date().getHours();
  return h<12?"Good morning":h<18?"Good afternoon":"Good evening";
}
function getDisplayName(){
  try{ const n=localStorage.getItem("momentum_display_name"); return n&&n.trim()? n.trim() : "Alex"; }catch(e){ return "Alex"; }
}
window.addEventListener("storage",e=>{ if(e.key==="momentum_display_name") renderToday(); });
function updateTodayNavIcon(){
  const el=document.getElementById("navTodayIcon"); if(!el) return;
  const h=new Date().getHours();
  const name=(h>=6&&h<17)? "wb_sunny" : (h>=17&&h<20)? "wb_twilight" : "dark_mode";
  if(el.textContent!==name) el.textContent=name;
}
function renderToday(){
  const ds=CURSOR, isToday=ds===todayStr();
  { const salEl=document.getElementById("greetingSalutation");
    if(salEl){
      salEl.textContent = isToday? greeting() : fmtDay(ds);
      const nm=document.getElementById("greetingName"), cm=document.getElementById("greetingComma");
      if(nm) nm.style.display=isToday?"":"none";
      if(cm) cm.style.display=isToday?"":"none";
      if(isToday&&nm) nm.textContent=getDisplayName();
    } else {
      document.getElementById("todayGreeting").textContent = isToday? greeting() : fmtDay(ds);
    } }
  document.getElementById("todayDateLabel").textContent = isToday? fmtLong(ds) : (fmtLong(ds)+" · viewing another day");
  document.getElementById("cursorLabel").textContent = isToday? "Today" : (ds===addDays(todayStr(),-1)?"Yesterday":ds===addDays(todayStr(),1)?"Tomorrow":fmtDay(ds));
  document.getElementById("jumpTodayBtn").style.display = isToday?"none":"";

  const empty = DB.habits.length===0 && DB.tasks.length===0;
  const stl=document.getElementById("sampleToggleLabel"); if(stl) stl.textContent=DB.sampleData?"Clear sample data":"Load sample data";
  document.getElementById("todayMomentumCard").style.display="";

  const dueHabits=activeHabits().filter(h=>isDue(h,ds));
  const doneHabits=dueHabits.filter(h=>isCompleteDay(h,ds));
  const cursorAllTasks=DB.tasks.filter(t=>t.due===ds);
  const pctTotal=dueHabits.length+cursorAllTasks.length;
  const pct=pctTotal? Math.round((doneHabits.length+cursorAllTasks.filter(t=>t.done).length)/pctTotal*100):0;
  document.getElementById("todayPct").textContent=pct+"%";
  document.getElementById("todayProgressBar").style.width=pct+"%";
  const mH=document.getElementById("metricHabits");
  if(mH) mH.textContent=doneHabits.length+" / "+dueHabits.length;
  const cursorTasks=DB.tasks.filter(t=>t.due===ds);
  const mT=document.getElementById("metricTasks");
  if(mT) mT.textContent=cursorTasks.filter(t=>t.done).length+" / "+cursorTasks.length;
  const mS=document.getElementById("metricStreak");
  if(mS){
    let topN=0, topW=false;
    activeHabits().forEach(h=>{ const s2=currentStreak(h); if(s2>topN){ topN=s2; topW=h.freqType==="weekly"; } });
    mS.textContent=topN+" "+(topW? "wks":"days");
  }
  document.getElementById("todayHabitCount").textContent=dueHabits.length+" due";
  document.getElementById("todayHint").textContent = isToday? "Tap + for each rep, ✓ to finish" : "";

  document.getElementById("todayHabits").innerHTML = dueHabits.length
    ? dueHabits.map(h=>habitRowHtml(h,ds)).join("")
    : '<div class="card empty" style="padding:24px"><span class="big"><span class="material-symbols-outlined" style="font-size:28px">wb_sunny</span></span><h3>Nothing due</h3><p>No active habits are scheduled for this day.</p></div>';

  const dayTasks=DB.tasks.filter(t=>t.due===ds).sort((a,b)=> (a.done-b.done)||(PRI_W[a.priority]-PRI_W[b.priority]));
  document.getElementById("todayTaskCount").textContent=dayTasks.filter(t=>!t.done).length+" open";
  document.getElementById("todayTasks").innerHTML = dayTasks.length
    ? dayTasks.map(t=>taskRowHtml(t,true)).join("")
    : '<div class="muted small" style="padding:6px 2px 2px">No tasks due this day. Add one above — or enjoy the clear runway.</div>';
}

/* ---------------- HABITS VIEW ---------------- */
function heatmapHtml(h){
  const today=todayStr(); let cells="";
  for(let i=83;i>=0;i--){
    const ds=addDays(today,-i);
    if(ds<habitStart(h)){ cells+="<i></i>"; continue; }
    if(!isDue(h,ds)){ cells+='<i style="opacity:.45" title="'+ds+' · rest day"></i>'; continue; }
    const c=countOn(h,ds), t=h.target||1;
    if(c>=t) cells+='<i style="background:'+esc(h.color||COLORS[0])+'" title="'+ds+' · done"></i>';
    else if(c>0) cells+='<i style="background:'+esc(h.color||COLORS[0])+';opacity:.4" title="'+ds+' · '+c+"/"+t+'"></i>';
    else cells+='<i title="'+ds+' · not done"></i>';
  }
  return '<div class="heatmap" title="Last 12 weeks">'+cells+"</div>";
}
function habitCardHtml(h){
  const streak=currentStreak(h), longest=longestStreak(h), rate=habitRate(h,30);
  const today=todayStr(), c=countOn(h,today), t=h.target||1, doneToday=isCompleteDay(h,today);
  let weekLine="";
  if(h.freqType==="weekly"){
    const mine=weeklyCompleteDays(h,weekStart(today)), goal=h.timesPerWeek||3;
    weekLine='<div class="weekprog"><span>This week</span><div class="track"><div class="fill" style="width:'+clamp(mine/goal*100,0,100)+'%"></div></div><span>'+mine+"/"+goal+"</span></div>";
  }
  return '<div class="habit-card">'
    + '<div class="hc-head">'+iconTile(h,52)
    + '<div style="flex:1;min-width:0"><div class="hc-name">'+esc(h.name)+'</div><div class="hc-freq">'+esc(freqLabel(h))+" · target "+t+(h.unit?" "+esc(h.unit):"")+"</div></div>"
    + (doneToday?'<span class="pill done">Done today</span>':"")
    + "</div>"
    + '<div class="hc-stats"><span><b class="streak">🔥 '+streak+"</b> day streak</span><span>Best <b>"+longest+"</b></span><span>30d rate <b>"+rate+"%</b></span><span><b>"+totalCheckins(h)+"</b> check-ins</span></div>"
    + (h.note?'<div class="muted small">'+esc(h.note)+"</div>":"")
    + weekLine
    + heatmapHtml(h)
    + '<div class="hc-foot">'
    + '<button class="btn small '+(doneToday?"":"primary")+'" data-action="habit-inc" data-id="'+h.id+'" data-date="'+today+'" '+(doneToday&&(h.target||1)<=1?"disabled":"")+">+ Check in ("+c+"/"+t+")</button>"
    + '<button class="btn small soft" data-action="task-focus-habit" data-id="'+h.id+'">'+SVG_CLOCK+' Focus</button>'
    + '<button class="btn small ghost" data-action="open-habit" data-id="'+h.id+'">'+SVG_PENCIL+' Edit</button>'
    + '<button class="btn small ghost" data-action="habit-archive" data-id="'+h.id+'">Archive</button>'
    + "</div></div>";
}
function renderHabits(){
  const act=activeHabits(), arch=DB.habits.filter(h=>h.archived);
  document.getElementById("habitsGrid").innerHTML = act.length
    ? '<div class="habits-grid">'+act.map(habitCardHtml).join("")+"</div>"
    : '<div class="card empty"><span class="big">★</span><h3>No habits yet</h3><p>Habits work best tiny and specific: “Read 10 pages”, “Drink a glass of water before lunch”. Start embarrassingly small.</p><button class="btn primary" data-action="open-habit">+ Create your first habit</button></div>';
  document.getElementById("archivedWrap").innerHTML = arch.length
    ? '<div class="sec-title"><h2 style="font-size:15px">Archived</h2><span class="count">'+arch.length+'</span></div>'
      + arch.map(h=>'<div class="archived-row">'+iconTile(h,40)+'<div style="flex:1;min-width:0"><div style="font-weight:800">'+esc(h.name)+'</div><div class="muted small">🔥 '+currentStreak(h)+" day streak · "+totalCheckins(h)+" check-ins</div></div>"
        + '<button class="btn small" data-action="habit-restore" data-id="'+h.id+'">Restore</button>'
        + '<button class="btn small ghost" data-action="open-habit" data-id="'+h.id+'">Edit</button></div>').join("")
    : "";
}

/* ---------------- TASKS VIEW ---------------- */
function filteredTasks(){
  let list=DB.tasks.slice();
  if(taskFilter==="active") list=list.filter(t=>!t.done);
  else if(taskFilter==="today") list=list.filter(t=>taskBucket(t)==="today"||taskBucket(t)==="overdue");
  else if(taskFilter==="overdue") list=list.filter(t=>taskBucket(t)==="overdue");
  else if(taskFilter==="someday") list=list.filter(t=>taskBucket(t)==="someday");
  else if(taskFilter==="done") list=list.filter(t=>t.done);
  if(taskTag!=="all") list=list.filter(t=>(t.tag||"")===taskTag);
  if(taskSearch){
    const q=taskSearch.toLowerCase();
    list=list.filter(t=> (t.title+" "+(t.notes||"")+" "+(t.tag||"")).toLowerCase().includes(q));
  }
  return list;
}
function sortTasks(a,b){
  return (PRI_W[a.priority]-PRI_W[b.priority])
      || String(a.due||"9999").localeCompare(String(b.due||"9999"))
      || (a.created||0)-(b.created||0);
}
function renderTasks(){
  const filters=[["all","All"],["active","Active"],["today","Today + overdue"],["overdue","Overdue"],["someday","Someday"],["done","Completed"]];
  document.getElementById("taskFilterChips").innerHTML=filters.map(f=>
    '<button class="chip'+(taskFilter===f[0]?" active":"")+'" data-action="filter-task" data-filter="'+f[0]+'">'+f[1]+"</button>").join("");

  const tags=[...new Set(DB.tasks.map(t=>t.tag).filter(Boolean))].sort();
  document.getElementById("taskTagChips").innerHTML = tags.length
    ? '<button class="chip'+(taskTag==="all"?" active":"")+'" data-action="tag-filter" data-tag="all">All projects</button>'
      + tags.map(tg=>'<button class="chip'+(taskTag===tg?" active":"")+'" data-action="tag-filter" data-tag="'+esc(tg)+'"># '+esc(tg)+"</button>").join("")
    : "";
  document.getElementById("clearDoneBtn").style.display = DB.tasks.some(t=>t.done)?"":"none";

  const list=filteredTasks();
  const open=list.filter(t=>!t.done).length;
  document.getElementById("tasksSub").textContent = open? open+" open task"+(open===1?"":"s")+" · "+DB.tasks.filter(t=>taskBucket(t)==="overdue").length+" overdue" : "All clear. Enjoy the quiet.";

  if(!list.length){
    document.getElementById("tasksList").innerHTML =
      (DB.tasks.length===0)
      ? '<div class="card empty"><span class="big">✓</span><h3>No tasks yet</h3><p>Capture everything in one place, then let due dates and priorities sort the noise. Use the quick-add above for speed, or the full editor for details.</p><button class="btn primary" data-action="open-task">+ Add a task</button></div>'
      : '<div class="card empty"><span class="big">◎</span><h3>Nothing matches</h3><p>No tasks fit this filter/search. Try a different combination.</p><button class="btn small" data-action="filter-task" data-filter="all">Show all tasks</button></div>';
    return;
  }
  const groups=[["overdue","Overdue"],["today","Today"],["upcoming","Coming up"],["someday","Someday"],["done","✓ Completed"]];
  const searching=!!taskSearch;
  let html="";
  groups.forEach(g=>{
    let items=list.filter(t=>taskBucket(t)===g[0]).sort(sortTasks);
    if(g[0]==="done" && !searching && taskFilter==="all") items=items.slice().sort((a,b)=>String(b.completedOn||"").localeCompare(String(a.completedOn||"")));
    if(!items.length) return;
    if(g[0]==="done" && taskFilter!=="done" && items.length>12 && !searching) items=items.slice(0,12);
    html+='<div class="group-head">'+g[1]+'<span class="cnt">'+items.length+"</span></div>"
        + items.map(t=>taskRowHtml(t,true)).join("");
    if(g[0]==="done" && taskFilter==="all" && !searching){
      const total=list.filter(t=>t.done).length;
      if(total>12) html+='<div class="muted small" style="padding:4px 2px">Showing the 12 most recent'+(total>12?" of "+total:"")+' — use the Completed filter to see all.</div>';
    }
  });
  document.getElementById("tasksList").innerHTML=html||'<div class="card empty"><span class="big">★</span><h3>All caught up</h3><p>Nothing in this view right now.</p></div>';
}

/* ---------------- CALENDAR ---------------- */
function renderCalendar(){
  const monthDate=dsToDate(CAL_MONTH);
  document.getElementById("calTitle").textContent=monthDate.toLocaleDateString(undefined,{month:"long",year:"numeric"});
  const first=weekStart(CAL_MONTH);
  const today=todayStr();
  let html="";
  for(let i=0;i<42;i++){
    const ds=addDays(first,i), d=dsToDate(ds);
    const outside = ds.slice(0,7)!==CAL_MONTH.slice(0,7);
    const dots=[];
    const doneH=activeHabits().some(h=>isCompleteDay(h,ds));
    const dueH=activeHabits().some(h=>isDue(h,ds)&&!isCompleteDay(h,ds));
    if(doneH) dots.push('<i class="h-done"></i>');
    if(dueH) dots.push('<i class="h-due"></i>');
    const dayTasks=DB.tasks.filter(t=>t.due===ds);
    if(dayTasks.some(t=>!t.done&&t.due<today)) dots.push('<i class="t-over"></i>');
    else if(dayTasks.some(t=>!t.done)) dots.push('<i class="t-due"></i>');
    html+='<button class="cal-cell'+(outside?" outside":"")+(ds===today?" today":"")+(ds===CAL_SELECTED?" selected":"")+'" data-action="cal-day" data-date="'+ds+'" aria-label="'+esc(fmtDay(ds))+'">'
      + '<span class="dnum">'+d.getDate()+"</span>"
      + (dots.length?'<span class="cal-dots">'+dots.join("")+"</span>":"")
      + "</button>";
  }
  document.getElementById("calGrid").innerHTML=html;
  renderCalendarDetail();
}
function renderCalendarDetail(){
  const ds=CAL_SELECTED;
  const dueHabits=activeHabits().filter(h=>isDue(h,ds));
  const dayTasks=DB.tasks.filter(t=>t.due===ds).sort((a,b)=>(a.done-b.done)||(PRI_W[a.priority]-PRI_W[b.priority]));
  const overdueSpan = ds<todayStr() ? "" : "";
  document.getElementById("calDetail").innerHTML =
    '<div class="card"><h3 style="margin:0 0 3px;font-size:17px">'+esc(fmtLong(ds))+'</h3>'
    + '<div class="muted small" style="margin-bottom:14px">'+(ds===todayStr()?"Today":ds<todayStr()?"In the past":"Coming up")+' · '+dueHabits.length+" habit"+(dueHabits.length===1?"":"s")+" due · "+dayTasks.filter(t=>!t.done).length+" open task"+(dayTasks.filter(t=>!t.done).length===1?"":"s")+"</div>"
    + '<div class="sec-title" style="margin-top:4px"><h2 style="font-size:15px">Habits</h2></div>'
    + (dueHabits.length? dueHabits.map(h=>habitRowHtml(h,ds)).join("") : '<div class="muted small">No habits due this day.</div>')
    + '<div class="sec-title" style="margin-top:18px"><h2 style="font-size:15px">Tasks</h2></div>'
    + (dayTasks.length? dayTasks.map(t=>taskRowHtml(t,true)).join("") : '<div class="muted small">No tasks due this day.</div>')
    + "</div>";
}

/* ---------------- STATS ---------------- */
function weekCompletionRate(ws){ // full week Mon..Sun
  let due=0,done=0;
  activeHabits().forEach(h=>{
    if(h.freqType==="weekly"){
      const goal=h.timesPerWeek||3;
      due+=goal; done+=Math.min(weeklyCompleteDays(h,ws),goal);
    }else{
      for(let i=0;i<7;i++){ const ds=addDays(ws,i);
        if(isDue(h,ds)){ due++; if(isCompleteDay(h,ds)) done++; } }
    }
  });
  return due? Math.round(done/due*100):null;
}
function chartHtml(values,labels,max,cls,unit){
  const peak=Math.max(1,max||0,...values);
  const bars=values.map((v,i)=>{
    const h=clamp(v/peak*100, v>0?5:0,100);
    return '<div class="barwrap" title="'+esc(labels[i])+": "+v+(unit||"")+'"><span class="barval">'+(v>0?v:"")+'</span><div class="bar '+cls+'" style="height:'+h+'%"></div></div>';
  }).join("");
  return bars;
}
function shortDay(ds){ return dsToDate(ds).toLocaleDateString(undefined,{weekday:"short"}).slice(0,3); }
let weekOffset=0;
let chartModeState="combined";
let selectedWeekDayIdx=null;
function fmtWeekRange(ws){
  const we=addDays(ws,6);
  const d1=dsToDate(ws), d2=dsToDate(we);
  const m1=d1.toLocaleDateString(undefined,{month:"long"});
  const m2=d2.toLocaleDateString(undefined,{month:"long"});
  if(d1.getFullYear()===d2.getFullYear()&&d1.getMonth()===d2.getMonth()) return d1.getDate()+" \u2013 "+d2.getDate()+" "+m2;
  return d1.getDate()+" "+m1+" \u2013 "+d2.getDate()+" "+m2;
}
function weekDaysData(ws){
  const realToday=todayStr();
  return Array.from({length:7},(_,i)=>{
    const ds=addDays(ws,i);
    const dueH=activeHabits().filter(h=>isDue(h,ds));
    const doneH=dueH.filter(h=>isCompleteDay(h,ds));
    const dueT=DB.tasks.filter(t=>t.due===ds);
    const doneT=dueT.filter(t=>t.done);
    const pct=(a,b)=>b? Math.round(a/b*100):0;
    return {ds, dayLabel:dsToDate(ds).toLocaleDateString(undefined,{weekday:"short"}), ht:dueH.length, hd:doneH.length, tt:dueT.length, td:doneT.length,
      combined:pct(doneH.length+doneT.length,dueH.length+dueT.length), habits:pct(doneH.length,dueH.length), tasks:pct(doneT.length,dueT.length),
      isToday:ds===realToday};
  });
}
function renderWeeklyChart(days){
  const barsEl=document.getElementById("weeklyBars"); if(!barsEl) return;
  if(selectedWeekDayIdx===null||selectedWeekDayIdx<0||selectedWeekDayIdx>6){
    const ti=days.findIndex(d=>d.isToday);
    selectedWeekDayIdx=ti>=0? ti:0;
  }
  barsEl.innerHTML=days.map((d,idx)=>{
    const val=d[chartModeState];
    const sel=idx===selectedWeekDayIdx;
    const fillCls="weekly-bar-fill"+(sel?" sel":d.isToday?" today":"");
    return '<button type="button" data-action="week-day" data-idx="'+idx+'" class="weekly-bar-btn" aria-label="'+esc(d.dayLabel)+'"><span class="weekly-bar-val'+(sel?" sel":"")+'">'+val+'%</span><span class="weekly-bar-track"><span class="'+fillCls+'" style="height:'+Math.max(12,val)+'%"></span></span><span class="weekly-bar-day'+(sel?" sel":"")+'">'+d.dayLabel+'</span></button>';
  }).join("");
  const active=days[selectedWeekDayIdx];
  const sumEl=document.getElementById("weeklyDaySummary");
  if(sumEl&&active){
    const wdFull=dsToDate(active.ds).toLocaleDateString(undefined,{weekday:"long"});
    let note;
    if(active.isToday) note=wdFull+" (Today): "+active.hd+" of "+active.ht+" habits & "+active.td+" of "+active.tt+" tasks done so far";
    else if(active.ds<todayStr()) note=wdFull+": "+active.hd+" of "+active.ht+" habits & "+active.td+" of "+active.tt+" tasks completed";
    else note=wdFull+": "+active.hd+" of "+active.ht+" habits & "+active.tt+" tasks scheduled";
    sumEl.innerHTML='<span class="weekly-day-note">'+esc(note)+'</span><span class="weekly-day-pct">'+active[chartModeState]+'%</span>';
  }
}
function renderHabitMatrix(ws){
  const wrap=document.getElementById("habitMatrix"); if(!wrap) return;
  const badge=document.getElementById("weeklyHabitsActiveBadge");
  const actives=activeHabits();
  if(badge) badge.textContent=actives.length+" active";
  const subEl=document.getElementById("habitMatrixSub");
  if(subEl) subEl.textContent=(DB.weekStart==="Sunday"?"Sun \u2013 Sat":"Mon \u2013 Sun")+" check-ins per routine";
  if(!actives.length){ wrap.innerHTML='<p class="muted small" style="margin:0">No active habits yet.</p>'; return; }
  wrap.innerHTML=actives.map(h=>{
    let due=0,done=0; const dots=[];
    for(let i=0;i<7;i++){
      const ds=addDays(ws,i);
      const isDueDay=isDue(h,ds);
      const complete=isDueDay&&isCompleteDay(h,ds);
      if(isDueDay){ due++; if(complete) done++; }
      dots.push(complete);
    }
    const pct=due? Math.min(100,Math.round(done/due*100)):0;
    return '<div class="habit-matrix-row"><div class="habit-matrix-l"><span class="habit-matrix-name">'+esc(h.name)+'</span><span class="streak-pill">'+currentStreak(h)+'d</span></div><div class="habit-matrix-right"><span class="habit-dots">'+dots.map(d0=>'<span class="habit-dot'+(d0?"":" miss")+'"></span>').join("")+'</span><span class="habit-matrix-pct">'+pct+'%</span></div></div>';
  }).join("");
}
function renderFocusCategories(focusWeek,totalMins){
  const wrap=document.getElementById("focusCatRows"); if(!wrap) return;
  const subEl=document.getElementById("focusCatSub"); if(subEl) subEl.textContent=totalMins+" minutes logged this week";
  if(!totalMins){ wrap.innerHTML='<p class="muted small" style="margin:0">No focus sessions logged this week.</p>'; return; }
  const groups=new Map();
  focusWeek.forEach(f=>{
    let cat="Unlinked";
    if(f.kind==="task"){ const t=DB.tasks.find(x=>x.id===f.taskId); cat=t? (t.tag||"Unlinked") : "Unlinked"; }
    else if(f.kind==="habit"){ cat="Habits"; }
    groups.set(cat,(groups.get(cat)||0)+(Number(f.minutes)||0));
  });
  const sorted=[...groups.entries()].sort((a,b)=>b[1]-a[1]);
  const top=sorted.slice(0,4);
  const rest=sorted.slice(4).reduce((a,e)=>a+e[1],0);
  if(rest>0) top.push(["Other",rest]);
  const colors=["var(--accent)","color-mix(in srgb,var(--accent) 55%,var(--muted))","var(--amber)","var(--muted)","var(--accent-container)"];
  wrap.innerHTML=top.map((e,i)=>{
    const pct=Math.round(e[1]/totalMins*100);
    return '<div class="focus-cat-row"><div class="focus-cat-top"><span class="focus-cat-name">'+esc(e[0])+'</span><span class="focus-cat-val">'+formatFocusDuration(e[1])+" \u00b7 "+pct+'%</span></div><div class="focus-cat-track"><div class="focus-cat-fill" style="width:'+pct+'%;background:'+colors[i%colors.length]+'"></div></div></div>';
  }).join("");
}
function renderPeakInsight(focusWeek,totalMins){
  const titleEl=document.getElementById("weeklyPeakTitle"), textEl=document.getElementById("weeklyPeakText");
  if(!titleEl||!textEl) return;
  if(!focusWeek.length){
    titleEl.textContent="No focus sessions yet this week";
    textEl.textContent="Finish a focus round this week and your strongest window will appear here.";
    return;
  }
  const byHour=new Array(24).fill(0);
  focusWeek.forEach(f=>{ const h=new Date(f.ts).getHours(); if(h>=0&&h<24) byHour[h]+=Number(f.minutes)||0; });
  let bestH=0,bestM=-1;
  for(let h=0;h<24;h++){ const m=byHour[h]+byHour[(h+1)%24]; if(m>bestM){ bestM=m; bestH=h; } }
  const fmtH=(hh)=>{ const x=((hh%24)+24)%24; const ap=x<12?"AM":"PM"; const h12=x%12===0?12:x%12; return h12+":00 "+ap; };
  const pct=totalMins? Math.round(bestM/totalMins*100):0;
  titleEl.textContent="Strongest window: "+fmtH(bestH)+" \u2013 "+fmtH(bestH+2);
  textEl.textContent=formatFocusDuration(bestM)+" of your "+formatFocusDuration(totalMins)+" focus minutes this week ("+pct+"%) begin in this window. Keep protecting that block.";
}
function renderStats(){
  const setText=(id,v)=>{ const e=document.getElementById(id); if(e) e.textContent=v; };
  const ws=addDays(weekStart(todayStr()),weekOffset*7);
  const we=addDays(ws,6);
  const days=weekDaysData(ws);
  const realToday=todayStr();
  setText("weekRangeLabel",fmtWeekRange(ws));
  setText("weekSwitchLabel",weekOffset===0?"This week":fmtWeekRange(ws));
  const countDays=days.filter(d=>d.ds<=realToday);
  const hDone=countDays.reduce((a,d)=>a+d.hd,0), hTot=countDays.reduce((a,d)=>a+d.ht,0);
  const tDoneAll=countDays.reduce((a,d)=>a+d.td,0), tTotAll=countDays.reduce((a,d)=>a+d.tt,0);
  const pctOf=(a,b)=>b? Math.round(a/b*100):0;
  const completion=pctOf(hDone+tDoneAll,hTot+tTotAll);
  const lastDays=weekDaysData(addDays(ws,-7));
  const lhDone=lastDays.reduce((a,d)=>a+d.hd,0), lhTot=lastDays.reduce((a,d)=>a+d.ht,0);
  const ltDone=lastDays.reduce((a,d)=>a+d.td,0), ltTot=lastDays.reduce((a,d)=>a+d.tt,0);
  const lastCompletion=(lhTot+ltTot)? pctOf(lhDone+ltDone,lhTot+ltTot):null;
  setText("kpiCompletion",completion+"%");
  const deltaEl=document.getElementById("kpiDeltaPill");
  if(deltaEl){
    if(lastCompletion===null){ deltaEl.style.display="none"; }
    else{ const d=completion-lastCompletion; deltaEl.style.display=""; deltaEl.textContent=(d>0?"+"+d:d)+"% vs last wk"; }
  }
  setText("kpiHabitsLogged",hDone+" / "+hTot);
  const perfectDays=countDays.filter(d=>d.ht>0&&d.hd===d.ht).length;
  setText("kpiPerfectDays",perfectDays+" perfect day"+(perfectDays===1?"":"s"));
  const finishedWeek=DB.tasks.filter(t=>t.done&&t.completedOn&&t.completedOn>=ws&&t.completedOn<=we);
  setText("kpiTasksFinished",String(finishedWeek.length));
  setText("kpiHighPriority",finishedWeek.filter(t=>t.priority==="high").length+" high priority");
  const focusWeek=DB.focus.filter(f=>f.date>=ws&&f.date<=we);
  const focusMins=focusWeek.reduce((a,f)=>a+(Number(f.minutes)||0),0);
  setText("kpiFocusTime",formatFocusDuration(focusMins));
  setText("kpiFocusSessions",focusWeek.length+" session"+(focusWeek.length===1?"":"s"));
  renderWeeklyChart(days);
  renderHabitMatrix(ws);
  renderFocusCategories(focusWeek,focusMins);
  renderPeakInsight(focusWeek,focusMins);
}

/* ---------------- badges / view ---------------- */
function renderBadges(){
  const today=todayStr();
  const remaining=activeHabits().filter(h=>isDue(h,today)&&!isCompleteDay(h,today)).length;
  const overdue=DB.tasks.filter(t=>taskBucket(t)==="overdue").length;
  document.querySelectorAll(".badge-today").forEach(b=>{
    b.textContent=remaining; b.classList.toggle("show",remaining>0);
  });
  document.querySelectorAll(".badge-tasks").forEach(b=>{
    b.textContent=overdue; b.classList.toggle("show",overdue>0);
  });
  const openTodayCount=DB.tasks.filter(t=>t.due===today&&!t.done).length;
  const nhCount=document.getElementById("navHabitsCount");
  if(nhCount){ nhCount.textContent=remaining; nhCount.classList.toggle("show",remaining>0); }
  const ntCount=document.getElementById("navTasksCount");
  if(ntCount){ ntCount.textContent=openTodayCount; ntCount.classList.toggle("show",openTodayCount>0); }
}
function setView(v){
  VIEW=v;
  document.querySelectorAll(".view").forEach(el=>el.classList.toggle("active",el.id==="view-"+v));
  document.querySelectorAll("[data-action='nav']").forEach(b=>b.classList.toggle("active",b.dataset.view===v));
  const sb=document.querySelector("[data-action='nav-settings']");
  if(sb) sb.classList.toggle("active",v==="settings");
  window.scrollTo({top:0,behavior:"smooth"});
  if(v==="settings") renderSettingsThemes();
  if(v==="stats") renderStats();
}
function renderAll(){
  renderToday(); renderHabits(); renderTasks(); renderCalendar(); renderStats(); renderBadges(); renderFocusOptions(); renderFocusTaskSelector(); tickFocus(true);
}

/* ---------------- modals ---------------- */
function openModal(id){ document.getElementById(id).classList.add("open"); document.body.style.overflow="hidden"; }
function closeModal(id){ document.getElementById(id).classList.remove("open"); document.body.style.overflow=""; }
function closeAllModals(){ document.querySelectorAll(".modal-overlay.open").forEach(m=>m.classList.remove("open")); document.body.style.overflow=""; }

function buildPickers(){
  document.getElementById("iconGrid").innerHTML=ICONS.map(ic=>
    '<button type="button" class="pick-icon'+(ic===pickIcon?" sel":"")+'" data-action="icon-pick" data-icon="'+esc(ic)+'">'+ic+"</button>").join("");
  document.getElementById("colorGrid").innerHTML=COLORS.map(c=>
    '<button type="button" class="pick-color'+(c===pickColor?" sel":"")+'" data-action="color-pick" data-color="'+c+'" style="background:'+c+'" aria-label="Colour '+c+'"></button>').join("");
}
function buildWeekdayPills(selected){
  const days=[[1,"Mon"],[2,"Tue"],[3,"Wed"],[4,"Thu"],[5,"Fri"],[6,"Sat"],[0,"Sun"]];
  document.getElementById("weekdayPills").innerHTML=days.map(d=>
    '<label><input type="checkbox" class="wd-check" value="'+d[0]+'"'+((selected||[]).includes(d[0])?" checked":"")+'><span class="wd">'+d[1]+"</span></label>").join("");
}
function updateFreqUI(){
  const v=document.querySelector('input[name="freqType"]:checked')?.value||"daily";
  document.getElementById("weekdayWrap").style.display=v==="weekdays"?"":"none";
  document.getElementById("weeklyWrap").style.display=v==="weekly"?"":"none";
  document.getElementById("intervalWrap").style.display=v==="interval"?"":"none";
}
function openHabitModal(id){
  editingHabitId=id||null;
  const h=id? DB.habits.find(x=>x.id===id):null;
  document.getElementById("habitModalTitle").textContent=h? "Edit habit":"New habit";
  document.getElementById("habitSaveBtn").textContent=h? "Save changes":"Create habit";
  document.getElementById("hName").value=h?h.name:"";
  document.getElementById("hTarget").value=h?(h.target||1):1;
  document.getElementById("hUnit").value=h?(h.unit||""):"";
  document.getElementById("hNote").value=h?(h.note||""):"";
  document.getElementById("habitDeleteBtn").style.display=h?"":"none";
  const ft=h?h.freqType:"daily";
  document.querySelectorAll('input[name="freqType"]').forEach(r=>{ r.checked=r.value===ft; });
  buildWeekdayPills(h?h.days:[1,2,3,4,5]);
  document.getElementById("hWeeklyCount").value=h?(h.timesPerWeek||3):3;
  document.getElementById("hInterval").value=h?(h.interval||2):2;
  pickIcon=h?h.icon||"★":ICONS[Math.floor(Math.random()*ICONS.length)];
  pickColor=h?h.color||COLORS[0]:COLORS[Math.floor(Math.random()*COLORS.length)];
  buildPickers(); updateFreqUI();
  openModal("habitModal");
  setTimeout(()=>document.getElementById("hName").focus(),60);
}
function updateDueDisplay(){
  const el=document.getElementById("dueDateDisplay"), inp=document.getElementById("tDue");
  if(!el||!inp) return;
  el.textContent = inp.value ? dsToDate(inp.value).toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric",year:"numeric"}) : "No date";
  const badge=document.getElementById("dueRelBadge");
  if(badge){
    const v=inp.value, today=todayStr();
    const rel = !v? "" : v===today? "Today" : v===addDays(today,1)? "Tomorrow" : "";
    badge.textContent=rel;
    badge.style.display=rel? "" : "none";
  }
  const clr=document.getElementById("dueClearBtn");
  if(clr) clr.style.display=inp.value? "" : "none";
}
function syncDueChips(){
  const v=document.getElementById("tDue").value;
  const today=todayStr();
  let nextMon=addDays(today,1); while(dsToDate(nextMon).getDay()!==1) nextMon=addDays(nextMon,1);
  document.querySelectorAll('[data-action="due-quick"]').forEach(c=>{
    const k=c.dataset.days;
    const match = k==="none"? !v : k==="nextmon"? v===nextMon : v===addDays(today,+k);
    c.classList.toggle("active", !!match);
  });
  updateDueDisplay();
}
function syncRemindPills(){
  const inp=document.getElementById("tRemind"); if(!inp) return;
  const v=inp.value;
  const h1v=toLocalInputValue(new Date(Date.now()+3600000));
  const t9=new Date(); t9.setDate(t9.getDate()+1); t9.setHours(9,0,0,0);
  const t9v=toLocalInputValue(t9);
  const kind = !v? "none" : v===h1v? "h1" : v===t9v? "tomorrow9" : "custom";
  document.querySelectorAll('[data-action="remind-quick"]').forEach(c=>c.classList.toggle("active",c.dataset.kind===kind));
  const sum=document.getElementById("reminderSummary");
  if(sum){ sum.textContent = v? fmtRemind(v) : "No reminder"; sum.classList.toggle("is-empty", !v); }
  const note=document.getElementById("reminderNote");
  if(note) note.style.display = v? "" : "none";
}
const REPEAT_LABELS={"":"Doesn't repeat",daily:"Daily",weekdays:"Weekdays",weekly:"Weekly"};
function syncRepeatPills(){
  const sel=document.getElementById("tRecurrence"); if(!sel) return;
  document.querySelectorAll('[data-action="repeat-pill"]').forEach(c=>c.classList.toggle("active",c.dataset.val===sel.value));
  const sum=document.getElementById("repeatSummary");
  if(sum) sum.textContent = REPEAT_LABELS[sel.value]||"";
  const note=document.getElementById("repeatNote");
  if(note) note.style.display = sel.value? "" : "none";
}
const TAG_PRESETS=[{name:"Work",color:"#a78bfa"},{name:"Home",color:"#f59e0b"},{name:"Health",color:"#34d399"},{name:"Personal",color:"#f472b6"}];
function renderTagChips(){
  const wrap=document.getElementById("tagChips"); if(!wrap) return;
  const cur=document.getElementById("tTag")?.value||"";
  const hidden=new Set(DB.hiddenTags||[]);
  const defs=[];
  TAG_PRESETS.forEach(t=>{ if(!hidden.has(t.name)) defs.push(t); });
  (DB.customTags||[]).forEach(t=>{ if(!hidden.has(t.name) && !defs.some(d=>d.name===t.name)) defs.push(t); });
  DB.tasks.forEach(t=>{ if(t.tag && !hidden.has(t.tag) && !defs.some(d=>d.name===t.tag)) defs.push({name:t.tag,color:"#38bdf8"}); });
  if(cur && !defs.some(d=>d.name===cur)) defs.push({name:cur,color:"#38bdf8"});
  wrap.innerHTML=defs.map(t=>'<span class="tag-chip-wrap'+(t.name===cur?" sel":"")+'"><button type="button" class="tag-chip'+(t.name===cur?" sel":"")+'" data-action="tag-preset" data-tag="'+esc(t.name)+'"><button type="button" class="tag-dot-btn" data-action="tag-color-cycle" data-tag="'+esc(t.name)+'" title="Change tag color" aria-label="Change color of tag '+esc(t.name)+'" style="background:'+((DB.tagColors||{})[t.name]||t.color)+';box-shadow:0 0 6px '+((DB.tagColors||{})[t.name]||t.color)+'"></button>'+esc(t.name)+(t.name===cur?'<span class="tag-check">✓</span>':"")+'</button><button type="button" class="tag-del" data-action="tag-delete" data-tag="'+esc(t.name)+'" title="Delete tag" aria-label="Delete tag '+esc(t.name)+'">✕</button></span>').join("");
}
function setTagValue(v){
  const inp=document.getElementById("tTag"); if(inp) inp.value=v||"";
  renderTagChips();
}
function syncEstChips(){
  const v=document.getElementById("tEst").value;
  document.querySelectorAll('[data-action="est-quick"]').forEach(c=>c.classList.toggle("active", v!=="" && +c.dataset.min===+v));
  const sum=document.getElementById("estSummary");
  if(sum){
    const n=parseInt(v,10);
    sum.textContent = !v||isNaN(n)? "No estimate" : (n>=60 && n%60===0? (n/60)+"h" : n+"m");
    sum.classList.toggle("is-empty", !v||isNaN(n));
  }
}
function positionSegThumb(){
  const seg=document.getElementById("prioritySeg"), thumb=document.getElementById("segThumb");
  const btn=seg? seg.querySelector("button.active") : null;
  if(!seg||!thumb||!btn) return;
  thumb.style.left=btn.offsetLeft+"px";
  thumb.style.width=btn.offsetWidth+"px";
}
function setPriorityUI(p){
  tempPriority=p;
  document.querySelectorAll("#prioritySeg button").forEach(b=>b.classList.toggle("active",b.dataset.val===p));
  const seg=document.getElementById("prioritySeg");
  if(seg) seg.dataset.active=p;
  requestAnimationFrame(positionSegThumb);
}
function renderSubEditor(){
  const wrap=document.getElementById("subEditList");
  wrap.innerHTML=tempSubs.map((s,i)=>
    '<div class="sub-edit-row"><input type="checkbox" data-subedit-check="'+i+'" '+(s.done?"checked":"")+' aria-label="Subtask done">'
    +'<input type="text" class="subtxt'+(s.done?" subtxt-done":"")+'" data-subedit-text="'+i+'" value="'+esc(s.text)+'" aria-label="Subtask text">'
    +'<button type="button" class="sub-del" data-action="subtask-del" data-idx="'+i+'" aria-label="Remove subtask">✕</button></div>'
  ).join("");
  wrap.querySelectorAll("[data-subedit-text]").forEach(inp=>{
    inp.addEventListener("input",()=>{ tempSubs[+inp.dataset.subeditText].text=inp.value; });
  });
  wrap.querySelectorAll("[data-subedit-check]").forEach(inp=>{
    inp.addEventListener("change",()=>{
      tempSubs[+inp.dataset.subeditCheck].done=inp.checked;
      const tx=document.querySelector('[data-subedit-text="'+inp.dataset.subeditCheck+'"]');
      if(tx) tx.classList.toggle("subtxt-done", inp.checked);
    });
  });
  const badge=document.getElementById("subtaskCountBadge");
  if(badge){ const n=tempSubs.length; badge.textContent=n+" step"+(n===1?"":"s"); badge.style.display=n? "":"none"; }
}
function openTaskModal(id,presetDue){
  editingTaskId=id||null;
  const t=id? DB.tasks.find(x=>x.id===id):null;
  document.getElementById("taskModalTitle").textContent=t? "Edit task":"New task";
  document.getElementById("taskSaveBtn").innerHTML=(t? "Save changes":"Create task")+SVG_CHECK;
  document.getElementById("tTitle").value=t?t.title:"";
  { const st=document.getElementById("titleStatus"); if(st) st.style.opacity=t&&t.title.trim()? "1":"0"; }
  document.getElementById("tNotes").value=t?(t.notes||""):"";
  document.getElementById("tDue").value=t?(t.due||""):(presetDue||"");
  document.getElementById("tRemind").value=t?(t.remindAt||""):"";
  document.getElementById("tTag").value=t?(t.tag||""):"";
  document.getElementById("tEst").value=t&&(t.estMin)?t.estMin:"";
  document.getElementById("tRecurrence").value=t?(t.recurrence||""):"";
  document.getElementById("taskDeleteBtn").style.display=t?"":"none";
  { const row=document.getElementById("taskDeleteRow"); if(row) row.style.display=t?"":"none"; }
  setPriorityUI(t&&t.priority&&t.priority!=="normal"? t.priority : "med");
  tempSubs=t? JSON.parse(JSON.stringify(t.subtasks||[])):[];
  renderSubEditor();
  syncDueChips();
  syncEstChips();
  syncRemindPills();
  syncRepeatPills();
  renderTagChips();
  /* tag chips rendered by renderTagChips() above */
  openModal("taskModal");
  requestAnimationFrame(positionSegThumb);
  setTimeout(()=>document.getElementById("tTitle").focus(),60);
}

/* ---------------- forms ---------------- */
function bindForms(){
  document.querySelectorAll('input[name="freqType"]').forEach(r=>r.addEventListener("change",updateFreqUI));

  document.getElementById("habitForm").addEventListener("submit",e=>{
    e.preventDefault();
    const nameEl=document.getElementById("hName");
    const name=nameEl.value.trim();
    if(!name){ nameEl.classList.add("err"); nameEl.focus(); toast("Give your habit a name first."); return; }
    nameEl.classList.remove("err");
    const ft=document.querySelector('input[name="freqType"]:checked')?.value||"daily";
    const data={
      name,
      target:clamp(parseInt(document.getElementById("hTarget").value||"1",10)||1,1,999),
      unit:document.getElementById("hUnit").value.trim(),
      note:document.getElementById("hNote").value.trim(),
      icon:pickIcon, color:pickColor, freqType:ft,
      days:[...document.querySelectorAll(".wd-check:checked")].map(x=>+x.value),
      timesPerWeek:clamp(parseInt(document.getElementById("hWeeklyCount").value||"3",10)||3,1,7),
      interval:clamp(parseInt(document.getElementById("hInterval").value||"2",10)||2,2,30),
    };
    if(ft==="weekdays" && !data.days.length) data.days=[1,2,3,4,5];
    if(editingHabitId){
      const h=DB.habits.find(x=>x.id===editingHabitId);
      if(h) Object.assign(h,data);
      toast("Habit updated.");
    }else{
      DB.habits.unshift({id:uid(),log:{},archived:false,created:Date.now(),createdDate:todayStr(),...data});
      toast("★ Habit created — check it in today to start your streak.");
    }
    save(); closeModal("habitModal"); renderAll();
  });

  document.getElementById("taskForm").addEventListener("submit",e=>{
    e.preventDefault();
    const titleEl=document.getElementById("tTitle");
    const title=titleEl.value.trim();
    if(!title){ titleEl.classList.add("err"); titleEl.focus(); toast("Give your task a title first."); return; }
    titleEl.classList.remove("err");
    const data={
      title,
      notes:document.getElementById("tNotes").value.trim(),
      due:document.getElementById("tDue").value||null,
      remindAt:document.getElementById("tRemind").value||null,
      priority:tempPriority,
      tag:document.getElementById("tTag").value.trim(),
      estMin:clamp(parseInt(document.getElementById("tEst").value||"0",10)||0,0,10000),
      recurrence:document.getElementById("tRecurrence").value||"",
      subtasks:tempSubs.filter(s=>s.text.trim()).map(s=>({id:s.id||uid(),text:s.text.trim(),done:!!s.done})),
    };
    if(editingTaskId){
      const t=DB.tasks.find(x=>x.id===editingTaskId);
      if(t) Object.assign(t,data);
      toast("Task updated.");
    }else{
      DB.tasks.unshift({id:uid(),done:false,completedOn:null,spawnedId:null,actualMin:0,created:Date.now(),...data});
      toast("Task added.");
    }
    save(); if(data.remindAt) ensureNotifyPermission(); closeModal("taskModal"); renderAll();
  });

  const addSub=()=>{
    const inp=document.getElementById("subInput");
    // commit any in-progress edits first
    tempSubs.forEach((s,i)=>{
      const tx=document.querySelector('[data-subedit-text="'+i+'"]');
      if(tx) s.text=tx.value;
    });
    const v=inp.value.trim(); if(!v) return;
    tempSubs.push({id:uid(),text:v,done:false});
    inp.value=""; renderSubEditor();
    const rows=document.querySelectorAll("[data-subedit-text]");
    if(rows.length) rows[rows.length-1].focus();
  };
  document.getElementById("subInput").addEventListener("keydown",e=>{
    if(e.key==="Enter"){ e.preventDefault(); addSub(); }
  });
  document.getElementById("subInput").dataset.bound="1";
  document.getElementById("tDue").addEventListener("change",syncDueChips);
  document.getElementById("tEst").addEventListener("input",syncEstChips);
  const tTitleEl=document.getElementById("tTitle");
  if(tTitleEl) tTitleEl.addEventListener("input",()=>{
    const st=document.getElementById("titleStatus");
    if(st) st.style.opacity=tTitleEl.value.trim()? "1":"0";
  });
  const cti=document.getElementById("customTagInput");
  if(cti) cti.addEventListener("keydown",e=>{
    if(e.key!=="Enter") return;
    e.preventDefault();
    const val=cti.value.trim(); if(!val) return;
    DB.customTags=DB.customTags||[];
    if(!TAG_PRESETS.some(t=>t.name===val) && !DB.customTags.some(t=>t.name===val)){
      const palette=["#a78bfa","#f472b6","#f59e0b","#34d399","#38bdf8","#fb7185"];
      DB.customTags.push({name:val,color:palette[DB.customTags.length%palette.length]});
    }
    DB.hiddenTags=(DB.hiddenTags||[]).filter(n=>n!==val);
    save();
    setTagValue(val);
    cti.value="";
  });
  const tri=document.getElementById("tRemind");
  if(tri) tri.addEventListener("change",syncRemindPills);
  const tsel=document.getElementById("tRecurrence");
  if(tsel) tsel.addEventListener("change",syncRepeatPills);
  const tfi=document.getElementById("taskForm");
  if(tfi) tfi.addEventListener("keydown",e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){ e.preventDefault(); tfi.requestSubmit(); }
  });
  window._addSub=addSub;

  const quickTodayForm=document.getElementById("quickTodayForm");
  const quickTodayInput=document.getElementById("quickTodayInput");
  const quickAddOptions=document.getElementById("quickAddOptions");
  const tagTrigger=document.getElementById("taskTagTrigger"), tagMenu=document.getElementById("taskTagMenu");
  const priorityTrigger=document.getElementById("taskPriorityTrigger"), priorityMenu=document.getElementById("taskPriorityMenu");
  const tagSearch=document.getElementById("taskTagSearch"), tagListEl=document.getElementById("taskTagList");
  const customTagToggleBtn=document.getElementById("customTagToggleBtn"), customTagCreator=document.getElementById("customTagCreator");
  const customTagPreviewIcon=document.getElementById("customTagPreviewIcon"), customTagNameInput=document.getElementById("customTagName");
  const customTagAddBtn=document.getElementById("customTagAddBtn"), customTagIconSearch=document.getElementById("customTagIconSearch"), customTagIconGrid=document.getElementById("customTagIconGrid");
  const PRIO_LABELS={high:"High",med:"Medium",normal:"Normal",low:"Low"};
  let newTagIcon="sell";
  function renderCustomTagIconGrid(){
    const q=(customTagIconSearch.value||"").trim().toLowerCase();
    const filtered=TASK_ICONS.filter(ic=>!q||ic.label.toLowerCase().includes(q)||ic.id.toLowerCase().includes(q));
    customTagIconGrid.innerHTML=filtered.map(ic=>{
      const active=ic.id===newTagIcon;
      return '<button type="button" data-pick-tag-icon="'+ic.id+'" title="'+esc(ic.label)+'" class="tag-icon-opt'+(active?" sel":"")+'"><span class="material-symbols-outlined" style="font-size:18px">'+ic.id+'</span></button>';
    }).join("");
  }
  function renderTagList(){
    const query=(tagSearch.value||"").trim();
    const q=query.toLowerCase();
    const filtered=getTagObjects().filter(tag=>!q||tag.name.toLowerCase().includes(q));
    if(!filtered.length){
      tagListEl.innerHTML='<p class="tag-list-empty">No tags match "'+esc(query)+'"</p>';
      return;
    }
    tagListEl.innerHTML=filtered.map(tag=>{
      const active=tag.name===quickSelTag;
      return '<div class="tag-opt-row"><button type="button" role="option" aria-selected="'+active+'" data-select-tag="'+esc(tag.name)+'" class="tag-opt'+(active?" sel":"")+'"><span class="tag-opt-l"><span class="tag-opt-tile"><span class="material-symbols-outlined" style="font-size:14px">'+esc(tag.icon)+'</span></span><span class="tag-opt-name">'+esc(tag.name)+'</span></span>'+(active?'<span class="material-symbols-outlined" style="font-size:16px">check</span>':"")+'</button>'+(tag.custom?'<button type="button" data-delete-custom-tag="'+esc(tag.name)+'" aria-label="Remove '+esc(tag.name)+' tag" title="Remove tag" class="tag-del-btn"><span class="material-symbols-outlined" style="font-size:15px">close</span></button>':"")+'</div>';
    }).join("");
  }
  function renderQuickSelectors(){
    const activeTagObj=quickSelTag? getTagObj(quickSelTag) : null;
    const tagIconEl=document.getElementById("taskTagTriggerIcon");
    if(tagIconEl) tagIconEl.textContent=activeTagObj? activeTagObj.icon : "sell";
    document.getElementById("taskTagTriggerLabel").textContent=activeTagObj? activeTagObj.name : "Tag";
    document.getElementById("taskPriorityTriggerIcon").innerHTML=priorityIconSvg(quickSelPriority);
    document.getElementById("taskPriorityTriggerLabel").textContent=quickSelPriority==="normal"?"Priority":PRIO_LABELS[quickSelPriority];
    renderTagList();
    priorityMenu.innerHTML=["high","med","normal","low"].map(pv=>{
      const active=pv===quickSelPriority;
      return '<button type="button" role="option" aria-selected="'+active+'" data-select-priority="'+pv+'" class="quick-menu-opt'+(active?" sel":"")+'"><span class="quick-menu-opt-l"><span class="quick-menu-tile">'+priorityIconSvg(pv)+'</span><span>'+PRIO_LABELS[pv]+'</span></span>'+(active?'<span class="material-symbols-outlined" style="font-size:16px">check</span>':"")+'</button>';
    }).join("");
    if(customTagPreviewIcon) customTagPreviewIcon.textContent=newTagIcon;
    renderCustomTagIconGrid();
  }
  function closeQuickMenus(){
    if(tagMenu){ tagMenu.classList.remove("open"); tagTrigger.setAttribute("aria-expanded","false"); }
    if(priorityMenu){ priorityMenu.classList.remove("open"); priorityTrigger.setAttribute("aria-expanded","false"); }
  }
  tagTrigger.addEventListener("click",e=>{
    e.stopPropagation();
    const isOpen=tagMenu.classList.contains("open");
    closeQuickMenus();
    if(isOpen) return;
    if(typeof closeTopMenus==="function") closeTopMenus("tag");
    tagMenu.classList.add("open");
    tagTrigger.setAttribute("aria-expanded","true");
    tagSearch.focus();
  });
  tagSearch.addEventListener("input",()=>renderTagList());
  priorityTrigger.addEventListener("click",e=>{
    e.stopPropagation();
    const isOpen=priorityMenu.classList.contains("open");
    closeQuickMenus();
    if(isOpen) return;
    if(typeof closeTopMenus==="function") closeTopMenus("priority");
    priorityMenu.classList.add("open");
    priorityTrigger.setAttribute("aria-expanded","true");
  });
  customTagToggleBtn.addEventListener("click",e=>{
    e.stopPropagation();
    const opening=!customTagCreator.classList.contains("open");
    customTagCreator.classList.toggle("open",opening);
    if(opening) customTagNameInput.focus();
  });
  customTagIconSearch.addEventListener("input",()=>renderCustomTagIconGrid());
  customTagIconGrid.addEventListener("click",e=>{
    e.stopPropagation();
    const opt=e.target.closest("button[data-pick-tag-icon]"); if(!opt) return;
    newTagIcon=opt.dataset.pickTagIcon;
    if(customTagPreviewIcon) customTagPreviewIcon.textContent=newTagIcon;
    renderCustomTagIconGrid();
  });
  function createCustomTag(){
    const name=customTagNameInput.value.trim();
    if(!name){ customTagNameInput.focus(); return; }
    const existing=getTagObjects().find(t=>t.name.toLowerCase()===name.toLowerCase());
    if(existing){
      quickSelTag=existing.name;
    } else {
      const customs=loadFileCustomTags();
      customs.push({name,icon:newTagIcon||"sell"});
      saveFileCustomTags(customs);
      if(!DB.customTags.includes(name)){ DB.customTags.push(name); save(); }
      quickSelTag=name;
    }
    customTagNameInput.value="";
    customTagIconSearch.value="";
    newTagIcon="sell";
    customTagCreator.classList.remove("open");
    renderQuickSelectors();
    closeQuickMenus();
  }
  customTagAddBtn.addEventListener("click",e=>{ e.stopPropagation(); createCustomTag(); });
  customTagNameInput.addEventListener("keydown",e=>{
    if(e.key==="Enter"){ e.preventDefault(); e.stopPropagation(); createCustomTag(); }
  });
  tagListEl.addEventListener("click",e=>{
    e.stopPropagation();
    const delBtn=e.target.closest("button[data-delete-custom-tag]");
    if(delBtn){
      const delName=delBtn.dataset.deleteCustomTag;
      saveFileCustomTags(loadFileCustomTags().filter(t=>t.name!==delName));
      DB.customTags=DB.customTags.filter(n=>n!==delName);
      if(quickSelTag===delName) quickSelTag=null;
      save();
      renderQuickSelectors();
      return;
    }
    const opt=e.target.closest("button[data-select-tag]");
    if(!opt) return;
    quickSelTag=opt.dataset.selectTag;
    renderQuickSelectors();
    closeQuickMenus();
  });
  priorityMenu.addEventListener("click",e=>{
    const opt=e.target.closest("button[data-select-priority]"); if(!opt) return;
    quickSelPriority=opt.dataset.selectPriority;
    renderQuickSelectors(); closeQuickMenus();
  });
  quickTodayInput.addEventListener("focus",()=>quickAddOptions.classList.add("show"));
  document.addEventListener("click",e=>{
    if(!tagMenu.contains(e.target)&&!tagTrigger.contains(e.target)&&!priorityMenu.contains(e.target)&&!priorityTrigger.contains(e.target)) closeQuickMenus();
    const ftm=document.getElementById("focusTaskMenu"), ftb=document.getElementById("focusTaskTrigger");
    if(ftm&&ftb&&!ftm.contains(e.target)&&!ftb.contains(e.target)) closeFocusTaskMenu();
    const pomoMenuEl=document.getElementById("miniPomoIntervalMenu"), pomoBtnEl=document.getElementById("miniPomoCycles");
    if(pomoMenuEl&&pomoBtnEl&&!pomoMenuEl.contains(e.target)&&!pomoBtnEl.contains(e.target)) closePomoIntervalMenu();
    const scPop=document.getElementById("shortcutsPop"), scTrg=document.getElementById("shortcutsTrigger");
    if(scPop&&scTrg&&!scPop.contains(e.target)&&!scTrg.contains(e.target)){ scPop.classList.remove("open"); scTrg.setAttribute("aria-expanded","false"); }
    if(!quickTodayForm.contains(e.target)&&!quickTodayInput.value.trim()) quickAddOptions.classList.remove("show");
  });
  quickTodayForm.addEventListener("submit",e=>{
    e.preventDefault();
    const v=quickTodayInput.value.trim(); if(!v) return;
    const tagObj=getTagObj(quickSelTag||"Today");
    DB.tasks.unshift({id:uid(),title:v,notes:"",due:CURSOR,priority:quickSelPriority,tag:tagObj.name,icon:tagObj.icon,estMin:0,recurrence:"",subtasks:[],done:false,completedOn:null,spawnedId:null,actualMin:0,created:Date.now()});
    quickTodayInput.value=""; quickAddOptions.classList.remove("show"); closeQuickMenus(); save(); renderAll(); renderQuickSelectors(); toast("Task added for "+fmtDay(CURSOR)+".");
  });
  renderQuickSelectors();
  document.getElementById("quickTaskForm").addEventListener("submit",e=>{
    e.preventDefault();
    const inp=document.getElementById("quickTaskInput");
    const v=inp.value.trim(); if(!v) return;
    DB.tasks.unshift({id:uid(),title:v,notes:"",due:todayStr(),priority:"med",tag:"",estMin:0,recurrence:"",subtasks:[],done:false,completedOn:null,spawnedId:null,actualMin:0,created:Date.now()});
    inp.value=""; save(); renderAll(); toast("Task added for today.");
  });
  document.getElementById("taskSearch").addEventListener("input",e=>{
    taskSearch=e.target.value.trim(); renderTasks();
  });

  document.getElementById("habitDeleteBtn").addEventListener("click",()=>{
    if(!editingHabitId) return;
    const h=DB.habits.find(x=>x.id===editingHabitId);
    if(!confirm('Delete the habit "'+(h?h.name:"")+'" and its entire history? This cannot be undone.')) return;
    DB.habits=DB.habits.filter(x=>x.id!==editingHabitId);
    save(); closeModal("habitModal"); renderAll(); toast("Habit deleted.");
  });
  document.getElementById("taskDeleteBtn").addEventListener("click",()=>{
    if(!editingTaskId) return;
    const t=DB.tasks.find(x=>x.id===editingTaskId);
    if(!confirm('Delete the task "'+(t?t.title:"")+'"? This cannot be undone.')) return;
    DB.tasks=DB.tasks.filter(x=>x.id!==editingTaskId);
    save(); closeModal("taskModal"); renderAll(); toast("Task deleted.");
  });

  document.querySelectorAll(".modal-overlay").forEach(ov=>{
    ov.addEventListener("click",e=>{ if(e.target===ov) closeAllModals(); });
  });

  const imp=document.getElementById("importFile");
  imp.addEventListener("change",()=>{
    const f=imp.files&&imp.files[0]; imp.value="";
    if(!f) return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const data=JSON.parse(reader.result);
        if(!data||!Array.isArray(data.habits)||!Array.isArray(data.tasks)) throw new Error("bad format");
        if(!confirm("Import this backup? It will replace everything currently stored in Momentum on this device.")) return;
        DB={...emptyDB(),...data,version:1};
        save(); applyTheme(); syncReminderUI(); renderAll();
        toast("✅ Backup imported.");
      }catch(err){ toast("⚠️ That file isn't a valid Momentum backup."); }
    };
    reader.readAsText(f);
  });

  document.getElementById("testNotifyBtn")?.addEventListener("click",async()=>{
    const ok=await ensureNotifyPermission();
    if(!ok){ toast("Allow notifications for this site first, then tap again."); return; }
    const sent=await notifyUser("Momentum test", "Notifications work on this device. ✓", "momentum-test", false);
    toast(sent? "Test notification sent — check your notification shade." : "Couldn't send — allow notifications in site settings.");
  });
  // Theme is chosen via the swatch tiles / sidebar dots (see "theme-pick" action).
  document.getElementById("reminderEnabled").addEventListener("change",async e=>{
    DB.reminder.enabled=e.target.checked;
    if(e.target.checked && "Notification" in window && Notification.permission==="default"){
      const p=await Notification.requestPermission();
      if(p!=="granted"){ DB.reminder.enabled=false; e.target.checked=false; toast("Notifications were not allowed — reminders won't fire."); save(); return; }
    }
    save(); toast(e.target.checked? "Daily reminder on at "+DB.reminder.time : "Daily reminder off.");
  });
  { const dnInput=document.getElementById("displayNameInput");
    if(dnInput){
      dnInput.value=getDisplayName();
      let dnT=null;
      dnInput.addEventListener("input",()=>{
        const val=dnInput.value.trim();
        try{
          if(val) localStorage.setItem("momentum_display_name",val);
          else localStorage.removeItem("momentum_display_name");
        }catch(err){}
        renderToday();
        clearTimeout(dnT); dnT=setTimeout(showSavedSettings,350);
      });
    } }
  function syncWeekStartUI(){
    document.querySelectorAll(".week-start-btn").forEach(b=>{
      const on=b.dataset.weekStart===DB.weekStart;
      b.classList.toggle("sel",on);
      b.setAttribute("aria-selected",String(on));
    });
  }
  syncWeekStartUI();
  document.querySelectorAll(".week-start-btn").forEach(btn=>{
    btn.addEventListener("click",()=>{
      DB.weekStart=btn.dataset.weekStart==="Sunday"?"Sunday":"Monday";
      save(); syncWeekStartUI(); showSavedSettings(); renderAll();
    });
  });
  const dayResetToggle=document.getElementById("dayResetToggle");
  const dayResetTimeInput=document.getElementById("dayResetTime");
  const dayResetBadge=document.getElementById("dayResetBadge");
  function renderDayResetUI(){
    if(!dayResetToggle) return;
    dayResetToggle.setAttribute("aria-checked",String(dayResetEnabled));
    if(dayResetTimeInput) dayResetTimeInput.value=dayResetTimeStr;
    if(dayResetEnabled){
      if(dayResetTimeInput) dayResetTimeInput.style.display="";
      if(dayResetBadge) dayResetBadge.style.display="none";
    } else {
      if(dayResetTimeInput) dayResetTimeInput.style.display="none";
      if(dayResetBadge) dayResetBadge.style.display="";
    }
  }
  function refreshCursorForToday(){
    const nt=todayStr();
    if(nt!==CURSOR){ CURSOR=nt; CAL_SELECTED=nt; CAL_MONTH=nt.slice(0,7)+"-01"; }
  }
  if(dayResetToggle){
    dayResetToggle.addEventListener("click",()=>{
      dayResetEnabled=!dayResetEnabled;
      if(!dayResetEnabled){ dayResetTimeStr="00:00"; if(dayResetTimeInput) dayResetTimeInput.value="00:00"; }
      try{
        localStorage.setItem("momentum_day_reset_custom_enabled",String(dayResetEnabled));
        localStorage.setItem("momentum_day_reset_time",dayResetTimeStr);
      }catch(err){}
      renderDayResetUI(); refreshCursorForToday(); showSavedSettings(); renderAll();
    });
  }
  if(dayResetTimeInput){
    dayResetTimeInput.addEventListener("change",()=>{
      dayResetTimeStr=dayResetTimeInput.value||"00:00";
      try{ localStorage.setItem("momentum_day_reset_time",dayResetTimeStr); }catch(err){}
      refreshCursorForToday(); showSavedSettings(); renderAll();
    });
  }
  renderDayResetUI();
  const themeSwatchesEl=document.getElementById("themeSwatches");
  if(themeSwatchesEl){
    themeSwatchesEl.addEventListener("click",e=>{
      const btn=e.target.closest("button[data-theme-id]"); if(!btn) return;
      DB.theme=btn.dataset.themeId; save(); applyTheme(); showSavedSettings();
    });
  }
  const resetDataBtn=document.getElementById("resetDataBtn");
  if(resetDataBtn){
    let armed=false, armTimer=null;
    const lbl=resetDataBtn.querySelector(".reset-data-label");
    resetDataBtn.addEventListener("click",()=>{
      if(!armed){
        armed=true;
        if(lbl) lbl.textContent="Click again to confirm";
        armTimer=setTimeout(()=>{ armed=false; if(lbl) lbl.textContent="Clear all data"; },3000);
        return;
      }
      clearTimeout(armTimer); armed=false;
      doEraseAllData();
      if(lbl) lbl.textContent="Local data cleared";
      setTimeout(()=>{ if(lbl) lbl.textContent="Clear all data"; },3000);
    });
  }
  document.getElementById("reminderTime").addEventListener("change",e=>{
    DB.reminder.time=e.target.value||"18:00"; DB.reminder.lastSent=""; save();
  });
  [["drumHour","h"],["drumMin","m"]].forEach(([id,kind])=>{
    const el=document.getElementById(id); if(!el) return;
    let scrollTimer=null;
    const settleDrum=()=>{
      const idx=clamp(Math.round(el.scrollTop/DRUM_ROW_H),0, kind==="h"?23:59);
      if(kind==="h" && idx!==drumH){ drumH=idx; onUserDrum(); }
      else if(kind==="m" && idx!==drumM){ drumM=idx; onUserDrum(); }
    };
    el.addEventListener("scroll",()=>{
      clearTimeout(scrollTimer);
      scrollTimer=setTimeout(settleDrum,120);
    },{passive:true});
    el.addEventListener("scrollend",()=>{ clearTimeout(scrollTimer); settleDrum(); });
    let dragging=false, dragStartY=0, dragStartTop=0, dragMoved=false;
    el.addEventListener("pointerdown",e=>{
      dragging=true; dragMoved=false; dragStartY=e.clientY; dragStartTop=el.scrollTop;
      el.style.scrollSnapType="none";
    });
    window.addEventListener("pointermove",e=>{
      if(!dragging) return;
      const dy=e.clientY-dragStartY;
      if(Math.abs(dy)>4) dragMoved=true;
      if(dragMoved) el.scrollTop=dragStartTop-dy;
    });
    window.addEventListener("pointerup",()=>{
      if(!dragging) return;
      dragging=false;
      el.style.scrollSnapType="";
      const idx=clamp(Math.round(el.scrollTop/DRUM_ROW_H),0, kind==="h"?23:59);
      el.scrollTo({top:idx*DRUM_ROW_H,behavior:"smooth"});
      if(dragMoved) window._drumDragSuppress=Date.now();
    });
  });
}
function syncReminderUI(){
  const en=document.getElementById("reminderEnabled"), tm=document.getElementById("reminderTime");
  if(en) en.checked=!!DB.reminder.enabled;
  if(tm) tm.value=DB.reminder.time||"18:00";
}

/* ---------------- focus timer ---------------- */
const RING_C=578.05;
function mmss(sec){
  sec=Math.max(0,Math.round(sec));
  const s=sec%60, m=Math.floor(sec/60)%60, h=Math.floor(sec/3600);
  return pad2(h)+":"+pad2(m)+":"+pad2(s);
}
function mmssShort(sec){
  sec=Math.max(0,Math.round(sec));
  return pad2(Math.floor(sec/3600))+":"+pad2(Math.floor(sec/60)%60)+":"+pad2(sec%60);
}
function timerRemaining(){
  const t=DB.timer; if(!t) return (DB.focusDur||25)*60;
  if(t.paused) return t.remainingSec||0;
  return Math.max(0,Math.round((t.endAt-Date.now())/1000));
}
function renderFocusOptions(){
  const sel=document.getElementById("focusSelect"); if(!sel) return;
  const prev=DB.timer? timerKindKey(DB.timer): sel.value;
  const today=todayStr();
  const taskOpts=DB.tasks.filter(t=>!t.done).sort(sortTasks).map(t=>'<option value="task:'+t.id+'">'+esc(t.title)+"</option>").join("");
  const habitOpts=activeHabits().map(h=>'<option value="habit:'+h.id+'">'+esc(h.icon||"⭐")+" "+esc(h.name)+"</option>").join("");
  sel.innerHTML='<option value="">Personal focus (no link)</option>'
    +(taskOpts?'<optgroup label="Tasks">'+taskOpts+"</optgroup>":"")
    +(habitOpts?'<optgroup label="Habits">'+habitOpts+"</optgroup>":"");
  if(prev && [...sel.options].some(o=>o.value===prev)) sel.value=prev;
  document.querySelectorAll("#focusDurs .chip,.mini-preset").forEach(c=>{
    c.classList.toggle("active",+c.dataset.min===(DB.focusDur||25));
  });
  syncDrums();
}
function timerKindKey(t){ return t.kind? t.kind+":"+t.id : ""; }
function focusLabelText(){
  const t=DB.timer;
  if(t&&t.label) return t.label;
  if(pendingFocusLabel) return pendingFocusLabel;
  return "Pick something to focus on";
}
function focusRootEl(){ return document.getElementById("focusRoot"); }
function focusIsOpen(){ const r=focusRootEl(); return !!(r&&r.classList.contains("open")); }
function openFocusPopup(){
  closeThemePopup();
  if(typeof setView==="function") setView("today");
  requestAnimationFrame(()=>{
    syncMiniDrums();
    const card=document.getElementById("todayFocusCard");
    if(card) card.scrollIntoView({behavior:"smooth",block:"center"});
  });
}
function closeFocusPopup(){
  const r=focusRootEl(); if(!r) return;
  r.classList.remove("open");
  const f=document.getElementById("focusFab"); if(f) f.setAttribute("aria-expanded","false");
}
function toggleFocusPopup(){ focusIsOpen()? closeFocusPopup() : openFocusPopup(); }
function parseCustomDuration(str){
  if(!str) return null;
  str=String(str).trim();
  const colon=str.match(/^(\d{1,3}):([0-5]?\d)$/);
  if(colon) return clamp(+colon[1]*60 + +colon[2],1,1439);
  if(/^\d{1,3}$/.test(str)){ const v=+str; return v>=1 && v<=1439 ? v : null; }
  return null;
}
function fmtDurationInput(min){
  min=clamp(Math.round(min)||25,1,1439);
  return min>=60 ? Math.floor(min/60)+":"+pad2(min%60) : String(min);
}
function setFocusDuration(min){
  if(DB.timer){ toast("Pause or reset the timer before changing duration."); return; }
  DB.focusDur=clamp(Math.round(min),1,1439);
  focusJustDone=false;
  saveCurrentModeDuration();
  save();
  syncDrums();
  syncMiniDrums();
  tickFocus(true);
}
const DRUM_ROW_H=44;
let drumH=0, drumM=0;
let miniHr=0, miniMin=25;
let pendingFocusKind=null, pendingFocusId=null, pendingFocusLabel="";
let focusJustDone=false;
function buildMiniDrums(){
  const hrEl=document.getElementById("miniDrumHr"), minEl=document.getElementById("miniDrumMin");
  const mk=(max,kind)=>Array.from({length:max+1},(_,i)=>'<div class="mini-drum-row" role="option" data-action="mini-drum-pick" data-kind="'+kind+'" data-val="'+i+'">'+String(i).padStart(2,"0")+"</div>").join("");
  if(hrEl) hrEl.innerHTML=mk(23,"h");
  if(minEl) minEl.innerHTML=mk(59,"m");
  [["miniDrumHr","h"],["miniDrumMin","m"]].forEach(([id,kind])=>{
    const el=document.getElementById(id); if(!el) return;
    let t=null;
    const settle=()=>{
      const idx=clamp(Math.round(el.scrollTop/40),0, kind==="h"?23:59);
      if(kind==="h" && idx!==miniHr){ miniHr=idx; onMiniDrum(); }
      else if(kind==="m" && idx!==miniMin){ miniMin=idx; onMiniDrum(); }
    };
    el.addEventListener("scroll",()=>{ clearTimeout(t); t=setTimeout(settle,60); },{passive:true});
    el.addEventListener("scrollend",()=>{ clearTimeout(t); settle(); });
  });
  syncMiniDrums();
}
function syncMiniDrums(){
  const totalSec=Math.round((DB.focusDur||25)*60);
  miniHr=clamp(Math.floor(totalSec/3600),0,23);
  miniMin=clamp(Math.floor((totalSec%3600)/60),0,59);
  document.querySelectorAll('#miniDrumHr .mini-drum-row').forEach((el,i)=>el.classList.toggle("sel",i===miniHr));
  document.querySelectorAll('#miniDrumMin .mini-drum-row').forEach((el,i)=>el.classList.toggle("sel",i===miniMin));
  const a=document.getElementById("miniDrumHr"), b=document.getElementById("miniDrumMin");
  if(a) a.scrollTop=miniHr*40;
  if(b) b.scrollTop=miniMin*40;
}
function onMiniDrum(){
  if(DB.timer){ syncMiniDrums(); return; }
  const total=miniHr*60+miniMin;
  if(total<1){ syncMiniDrums(); return; }
  document.querySelectorAll('#miniDrumHr .mini-drum-row').forEach((el,i)=>el.classList.toggle("sel",i===miniHr));
  document.querySelectorAll('#miniDrumMin .mini-drum-row').forEach((el,i)=>el.classList.toggle("sel",i===miniMin));
  DB.focusDur=total;
  focusJustDone=false;
  saveCurrentModeDuration();
  save(); syncDrums(); tickFocus(true);
}
function buildDrums(){
  const hEl=document.getElementById("drumHour"), mEl=document.getElementById("drumMin");
  if(hEl) hEl.innerHTML='<div class="drum-spacer"></div>'+Array.from({length:24},(_,i)=>'<button type="button" class="drum-row" data-action="drum-pick" data-kind="h" data-val="'+i+'">'+i+"</button>").join("")+'<div class="drum-spacer"></div>';
  if(mEl) mEl.innerHTML='<div class="drum-spacer"></div>'+Array.from({length:60},(_,i)=>'<button type="button" class="drum-row" data-action="drum-pick" data-kind="m" data-val="'+i+'">'+i+"</button>").join("")+'<div class="drum-spacer"></div>';
}
function updateDrumSelection(){
  document.querySelectorAll('#drumHour .drum-row').forEach((el,i)=>el.classList.toggle("sel",i===drumH));
  document.querySelectorAll('#drumMin .drum-row').forEach((el,i)=>el.classList.toggle("sel",i===drumM));
}
function syncDrums(){
  const totalSec=Math.round((DB.focusDur||25)*60);
  drumH=clamp(Math.floor(totalSec/3600),0,23);
  drumM=clamp(Math.floor((totalSec%3600)/60),0,59);
  updateDrumSelection();
  const hc=document.getElementById("drumHour"), mc=document.getElementById("drumMin");
  if(hc) hc.scrollTop=drumH*DRUM_ROW_H;
  if(mc) mc.scrollTop=drumM*DRUM_ROW_H;
}
function onUserDrum(){
  if(DB.timer){ syncDrums(); return; }
  const total=drumH*60+drumM;
  if(total<1){ syncDrums(); return; }
  updateDrumSelection();
  if(total!==DB.focusDur){ DB.focusDur=total; saveCurrentModeDuration(); save(); tickFocus(true); }
}
function applyDrums(){
  if(DB.timer){ syncDrums(); return; }
  const total=drumH*60+drumM;
  if(total<1){ syncDrums(); return; }
  if(total!==DB.focusDur) setFocusDuration(total);
}
async function notifyUser(title, body, tag, silent){
  if(!("Notification" in window) || Notification.permission!=="granted") return false;
  const opts={body:body||"", silent:!!silent};
  if(!silent) opts.vibrate=[200,100,200];
  if(tag) opts.tag=tag;
  try{ new Notification(title,opts); return true; }catch(e){ return false; }
}
async function ensureNotifyPermission(){
  if(!("Notification" in window)){
    if(!window._notifWarned){ window._notifWarned=true; toast("Notifications aren't available here — try opening via http://localhost (see README)."); }
    return false;
  }
  if(Notification.permission==="granted") return true;
  if(Notification.permission==="denied"){
    if(!window._notifWarned){ window._notifWarned=true; toast("Notifications are blocked for this page — allow them in your browser's site settings."); }
    return false;
  }
  try{
    const res=await Notification.requestPermission();
    if(res==="denied" && !window._notifWarned){ window._notifWarned=true; toast("Notifications are blocked for this page — allow them in your browser's site settings."); }
    return res==="granted";
  }catch(e){ return false; }
}
function syncNotifyToggle(){
  const sw=document.getElementById("focusNotifyToggle"); if(!sw) return;
  const on=DB.notifyFinish!==false;
  sw.classList.toggle("on",on);
  sw.setAttribute("aria-checked", String(on));
}
function buildTicks(){
  const g=document.getElementById("focusTicks"); if(!g) return;
  let out="";
  for(let i=0;i<36;i++){
    const a=(i/36)*Math.PI*2 - Math.PI/2;
    const major=i%3===0;
    const r1=major?77:80, r2=83;
    out+='<line class="'+(major?"tick-major":"tick-minor")+'" x1="'+(110+Math.cos(a)*r1).toFixed(1)+'" y1="'+(110+Math.sin(a)*r1).toFixed(1)+'" x2="'+(110+Math.cos(a)*r2).toFixed(1)+'" y2="'+(110+Math.sin(a)*r2).toFixed(1)+'"/>';
  }
  g.innerHTML=out;
}
function getPomoIdleCta(){
  const t=DB.timer;
  const rem=t? timerRemaining() : 0;
  const total=t? t.totalSec : Math.round((DB.focusDur||25)*60);
  const mid=!!t&&rem>0&&rem<total;
  if(pomoMode!=="focus"&&!pendingAutoBreak){
    const fr=pomoRemaining.focus;
    return (fr&&fr>0)?"Resume focus":"Start focus";
  }
  if(mid) return pomoMode==="focus"?"Resume focus":"Resume break";
  return POMO_MODES[pomoMode].cta;
}
function updateMiniRunway(){
  const bar=document.getElementById("miniTimerBar"); if(!bar) return;
  const t=DB.timer;
  const pctEl=document.getElementById("miniPctLeft"), dot=document.getElementById("miniStatusDot"), lbl=document.getElementById("miniStatusLabel");
  const running=!!t&&!t.paused;
  if(!t&&focusJustDone){
    bar.style.width="0%"; bar.classList.remove("tertiary");
    if(pctEl) pctEl.textContent="0% left";
    if(dot) dot.classList.remove("pulse");
    if(lbl) lbl.textContent="Session complete";
    return;
  }
  const total=t? t.totalSec : Math.round((DB.focusDur||25)*60);
  const rem=timerRemaining();
  const pct=total>0? clamp(Math.round(rem/total*100),0,100):0;
  bar.style.width=(total>0? clamp(rem/total*100,0,100):0)+"%";
  if(pctEl) pctEl.textContent=pct+"% left";
  const finStretch=rem>0&&pct<=20;
  bar.classList.toggle("tertiary",finStretch);
  if(dot) dot.classList.toggle("pulse",running&&!finStretch);
  if(lbl){
    if(finStretch) lbl.textContent=running? (pomoMode==="focus"?"Final stretch":POMO_MODES[pomoMode].active) : "Almost there";
    else if(running) lbl.textContent=pomoMode==="focus"?"Focusing":POMO_MODES[pomoMode].active;
    else if(t&&rem<total) lbl.textContent="Paused";
    else lbl.textContent=POMO_MODES[pomoMode].ready;
  }
}
function enterApp(key,remember){
  try{
    if(key){
      if(remember===false){ sessionStorage.setItem("momentum_session",key); localStorage.removeItem("momentum_session"); }
      else{ localStorage.setItem("momentum_session",key); sessionStorage.removeItem("momentum_session"); }
    }
  }catch(e){}
  document.body.classList.remove("auth-locked");
  renderAll();
}
function signOut(){
  try{ localStorage.removeItem("momentum_session"); sessionStorage.removeItem("momentum_session"); }catch(e){}
  document.body.classList.add("auth-locked");
  setAuthMode("signin");
  window.scrollTo(0,0);
}
function setAuthMode(mode){
  const err=document.getElementById("signinError"); if(err) err.classList.remove("show");
  const tabs=document.getElementById("authTabs");
  const pIn=document.getElementById("panelSignin"), pUp=document.getElementById("panelSignup"), pRe=document.getElementById("panelReset");
  if(!pIn||!pUp||!pRe) return;
  if(mode==="reset"){
    if(tabs) tabs.style.display="none";
    pIn.classList.remove("open"); pUp.classList.remove("open"); pRe.classList.add("open");
    const conf=document.getElementById("resetConfirmation"); if(conf) conf.classList.remove("show");
    return;
  }
  if(tabs) tabs.style.display="";
  const isSignin=mode==="signin";
  const tIn=document.getElementById("tabSignin"), tUp=document.getElementById("tabSignup");
  if(tIn){ tIn.classList.toggle("sel",isSignin); tIn.setAttribute("aria-selected",String(isSignin)); }
  if(tUp){ tUp.classList.toggle("sel",!isSignin); tUp.setAttribute("aria-selected",String(!isSignin)); }
  pIn.classList.toggle("open",isSignin);
  pUp.classList.toggle("open",!isSignin);
  pRe.classList.remove("open");
}
function renderAuthPreview(){
  const dateEl=document.getElementById("authSnapDate");
  if(dateEl) dateEl.textContent=fmtLong(todayStr());
  const dotsEl=document.getElementById("authConsDots");
  if(dotsEl){
    const ws=weekStart(todayStr());
    let filled=0;
    const dotsHtml=Array.from({length:7},(_,i)=>{
      const ds=addDays(ws,i);
      const dueH=activeHabits().filter(h=>isDue(h,ds));
      const doneH=dueH.filter(h=>isCompleteDay(h,ds));
      const full=dueH.length>0&&doneH.length===dueH.length;
      if(full) filled++;
      return '<span class="auth-cons-dot'+(full?"":" miss")+'"></span>';
    }).join("");
    dotsEl.innerHTML=dotsHtml;
    dotsEl.setAttribute("aria-label",filled+" of 7 days completed this week");
  }
}
function initAuth(){
  const toggle=document.getElementById("previewHabitToggle");
  if(toggle){
    toggle.addEventListener("click",()=>{
      const done=toggle.getAttribute("aria-pressed")==="true";
      const next=!done;
      toggle.setAttribute("aria-pressed",String(next));
      const check=document.getElementById("previewHabitCheck");
      const badge=document.getElementById("previewBadgeText");
      const streak=document.getElementById("previewHabitStreak");
      if(check){
        check.classList.toggle("off",!next);
        check.innerHTML=next? '<span class="material-symbols-outlined" style="font-size:16px">check</span>' : "";
      }
      if(streak) streak.textContent=next? "12d streak" : "11d streak";
      if(badge) badge.textContent=next? "75% complete" : "50% complete";
    });
  }
  const tIn=document.getElementById("tabSignin"), tUp=document.getElementById("tabSignup");
  if(tIn) tIn.addEventListener("click",()=>setAuthMode("signin"));
  if(tUp) tUp.addEventListener("click",()=>setAuthMode("signup"));
  const forgot=document.getElementById("forgotPasswordBtn");
  if(forgot) forgot.addEventListener("click",()=>setAuthMode("reset"));
  const back=document.getElementById("backToSigninBtn");
  if(back) back.addEventListener("click",()=>setAuthMode("signin"));
  document.querySelectorAll("[data-toggle-password]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const input=document.getElementById(btn.getAttribute("data-toggle-password"));
      const icon=btn.querySelector(".material-symbols-outlined");
      if(!input||!icon) return;
      const hidden=input.type==="password";
      input.type=hidden? "text" : "password";
      icon.textContent=hidden? "visibility_off" : "visibility";
      btn.setAttribute("aria-label",hidden? "Hide password" : "Show password");
    });
  });
  const pIn=document.getElementById("panelSignin");
  if(pIn) pIn.addEventListener("submit",e=>{
    e.preventDefault();
    const email=(document.getElementById("signinEmail").value||"").trim();
    const pass=(document.getElementById("signinPassword").value||"").trim();
    const err=document.getElementById("signinError");
    if(!email||!pass){ if(err) err.classList.add("show"); return; }
    if(err) err.classList.remove("show");
    const remember=document.getElementById("rememberDevice")?.checked!==false;
    enterApp(email,remember);
  });
  const pUp=document.getElementById("panelSignup");
  if(pUp) pUp.addEventListener("submit",e=>{
    e.preventDefault();
    const nameEl=document.getElementById("signupName");
    const name=nameEl&&nameEl.value? nameEl.value.trim() : "";
    if(name){ try{ localStorage.setItem("momentum_display_name",name); }catch(err){} }
    const email=(document.getElementById("signupEmail").value||"").trim();
    const pass=(document.getElementById("signupPassword").value||"");
    enterApp(email||"account",true);
  });
  const pRe=document.getElementById("panelReset");
  if(pRe) pRe.addEventListener("submit",e=>{
    e.preventDefault();
    const conf=document.getElementById("resetConfirmation");
    const showConf=()=>{ if(conf) conf.classList.add("show"); };
    showConf();
  });
  document.querySelectorAll(".auth-google").forEach(b=>b.addEventListener("click",()=>enterApp("google",true)));
  const openToday=document.getElementById("openTodayLink");
  if(openToday) openToday.addEventListener("click",()=>enterApp(null,true));
  const signOutBtn=document.getElementById("signOutBtn");
  if(signOutBtn) signOutBtn.addEventListener("click",()=>signOut());
  const installBtn=document.getElementById("installAppBtn");
  if(installBtn) installBtn.addEventListener("click",async()=>{
    const promptEvent=window.__deferredInstall;
    if(!promptEvent) return;
    promptEvent.prompt();
    try{ await promptEvent.userChoice; }catch(e){}
    window.__deferredInstall=null;
    installBtn.style.display="none";
  });
  renderAuthPreview();
}
function tickFocus(force){
  const root=focusRootEl();
  const rem=timerRemaining();
  const total=DB.timer? DB.timer.totalSec : (DB.focusDur||25)*60;
  const t=DB.timer;
  const stTxt=document.getElementById("focusStatusText"), stPill=document.getElementById("focusStatus");
  if(stTxt&&stPill){
    stTxt.textContent = t? (t.paused? "Paused":"Focusing") : (focusJustDone? "Complete":"Ready");
    stPill.className = "status-pill" + (t? (t.paused? " paused":" running") : "");
  }
  const micro=document.getElementById("ringMicroLabel");
  if(micro) micro.textContent = t? "Remaining" : (focusJustDone? "Logged":"Duration");
  const mft=document.getElementById("miniFocusTime"); if(mft) mft.textContent=mmssShort(rem);
  updateMiniRunway();
  updateTodayNavIcon();
  { const salEl2=document.getElementById("greetingSalutation"); if(salEl2&&CURSOR===todayStr()){ const g=greeting(); if(salEl2.textContent!==g) salEl2.textContent=g; const nm2=document.getElementById("greetingName"); if(nm2&&nm2.style.display!=="none"){ const dn=getDisplayName(); if(nm2.textContent!==dn) nm2.textContent=dn; } } }
  const mfl=document.getElementById("miniFocusLabel"); if(mfl) mfl.textContent = t&&!t.paused? "Pause" : getPomoIdleCta();
  const mfi=document.getElementById("miniFocusIcon"); if(mfi) mfi.textContent = t&&!t.paused? "pause" : "play_arrow";
  syncNotifyToggle();
  if(root){
    root.classList.toggle("running",!!t&&!t.paused);
    root.classList.toggle("paused-state",!!t&&t.paused);
  }
  document.querySelectorAll("#focusDurs .chip,.mini-preset").forEach(c=>{
    c.classList.toggle("active",+c.dataset.min===(DB.focusDur||25));
  });
  if(t && !t.paused && rem<=0) finishFocus();
}
const POMO_MODES={
  focus:{hours:0,minutes:25,subtitle:"Deep work session",cta:"Start focus",ready:"Ready to focus",active:"Focusing"},
  short:{hours:0,minutes:5,subtitle:"Short break",cta:"Start break",ready:"Ready for a break",active:"On short break"},
  long:{hours:0,minutes:15,subtitle:"Long break",cta:"Start break",ready:"Ready for a break",active:"On long break"}
};
let pomoMode="focus", pomoRound=1, pomoInterval=4;
try{ const sm=localStorage.getItem("momentum_pomo_mode"); if(sm==="focus"||sm==="short"||sm==="long") pomoMode=sm; }catch(e){}
let pomoRemaining={focus:null,short:null,long:null};
let cycleLocked=false, pendingAutoBreak=false;
let lastTimerKind=null, lastTimerId=null, lastTimerLabel="";
try{
  const savedInterval=Number(localStorage.getItem("momentum_pomo_interval"));
  if(savedInterval>=2&&savedInterval<=6) pomoInterval=savedInterval;
  const savedDurations=JSON.parse(localStorage.getItem("momentum_pomo_durations")||"null");
  if(savedDurations&&typeof savedDurations==="object"){
    ["focus","short","long"].forEach(k=>{
      const e=savedDurations[k];
      if(e&&typeof e==="object"){
        const h=clamp(Math.round(Number(e.hours)||0),0,23), m=clamp(Math.round(Number(e.minutes)||0),0,59);
        if(h>0||m>0){ POMO_MODES[k].hours=h; POMO_MODES[k].minutes=m; }
      }
    });
  } else if(DB.focusDur&&DB.focusDur>0){
    POMO_MODES.focus.hours=clamp(Math.floor(DB.focusDur/60),0,23);
    POMO_MODES.focus.minutes=clamp(Math.round(DB.focusDur%60),0,59);
  }
}catch(e){}
function savePomoDurations(){
  try{ localStorage.setItem("momentum_pomo_durations",JSON.stringify({focus:{hours:POMO_MODES.focus.hours,minutes:POMO_MODES.focus.minutes},short:{hours:POMO_MODES.short.hours,minutes:POMO_MODES.short.minutes},long:{hours:POMO_MODES.long.hours,minutes:POMO_MODES.long.minutes}})); }catch(e){}
}
function saveCurrentModeDuration(){
  if(!POMO_MODES[pomoMode]) return;
  POMO_MODES[pomoMode].hours=clamp(Math.floor((DB.focusDur||25)/60),0,23);
  POMO_MODES[pomoMode].minutes=clamp(Math.round((DB.focusDur||25)%60),0,59);
  pomoRemaining[pomoMode]=null;
  savePomoDurations();
}
function closeShortcutsPop(){ const pp=document.getElementById("shortcutsPop"), bb=document.getElementById("shortcutsTrigger"); if(pp) pp.classList.remove("open"); if(bb) bb.setAttribute("aria-expanded","false"); }
function closeFocusTaskMenu(){ const mm=document.getElementById("focusTaskMenu"), bb=document.getElementById("focusTaskTrigger"); if(mm) mm.classList.remove("open"); if(bb) bb.setAttribute("aria-expanded","false"); }
function closePomoIntervalMenu(){ const mm=document.getElementById("miniPomoIntervalMenu"), bb=document.getElementById("miniPomoCycles"); if(mm) mm.classList.remove("open"); if(bb) bb.setAttribute("aria-expanded","false"); }
function closeTopMenus(except){
  const tm=document.getElementById("taskTagMenu"), tb=document.getElementById("taskTagTrigger");
  const pm=document.getElementById("taskPriorityMenu"), pb=document.getElementById("taskPriorityTrigger");
  if(except!=="tag"&&tm){ tm.classList.remove("open"); if(tb) tb.setAttribute("aria-expanded","false"); }
  if(except!=="priority"&&pm){ pm.classList.remove("open"); if(pb) pb.setAttribute("aria-expanded","false"); }
  if(except!=="focusTask") closeFocusTaskMenu();
  if(except!=="pomo") closePomoIntervalMenu();
  if(except!=="shortcuts") closeShortcutsPop();
}
function updatePomoCycles(){
  if(pomoRound>pomoInterval) pomoRound=pomoInterval;
  if(pomoRound<1) pomoRound=1;
  const lbl=document.getElementById("miniPomoRoundLabel"); if(lbl) lbl.textContent=pomoRound+"/"+pomoInterval;
  const dots=document.getElementById("miniPomoDots");
  if(dots) dots.innerHTML=Array.from({length:pomoInterval},(_,i)=>'<i style="background:'+(i<pomoRound?"var(--accent)":"color-mix(in srgb,var(--line) 60%,transparent)")+'"></i>').join("");
}
function renderPomoIntervalOptions(){
  const wrap=document.getElementById("miniPomoIntervalOptions"); if(!wrap) return;
  wrap.innerHTML=[2,3,4,5,6].map(n=>{
    const active=n===pomoInterval;
    return '<button type="button" role="option" aria-selected="'+active+'" data-pomo-interval="'+n+'" class="pomo-interval-opt'+(active?" sel":"")+'"><span>'+n+' rounds</span>'+(active?'<span class="material-symbols-outlined" style="font-size:15px">check</span>':"")+'</button>';
  }).join("");
}
function updateCycleLockUI(){
  const badge=document.getElementById("miniLockBadge");
  if(badge) badge.classList.toggle("show",cycleLocked);
  const drumbox=document.getElementById("miniDrumbox");
  if(drumbox) drumbox.classList.toggle("locked",cycleLocked);
  const cycBtn=document.getElementById("miniPomoCycles");
  if(cycBtn){
    cycBtn.disabled=cycleLocked;
    cycBtn.classList.toggle("locked",cycleLocked);
    cycBtn.title=cycleLocked? "Finish the current cycle to change settings" : "Set how many focus rounds before a long break";
  }
  document.querySelectorAll(".mini-preset").forEach(b=>{ b.disabled=cycleLocked; });
  if(cycleLocked) closePomoIntervalMenu();
}
function setPomoMode(mode,smooth=true,isAuto=false){
  const next=POMO_MODES[mode]? mode : "focus";
  if(next!==pomoMode){
    const cur=DB.timer;
    if(cur){
      lastTimerKind=cur.kind||null; lastTimerId=cur.id||null; lastTimerLabel=cur.label||"";
      const rem=timerRemaining();
      pomoRemaining[pomoMode]=(rem>0&&rem<cur.totalSec)? rem : null;
    }
    DB.timer=null;
  }
  pomoMode=next;
  try{ localStorage.setItem("momentum_pomo_mode",pomoMode); }catch(e){}
  pendingAutoBreak=Boolean(isAuto&&pomoMode!=="focus");
  const cfg=POMO_MODES[pomoMode];
  document.querySelectorAll(".pomo-mode-btn").forEach(b=>{
    const active=b.dataset.pomoMode===pomoMode;
    b.setAttribute("aria-selected",String(active));
    b.classList.toggle("sel",active);
  });
  const sub=document.getElementById("miniFocusSubtitle"); if(sub) sub.textContent=cfg.subtitle;
  focusJustDone=false;
  DB.focusDur=clamp(cfg.hours*60+cfg.minutes,1,1439);
  const rem=pomoRemaining[pomoMode];
  if(rem&&rem>0&&rem<DB.focusDur*60){
    DB.timer={kind:lastTimerKind,id:lastTimerId,label:lastTimerLabel||pendingFocusLabel||"Personal focus",mode:pomoMode,endAt:Date.now()+rem*1000,totalSec:DB.focusDur*60,paused:true,remainingSec:rem};
  }
  save(); syncMiniDrums(); tickFocus(true);
}
let selectedFocusTaskId=null;
function renderFocusTaskSelector(){
  const labelEl=document.getElementById("focusTaskLabel"), menuEl=document.getElementById("focusTaskMenu");
  if(!menuEl) return;
  if(selectedFocusTaskId===null&&pendingFocusId) selectedFocusTaskId=pendingFocusId;
  const openTasks=DB.tasks.filter(t=>!t.done);
  const activeTask=openTasks.find(t=>t.id===selectedFocusTaskId)||null;
  if(!activeTask) selectedFocusTaskId=null;
  if(labelEl) labelEl.textContent=activeTask? activeTask.title : "Deep work (unlinked)";
  const optHtml=(val,label,active)=>'<button type="button" role="option" aria-selected="'+active+'" data-focus-task="'+esc(val||"")+'" class="quick-menu-opt'+(active?" sel":"")+'"><span>'+esc(label)+'</span>'+(active?'<span class="material-symbols-outlined" style="font-size:16px">check</span>':"")+'</button>';
  menuEl.innerHTML=optHtml("","Deep work (unlinked)",selectedFocusTaskId===null)+openTasks.map(t=>optHtml(t.id,t.title,t.id===selectedFocusTaskId)).join("");
}
let focusSlideIdx=0;
function setFocusSlide(idx){
  focusSlideIdx=(idx+2)%2;
  const s0=document.getElementById("focusSlide0"), s1=document.getElementById("focusSlide1");
  if(s0) s0.classList.toggle("active",focusSlideIdx===0);
  if(s1) s1.classList.toggle("active",focusSlideIdx===1);
  document.querySelectorAll(".focus-slide-tab").forEach(b=>{
    const active=+b.dataset.focusSlide===focusSlideIdx;
    b.setAttribute("aria-selected",String(active)); b.classList.toggle("sel",active);
  });
  document.querySelectorAll(".focus-slide-dot").forEach(d=>{
    d.classList.toggle("active",+d.dataset.focusDot===focusSlideIdx);
  });
}
document.querySelectorAll(".focus-slide-tab").forEach(b=>b.addEventListener("click",()=>setFocusSlide(+b.dataset.focusSlide)));
document.getElementById("focusSlidePrev")?.addEventListener("click",()=>setFocusSlide(focusSlideIdx-1));
document.getElementById("focusSlideNext")?.addEventListener("click",()=>setFocusSlide(focusSlideIdx+1));
document.querySelectorAll(".pomo-mode-btn").forEach(b=>b.addEventListener("click",()=>setPomoMode(b.dataset.pomoMode,true,false)));
document.getElementById("miniPomoCycles")?.addEventListener("click",e=>{
  e.stopPropagation();
  if(cycleLocked) return;
  const menu=document.getElementById("miniPomoIntervalMenu");
  const isOpen=menu.classList.contains("open");
  closeTopMenus("pomo");
  if(isOpen) closePomoIntervalMenu();
  else{ menu.classList.add("open"); e.currentTarget.setAttribute("aria-expanded","true"); }
});
document.getElementById("miniPomoIntervalOptions")?.addEventListener("click",e=>{
  if(cycleLocked) return;
  const opt=e.target.closest("button[data-pomo-interval]"); if(!opt) return;
  const val=Number(opt.dataset.pomoInterval);
  if(val>=2&&val<=6){ pomoInterval=val; try{localStorage.setItem("momentum_pomo_interval",String(pomoInterval));}catch(err){} updatePomoCycles(); renderPomoIntervalOptions(); }
  closePomoIntervalMenu();
});
document.getElementById("focusTaskTrigger")?.addEventListener("click",e=>{
  e.stopPropagation();
  const menu=document.getElementById("focusTaskMenu");
  const isOpen=menu.classList.contains("open");
  closeTopMenus("focusTask");
  if(isOpen) closeFocusTaskMenu();
  else{ menu.classList.add("open"); e.currentTarget.setAttribute("aria-expanded","true"); }
});
document.getElementById("focusTaskMenu")?.addEventListener("click",e=>{
  const opt=e.target.closest("button[data-focus-task]"); if(!opt) return;
  selectedFocusTaskId=opt.dataset.focusTask||null;
  pendingFocusKind=selectedFocusTaskId? "task" : null;
  pendingFocusId=selectedFocusTaskId||null;
  const selTask=DB.tasks.find(t=>t.id===selectedFocusTaskId);
  pendingFocusLabel=selTask? selTask.title : "";
  renderFocusTaskSelector(); closeFocusTaskMenu();
});
document.getElementById("shortcutsTrigger")?.addEventListener("click",e=>{
  e.stopPropagation();
  const pop=document.getElementById("shortcutsPop");
  const isOpen=pop.classList.contains("open");
  closeTopMenus("shortcuts");
  if(isOpen) closeShortcutsPop();
  else{ pop.classList.add("open"); e.currentTarget.setAttribute("aria-expanded","true"); }
});
const FOCUS_LOG_KEY="momentum_focus_log";
let focusLog=[];
try{
  const storedLog=JSON.parse(localStorage.getItem(FOCUS_LOG_KEY)||"null");
  focusLog=Array.isArray(storedLog)? storedLog : [{id:"fl1",label:"Finalize Q4 product roadmap slides",minutes:25,time:"09:30 AM"},{id:"fl2",label:"Deep work (unlinked)",minutes:25,time:"11:15 AM"}];
}catch(e){ focusLog=[{id:"fl1",label:"Finalize Q4 product roadmap slides",minutes:25,time:"09:30 AM"},{id:"fl2",label:"Deep work (unlinked)",minutes:25,time:"11:15 AM"}]; }
function saveFocusLog(){ try{ localStorage.setItem(FOCUS_LOG_KEY,JSON.stringify(focusLog)); }catch(e){} }
function formatFocusDuration(totalMins){
  totalMins=Math.max(0,Math.round(Number(totalMins)||0));
  if(totalMins<60) return totalMins+"m";
  const h=Math.floor(totalMins/60), m=totalMins%60;
  return m===0? h+"h" : h+"h "+m+"m";
}
function renderFocusLog(){
  const listEl=document.getElementById("focusLogList"); if(!listEl) return;
  const count=focusLog.length;
  const totalMins=focusLog.reduce((sum,e)=>sum+(Number(e.minutes)||0),0);
  const cEl=document.getElementById("focusLogCount"); if(cEl) cEl.textContent=count+" "+(count===1?"session":"sessions");
  const tEl=document.getElementById("focusLogTotal"); if(tEl) tEl.textContent=formatFocusDuration(totalMins)+" focused";
  const clearBtn=document.getElementById("focusLogClearBtn"); if(clearBtn) clearBtn.style.display=count? "" : "none";
  if(count===0){
    listEl.innerHTML='<div class="focus-log-empty"><span class="material-symbols-outlined" style="font-size:20px;color:var(--muted)">history</span><p>No focus sessions logged yet. Finish a round above to record it here.</p></div>';
    return;
  }
  listEl.innerHTML=focusLog.map(entry=>'<div class="focus-log-entry"><div class="focus-log-entry-l"><span class="material-symbols-outlined focus-log-check" style="font-variation-settings:\'FILL\' 1">check_circle</span><div style="min-width:0"><span class="focus-log-title">'+esc(entry.label)+'</span><span class="focus-log-time">'+esc(entry.time)+'</span></div></div><span class="focus-log-dur">'+formatFocusDuration(Number(entry.minutes)||0)+'</span></div>').join("");
}
function appendFocusLogEntry(label,minutes){
  const timeStr=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  focusLog.unshift({id:"fl"+Date.now(),label:label||"Deep work (unlinked)",minutes:Math.max(1,Math.round(minutes)),time:timeStr});
  saveFocusLog(); renderFocusLog();
}
document.getElementById("focusLogClearBtn")?.addEventListener("click",()=>{ focusLog=[]; saveFocusLog(); renderFocusLog(); });
updatePomoCycles();
renderPomoIntervalOptions();
updateCycleLockUI();
renderFocusLog();
if(DB.timer){
  if(DB.timer.mode && POMO_MODES[DB.timer.mode]) pomoMode=DB.timer.mode;
  else if(DB.timer.totalSec){
    const tot=DB.timer.totalSec;
    if(tot===(POMO_MODES.short.hours*60+POMO_MODES.short.minutes)*60) pomoMode="short";
    else if(tot===(POMO_MODES.long.hours*60+POMO_MODES.long.minutes)*60) pomoMode="long";
  }
}
setPomoMode(pomoMode,false,false);

function startPauseFocus(){
  if(DB.notifyFinish!==false) ensureNotifyPermission();
  const t=DB.timer;
  if(t){
    if(t.paused){ t.endAt=Date.now()+(t.remainingSec||0)*1000; t.paused=false; if(!t.mode) t.mode=pomoMode; }
    else{ t.remainingSec=Math.max(1,Math.round((t.endAt-Date.now())/1000)); t.paused=true; pomoRemaining[pomoMode]=t.remainingSec; }
    if(!cycleLocked){ cycleLocked=true; updateCycleLockUI(); }
    save(); tickFocus(true); return;
  }
  if(pomoMode!=="focus"&&!pendingAutoBreak){ setPomoMode("focus",true,false); }
  pendingAutoBreak=false;
  if(!cycleLocked){ cycleLocked=true; updateCycleLockUI(); }
  const restored=DB.timer;
  if(restored&&restored.paused){
    restored.endAt=Date.now()+(restored.remainingSec||0)*1000;
    restored.paused=false; if(!restored.mode) restored.mode=pomoMode;
    save(); tickFocus(true); return;
  }
  const kind=pendingFocusKind||"", id=pendingFocusId||null;
  let label=pendingFocusLabel||"Personal focus";
  if(kind==="task"){ const task=DB.tasks.find(x=>x.id===id); if(task) label=task.title; }
  if(kind==="habit"){ const h=DB.habits.find(x=>x.id===id); if(h) label=h.name; }
  const total=Math.round((DB.focusDur||25)*60);
  DB.timer={kind:kind||null,id:id||null,label,mode:pomoMode,startedAt:Date.now(),endAt:Date.now()+total*1000,totalSec:total,paused:false,remainingSec:total};
  focusJustDone=false;
  save(); tickFocus(true);
}
function finishFocus(){
  const t=DB.timer; if(!t) return;
  if(t.mode && POMO_MODES[t.mode]) pomoMode=t.mode;
  const minutes=Math.max(1,Math.round(t.totalSec/60));
  if(pomoMode==="focus") DB.focus.push({id:uid(),date:todayStr(),minutes,kind:t.kind,taskId:t.id,label:t.label,ts:Date.now()});
  let msg=""+minutes+"-minute focus complete for “"+t.label+"”.";
  if(pomoMode==="focus"&&t.kind==="task"){
    const task=DB.tasks.find(x=>x.id===t.id);
    if(task){ task.actualMin=(task.actualMin||0)+minutes; }
  }
  if(pomoMode==="focus"&&t.kind==="habit"){
    const h=DB.habits.find(x=>x.id===t.id);
    if(h && countOn(h,todayStr())<(h.target||1)){
      h.log=h.log||{}; h.log[todayStr()]=countOn(h,todayStr())+1;
      msg+=" Habit checked in once.";
    }
  }
  DB.timer=null; focusJustDone=true; save();
  beep(); if(pomoMode==="focus"){ confettiBurst(); toast(msg); }
  if(pomoMode==="focus"&&DB.notifyFinish!==false && "Notification" in window && Notification.permission==="granted" && (document.hidden || !focusIsOpen())){
    notifyUser("Focus complete", minutes+" minute"+(minutes===1?"":"s")+" logged for "+t.label, "momentum-focus", false);
  }
  if(!focusIsOpen()){
    const fab=document.getElementById("focusFab");
    if(fab){ fab.classList.remove("pulse"); void fab.offsetWidth; fab.classList.add("pulse"); setTimeout(()=>fab.classList.remove("pulse"),2400); }
  }
  renderAll();
  if(pomoMode==="focus"){
    appendFocusLogEntry(t.label, minutes);
    const nextBreak=pomoRound>=pomoInterval? "long" : "short";
    pomoRound=pomoRound>=pomoInterval? 1 : pomoRound+1;
    updatePomoCycles();
    setPomoMode(nextBreak,true,true);
  } else {
    if(pomoMode==="long"){ cycleLocked=false; updateCycleLockUI(); }
    setPomoMode("focus",true,false);
  }
}
function resetFocus(){
  DB.timer=null; focusJustDone=false; pomoRemaining[pomoMode]=null; save(); tickFocus(true);
}
function openFocusFor(kind,id){
  const t=DB.tasks.find(x=>x.id===id), h=DB.habits.find(x=>x.id===id);
  const label= t? t.title : h? h.name : "";
  if(t && t.estMin && t.estMin>0){ DB.focusDur=clamp(t.estMin,5,180); focusJustDone=false; saveCurrentModeDuration(); save(); }
  pendingFocusKind=kind; pendingFocusId=id; pendingFocusLabel=label;
  openFocusPopup();
  tickFocus(true);
  toast("◷ Focus linked to “"+label+"” — press Start when ready.");
}

/* ---------------- sample data ---------------- */
function loadSamples(){
  const today=todayStr();
  const mk=(daysAgo)=>addDays(today,-daysAgo);
  const habits=[];
  const addHabit=(o,logFn)=>{
    const start=mk(o.daysAgo);
    const log={};
    for(let d=o.daysAgo; d>=0; d--){
      const ds=mk(d);
      const v=logFn(d,ds);
      if(v>0) log[ds]=v;
    }
    habits.push({id:uid(),name:o.name,icon:o.icon,color:o.color,target:o.target||1,unit:o.unit||"",note:o.note||"",
      freqType:o.freqType||"daily",days:o.days||[],timesPerWeek:o.timesPerWeek||3,interval:o.interval||2,
      log,archived:false,created:Date.now()-o.daysAgo*86400000,createdDate:start});
  };
  addHabit({name:"Morning workout",icon:"🏃",color:"#10b981",target:1,daysAgo:42,note:"Anything counts — run, lift, swim, cycle."},
    d=> (d<7?1:(d%9===4?0:1)));
  addHabit({name:"Read",icon:"📚",color:"#8b5cf6",target:20,unit:"pages",daysAgo:42,note:"Fiction before phone in the morning."},
    d=> d===0?8:(d<5?20:(d%8===3?10:20)));
  addHabit({name:"Drink water",icon:"💧",color:"#0ea5e9",target:8,unit:"glasses",daysAgo:35},
    d=> d===0?5:(d%7===3?3:8));
  addHabit({name:"Meditate",icon:"🧘",color:"#ec4899",target:1,daysAgo:35,freqType:"weekdays",days:[1,3,5,0],note:"10 minutes is enough."},
    (d,ds)=> [1,3,5,0].includes(dsToDate(ds).getDay()) ? (d%11===5?0:1) : 0);
  addHabit({name:"Strength training",icon:"🏋️",color:"#f97316",target:1,daysAgo:35,freqType:"weekly",timesPerWeek:3,note:"Any 3 days a week."},
    d=> (d%3===1&&d>2)?1:(d===1?1:0));
  addHabit({name:"Plan tomorrow",icon:"✍️",color:"#f59e0b",target:1,daysAgo:21,note:"3 lines in the evening: top priority, first step, done-when."},
    d=> d===0?0:(d%6===2?0:1));

  const tasks=[
    {title:"Plan this week: pick top 3 outcomes",due:today,priority:"high",tag:"Work",estMin:30,recurrence:"",
     subtasks:[{id:uid(),text:"Review calendar & deadlines",done:true},{id:uid(),text:"Pick top 3 outcomes",done:false},{id:uid(),text:"Block focus time",done:false}],notes:"Keep it to one page."},
    {title:"Reply to Alex about the trip",due:mk(1),priority:"med",tag:"Personal",estMin:15,recurrence:"",subtasks:[],notes:"Flights are cheaper before Friday."},
    {title:"Read chapter 4 of Deep Work",due:today,priority:"low",tag:"Learning",estMin:45,recurrence:"",subtasks:[],notes:""},
    {title:"Book dentist appointment",due:mk(-2),priority:"low",tag:"Health",estMin:10,recurrence:"",subtasks:[],notes:"Ask about morning slots."},
    {title:"Prepare Thursday presentation",due:mk(-4),priority:"high",tag:"Work",estMin:120,recurrence:"",
     subtasks:[{id:uid(),text:"Outline slides",done:true},{id:uid(),text:"Build demo",done:false},{id:uid(),text:"Rehearse once out loud",done:false}],notes:""},
    {title:"Buy groceries for the week",due:"",priority:"med",tag:"Home",estMin:40,recurrence:"weekly",subtasks:[],notes:""},
    {title:"Submit expense report",due:mk(1),priority:"med",tag:"Work",estMin:25,recurrence:"",
     subtasks:[],notes:"",done:true,completedOn:today},
    {title:"Water the plants",due:mk(2),priority:"low",tag:"Home",estMin:10,recurrence:"",
     subtasks:[],notes:"",done:true,completedOn:mk(1)},
  ].map(t=>({id:uid(),notes:"",subtasks:[],actualMin:0,spawnedId:null,created:Date.now(),...t,due:t.due||null,completedOn:t.completedOn||null,done:!!t.done}));

  const focus=[
    {id:uid(),date:today,minutes:25,kind:"task",idRef:null,label:"Read chapter 4 of Deep Work",ts:Date.now()},
    {id:uid(),date:mk(1),minutes:50,kind:null,label:"Personal focus",ts:Date.now()-86400000},
    {id:uid(),date:mk(1),minutes:25,kind:null,label:"Personal focus",ts:Date.now()-86000000},
    {id:uid(),date:mk(3),minutes:25,kind:null,label:"Personal focus",ts:Date.now()-3*86400000},
    {id:uid(),date:mk(5),minutes:50,kind:null,label:"Personal focus",ts:Date.now()-5*86400000},
  ].map(f=>({id:f.id,date:f.date,minutes:f.minutes,kind:f.kind,taskId:f.idRef,label:f.label,ts:f.ts}));

  DB.habits=habits; DB.tasks=tasks; DB.focus=focus; DB.sampleData=true;
  save(); renderAll();
  toast("★ Sample data loaded — delete or archive anything that isn't yours (Stats & Data → Erase).");
}

/* ---------------- backup ---------------- */
function doEraseAllData(){
  const theme=DB.theme;
  localStorage.removeItem(LS_KEY);
  DB=emptyDB(); DB.theme=theme; save();
  focusLog=[]; saveFocusLog(); renderFocusLog();
  saveFileCustomTags([]);
  pendingFocusKind=null; pendingFocusId=null; pendingFocusLabel=""; selectedFocusTaskId=null;
  CURSOR=todayStr(); CAL_SELECTED=CURSOR; CAL_MONTH=CURSOR.slice(0,7)+"-01";
  expandedTasks.clear();
  applyTheme(); syncReminderUI(); renderAll();
}
function exportData(){
  const blob=new Blob([JSON.stringify(DB,null,2)],{type:"application/json"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="momentum-backup-"+todayStr()+".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  toast("⬇ Backup downloaded.");
}

/* ---------------- reminders ---------------- */
function checkTaskReminders(){
  const now=Date.now();
  let changed=false;
  DB.tasks.forEach(t=>{
    if(t.done || !t.remindAt || t.notifiedFor===t.remindAt) return;
    const when=new Date(t.remindAt).getTime();
    if(isNaN(when) || now<when) return;
    if(now-when>120000){ t.notifiedFor=t.remindAt; changed=true; return; } // stale: phone server already notified while app was closed
    const body=t.title + (t.due? " · due "+dueLabel(t):"");
    const perm=("Notification" in window)? Notification.permission : "unsupported";
    if(perm==="granted"){
      t.notifiedFor=t.remindAt; changed=true;
      notifyUser("Task reminder", body, "task-"+t.id, false);
    }else if(perm==="denied" || perm==="unsupported"){
      t.notifiedFor=t.remindAt; changed=true;
      toast("Reminder: "+t.title);
    }
    // perm==="default": leave pending — fires once permission is granted
  });
  if(changed) save();
}
function checkReminder(){
  if(!DB.reminder.enabled || !("Notification" in window) || Notification.permission!=="granted") return;
  const now=new Date();
  const hhmm=pad2(now.getHours())+":"+pad2(now.getMinutes());
  const key=todayStr()+" "+DB.reminder.time;
  if(hhmm!==DB.reminder.time || DB.reminder.lastSent===key) return;
  DB.reminder.lastSent=key; save();
  const today=todayStr();
  const left=activeHabits().filter(h=>isDue(h,today)&&!isCompleteDay(h,today));
  const od=DB.tasks.filter(t=>taskBucket(t)==="overdue").length;
  let body="";
  if(left.length) body+=left.length+" habit"+(left.length===1?"":"s")+" left today: "+left.slice(0,3).map(h=>h.name).join(", ")+(left.length>3?"…":"")+".";
  if(od) body+=(body?" ":"")+od+" overdue task"+(od===1?"":"s")+".";
  if(!body) body="All habits done today — Momentum is proud of you. ★";
  notifyUser("Momentum · "+today, body, null, false);
}

/* ---------------- global actions ---------------- */
document.addEventListener("click",e=>{
  if(window._drumDragSuppress && Date.now()-window._drumDragSuppress<120){ window._drumDragSuppress=0; return; }
  const el=e.target.closest("[data-action]");
  // Popup behaviour: clicking anywhere outside the focus popup closes it
  // (except the buttons that (re)open it, which are handled below).
  if(focusIsOpen() && !e.target.closest("#focusRoot")){
    const act=el? el.dataset.action : "";
    if(!["focus-open","task-focus","task-focus-habit"].includes(act)) closeFocusPopup();
  }
  if(themePopIsOpen() && !e.target.closest("#themePopRoot")){
    if(!el || el.dataset.action!=="theme-toggle") closeThemePopup();
  }
  if(!el) return;
  const a=el.dataset.action, id=el.dataset.id;
  const H=hid=>DB.habits.find(h=>h.id===hid);
  const T=tid=>DB.tasks.find(t=>t.id===tid);

  switch(a){
    case "nav": setView(el.dataset.view); break;
    case "theme-pick": DB.theme=el.dataset.themeValue; save(); applyTheme(); closeThemePopup(); toast("Theme \u2014 "+(THEME_NAMES[DB.theme]||DB.theme)); break;
    case "theme-toggle": toggleThemePopup(); break;
    case "day-prev": CURSOR=addDays(CURSOR,-1); CAL_SELECTED=CURSOR; renderToday(); renderCalendar(); break;
    case "day-next": CURSOR=addDays(CURSOR,1); CAL_SELECTED=CURSOR; renderToday(); renderCalendar(); break;
    case "day-today": CURSOR=todayStr(); CAL_SELECTED=CURSOR; CAL_MONTH=CURSOR.slice(0,7)+"-01"; renderToday(); renderCalendar(); break;
    case "open-habit": openHabitModal(id||null); break;
    case "open-task": openTaskModal(id||null, VIEW==="today"||VIEW==="calendar"? CURSOR: ""); break;
    case "close-modal": closeModal(el.dataset.modal); break;
    case "icon-pick": pickIcon=el.dataset.icon; buildPickers(); break;
    case "color-pick": pickColor=el.dataset.color; buildPickers(); break;
    case "priority-pick": setPriorityUI(el.dataset.val); break;
    case "due-pick": {
      const inp=document.getElementById("tDue");
      if(inp){ if(typeof inp.showPicker==="function") inp.showPicker(); else { inp.focus(); inp.click(); } }
      break;
    }
    case "repeat-pick": {
      const sel=document.getElementById("tRecurrence");
      if(sel){ try{ if(typeof sel.showPicker==="function") sel.showPicker(); else { sel.focus(); sel.click(); } }catch(e){ sel.focus(); sel.click(); } }
      break;
    }
    case "tag-delete": {
      const name=el.dataset.tag;
      DB.customTags=(DB.customTags||[]).filter(t=>t.name!==name);
      if(DB.tagColors) delete DB.tagColors[name];
      DB.hiddenTags=DB.hiddenTags||[];
      if(!DB.hiddenTags.includes(name)) DB.hiddenTags.push(name);
      if((document.getElementById("tTag")?.value||"")===name) setTagValue("");
      save(); renderTagChips();
      toast("Tag deleted: "+name);
      break;
    }
    case "tag-color-cycle": {
      const name=el.dataset.tag;
      const palette=["#a78bfa","#f472b6","#f59e0b","#34d399","#38bdf8","#fb7185"];
      const cur=(DB.tagColors||{})[name] || (TAG_PRESETS.find(t=>t.name===name)||{}).color || (DB.customTags||[]).find(t=>t.name===name)?.color || "#38bdf8";
      const next=palette[(palette.indexOf(cur)+1)%palette.length];
      DB.tagColors=DB.tagColors||{}; DB.tagColors[name]=next;
      const def=(DB.customTags||[]).find(t=>t.name===name);
      if(def) def.color=next;
      save(); renderTagChips();
      break;
    }
    case "due-clear": {
      const inp=document.getElementById("tDue");
      if(inp){ inp.value=""; syncDueChips(); }
      break;
    }
    case "est-focus": {
      const inp=document.getElementById("tEst");
      if(inp){ inp.focus(); inp.select(); }
      break;
    }
    case "tag-preset": {
      const cur=document.getElementById("tTag")?.value||"";
      setTagValue(cur===el.dataset.tag? "" : el.dataset.tag);
      break;
    }
    case "remind-pick": {
      const inp=document.getElementById("tRemind");
      if(inp){ try{ if(typeof inp.showPicker==="function") inp.showPicker(); else { inp.focus(); inp.click(); } }catch(e){ inp.focus(); inp.click(); } }
      break;
    }
    case "remind-quick": {
      const inp=document.getElementById("tRemind");
      if(el.dataset.kind==="custom"){
        if(inp){ if(typeof inp.showPicker==="function") inp.showPicker(); else { inp.focus(); inp.click(); } }
        break;
      }
      if(el.dataset.kind==="none") inp.value="";
      else if(el.dataset.kind==="h1") inp.value=toLocalInputValue(new Date(Date.now()+3600000));
      else if(el.dataset.kind==="tomorrow9"){ const d=new Date(); d.setDate(d.getDate()+1); d.setHours(9,0,0,0); inp.value=toLocalInputValue(d); }
      syncRemindPills();
      break;
    }
    case "est-quick": { const inp=document.getElementById("tEst"); inp.value=el.dataset.min; syncEstChips(); break; }
    case "due-quick": {
      const v=el.dataset.days, inp=document.getElementById("tDue");
      if(v==="none") inp.value="";
      else if(v==="nextmon"){ let d=addDays(todayStr(),1); while(dsToDate(d).getDay()!==1) d=addDays(d,1); inp.value=d; }
      else inp.value=addDays(todayStr(),+v);
      syncDueChips();
      break;
    }
    case "subtask-add": if(window._addSub) window._addSub(); break;
    case "subtask-del": {
      const idx=+el.dataset.idx;
      tempSubs.forEach((s,i)=>{ const tx=document.querySelector('[data-subedit-text="'+i+'"]'); if(tx) s.text=tx.value; });
      tempSubs.splice(idx,1); renderSubEditor(); break;
    }
    case "habit-inc": { const h=H(id); if(h){ bumpHabit(h,el.dataset.date||todayStr(),+1); renderAll(); } break; }
    case "habit-dec": { const h=H(id); if(h){ bumpHabit(h,el.dataset.date||todayStr(),-1); renderAll(); } break; }
    case "habit-toggle": {
      const h=H(id); if(!h) break;
      const ds=el.dataset.date||todayStr();
      const done=isCompleteDay(h,ds);
      bumpHabit(h,ds,done? -(countOn(h,ds)) : (h.target||1)-countOn(h,ds));
      renderAll(); break;
    }
    case "habit-archive": { const h=H(id); if(h){ h.archived=true; save(); renderAll(); toast("Archived “"+h.name+"” — history kept, restore anytime."); } break; }
    case "habit-restore": { const h=H(id); if(h){ h.archived=false; save(); renderAll(); toast("Restored “"+h.name+"”."); } break; }
    case "task-toggle": {
      const t=T(id); if(!t) break;
      const was=t.done;
      toggleTask(t); renderAll();
      if(t.done&&!was) toast("✅ Done: "+t.title);
      break;
    }
    case "task-expand":
      expandedTasks.has(id)? expandedTasks.delete(id): expandedTasks.add(id);
      renderTasks(); if(VIEW==="today") renderToday(); if(VIEW==="calendar") renderCalendarDetail();
      break;
    case "subtask-toggle": {
      const t=T(el.dataset.task); if(!t) break;
      const s=(t.subtasks||[]).find(x=>x.id===el.dataset.sub);
      if(s){ s.done=!s.done; save(); renderAll(); }
      break;
    }
    case "task-focus": openFocusFor("task",id); break;
    case "task-focus-habit": openFocusFor("habit",id); break;
    case "filter-task": taskFilter=el.dataset.filter; renderTasks(); break;
    case "tag-filter": taskTag=el.dataset.tag; renderTasks(); break;
    case "clear-completed":
      if(confirm("Remove all completed tasks? Habits and focus history are kept.")){
        DB.tasks=DB.tasks.filter(t=>!t.done); save(); renderAll(); toast("Completed tasks cleared.");
      } break;
    case "cal-prev": { const d=dsToDate(CAL_MONTH); d.setMonth(d.getMonth()-1); CAL_MONTH=dateToDs(d); renderCalendar(); break; }
    case "cal-next": { const d=dsToDate(CAL_MONTH); d.setMonth(d.getMonth()+1); CAL_MONTH=dateToDs(d); renderCalendar(); break; }
    case "cal-today": CAL_MONTH=todayStr().slice(0,7)+"-01"; CAL_SELECTED=todayStr(); CURSOR=todayStr(); renderCalendar(); renderToday(); break;
    case "cal-day": CAL_SELECTED=el.dataset.date; CURSOR=el.dataset.date; renderCalendar(); renderToday(); break;
    case "focus-toggle": toggleFocusPopup(); break;
    case "focus-open": openFocusPopup(); break;
    /* clock display is read-only; custom duration lives in the presets row */
    case "mini-drum-pick": {
      if(el.dataset.kind==="h") miniHr=+el.dataset.val; else miniMin=+el.dataset.val;
      const cont=document.getElementById(el.dataset.kind==="h"? "miniDrumHr":"miniDrumMin");
      if(cont) cont.scrollTo({top:+el.dataset.val*40,behavior:"smooth"});
      onMiniDrum();
      break;
    }
    case "drum-pick":
      if(el.dataset.kind==="h") drumH=+el.dataset.val; else drumM=+el.dataset.val;
      applyDrums();
      break;
    case "focus-notify-toggle": {
      DB.notifyFinish=!(DB.notifyFinish!==false);
      save();
      if(DB.notifyFinish) ensureNotifyPermission();
      syncNotifyToggle();
      toast(DB.notifyFinish? "Notifications on — we'll ping you when the session ends." : "Notifications off");
      break;
    }
    case "quick-priority": {
      quickSelPriority=el.dataset.quickPriority;
      document.querySelectorAll("[data-quick-priority]").forEach(b=>{
        const on=b.dataset.quickPriority===quickSelPriority;
        b.classList.toggle("sel",on);
        b.classList.toggle("sel-high",on&&quickSelPriority==="high");
      });
      break;
    }
    case "quick-tag": {
      quickSelTag=el.dataset.quickTag;
      document.querySelectorAll("[data-quick-tag]").forEach(b=>b.classList.toggle("sel",b.dataset.quickTag===quickSelTag));
      break;
    }
    case "task-cycle-priority": {
      const t=DB.tasks.find(x=>x.id===el.dataset.id);
      if(t){ const order=["high","med","normal","low"]; t.priority=order[(order.indexOf(t.priority)+1)%order.length]; save(); renderAll(); }
      break;
    }
    case "task-cycle-tag": {
      const t=DB.tasks.find(x=>x.id===el.dataset.id);
      if(t){ const objs=getTagObjects(); const cur=objs.findIndex(o=>o.name===t.tag); const nx=objs[(cur+1)%objs.length]; t.tag=nx.name; t.icon=nx.icon; save(); renderAll(); }
      break;
    }
    case "task-delete": {
      DB.tasks=DB.tasks.filter(x=>x.id!==el.dataset.id);
      save(); renderAll();
      break;
    }
    case "sidebar-collapse": {
      const appEl=document.querySelector(".app");
      const collapsed=appEl.classList.toggle("sidebar-collapsed");
      el.setAttribute("aria-label", collapsed?"Expand sidebar":"Collapse sidebar");
      el.title=collapsed?"Expand sidebar":"Collapse sidebar";
      break;
    }
    case "shortcuts-toggle": {
      const pop=document.getElementById("shortcutsPop");
      if(pop){
        const open=pop.classList.toggle("open");
        el.setAttribute("aria-expanded", String(open));
        if(open) closeThemePopup();
      }
      break;
    }
    case "nav-settings": {
      setView("settings");
      break;
    }
    case "week-prev": weekOffset--; selectedWeekDayIdx=null; renderStats(); break;
    case "week-next": weekOffset++; selectedWeekDayIdx=null; renderStats(); break;
    case "chart-mode": {
      chartModeState=el.dataset.mode;
      document.querySelectorAll("[data-action='chart-mode']").forEach(b=>{
        const on=b.dataset.mode===chartModeState;
        b.classList.toggle("sel",on);
        b.setAttribute("aria-selected",String(on));
      });
      renderStats();
      break;
    }
    case "week-day": selectedWeekDayIdx=+el.dataset.idx; renderStats(); break;
    case "export-week-csv": {
      const wsCsv=addDays(weekStart(todayStr()),weekOffset*7);
      const rows=[["Date","Habits done","Habits due","Tasks done","Tasks due","Combined %","Habits %","Tasks %","Focus minutes"]];
      weekDaysData(wsCsv).forEach(d=>{
        const fm=DB.focus.filter(f=>f.date===d.ds).reduce((a,f)=>a+(Number(f.minutes)||0),0);
        rows.push([d.ds,d.hd,d.ht,d.td,d.tt,d.combined,d.habits,d.tasks,fm]);
      });
      const blob=new Blob([rows.map(r=>r.join(",")).join("\n")],{type:"text/csv"});
      const a=document.createElement("a");
      a.href=URL.createObjectURL(blob);
      a.download="momentum-week-"+wsCsv+".csv";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      toast("Week exported as CSV.");
      break;
    }
    case "focus-dur": setFocusDuration(+el.dataset.min); break;
    case "focus-startpause": startPauseFocus(); break;
    case "focus-reset": resetFocus(); toast("Timer reset."); break;
    case "sample-data":
      if(DB.sampleData){ DB.habits=[]; DB.tasks=[]; DB.sampleData=false; save(); renderAll(); toast("Sample data cleared."); break; }
      if((DB.habits.length||DB.tasks.length) && !confirm("Load sample data? This replaces your current habits, tasks and focus history. Export a backup first if you need them.")) break;
      loadSamples(); setView("today"); break;
    case "export-data": exportData(); break;
    case "import-data": document.getElementById("importFile").click(); break;
    case "clear-data":
      if(confirm("Erase ALL Momentum data on this device (habits, tasks, focus history)? Export a backup first if needed. This cannot be undone.")){
        if(confirm("Really erase everything?")) {
          doEraseAllData();
          setView("today");
          toast("Everything erased. Fresh start \u273f");
        }
      } break;
  }
});

document.addEventListener("keydown",e=>{
  const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||"");
  if(e.key==="Escape"){ closeAllModals(); closeFocusPopup(); closeThemePopup(); return; }
  if(typing) return;
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  if(e.key==="/"){ e.preventDefault(); setView("tasks"); setTimeout(()=>document.getElementById("taskSearch").focus(),80); }
  else if(e.key==="t"||e.key==="T"){ CURSOR=todayStr(); CAL_SELECTED=CURSOR; CAL_MONTH=CURSOR.slice(0,7)+"-01"; setView("today"); renderToday(); renderCalendar(); }
  else if(e.key==="n"||e.key==="N"){ openTaskModal(null, VIEW==="today"?CURSOR:""); }
  else if(e.key==="ArrowLeft"){ CURSOR=addDays(CURSOR,-1); CAL_SELECTED=CURSOR; renderToday(); if(VIEW==="calendar") renderCalendar(); }
  else if(e.key==="ArrowRight"){ CURSOR=addDays(CURSOR,1); CAL_SELECTED=CURSOR; renderToday(); if(VIEW==="calendar") renderCalendar(); }
});

/* ---------------- init ---------------- */
function init(){
  initAuth();
  window.addEventListener("beforeinstallprompt",e=>{
    e.preventDefault();
    window.__deferredInstall=e;
    const b=document.getElementById("installAppBtn");
    if(b) b.style.display="";
  });
  window.addEventListener("appinstalled",()=>{
    window.__deferredInstall=null;
    const b=document.getElementById("installAppBtn");
    if(b) b.style.display="none";
  });
  buildWeekdayPills([1,2,3,4,5]);
  buildPickers();
  buildThemePicker();
  buildDrums();
  buildMiniDrums();
  buildTicks();
  bindForms();
  applyTheme();
  syncReminderUI();
  // Focus timer stays hidden behind its floating button until opened (popup).
  closeFocusPopup();
  closeThemePopup();
  // First-load entrance animations for rows/cards; removed shortly after so
  // subsequent re-renders (check-ins, toggles) stay instant.
  document.body.classList.add("initial-anim");
  setTimeout(()=>document.body.classList.remove("initial-anim"),1100);
  renderAll();
  setInterval(()=>{ tickFocus(); checkReminder(); checkTaskReminders(); },400);
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) tickFocus(true); });
  window.addEventListener("focus",()=>{ tickFocus(true); });
  window.addEventListener("pageshow",()=>{ tickFocus(true); });
  document.addEventListener("pagehide",()=>{ try{ localStorage.setItem(LS_KEY, JSON.stringify(DB)); }catch(e){} });
  if(DB.timer && !DB.timer.paused && timerRemaining()<=0) finishFocus();
}
init();
