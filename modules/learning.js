(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CACHE="hub-learning-cache-v1";
const today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const fmt=d=>new Date(d+"T12:00:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
const dateOnly=d=>new Date(d+"T12:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short"});
const delta=(a,b)=>Math.round((Date.parse(a+"T12:00:00Z")-Date.parse(b+"T12:00:00Z"))/86400000);
const shift=(d,n)=>new Date(Date.parse(d+"T12:00:00Z")+n*86400000).toISOString().slice(0,10);
const time=t=>{let [h,m]=t.split(":").map(Number);return (h%12||12)+":"+String(m).padStart(2,"0")+(h<12?" AM":" PM")};
const duration=n=>Math.floor(n/60)+"h "+String(n%60).padStart(2,"0")+"m";
const clamp=(n,max)=>Math.max(0,Math.min(max,Math.round(Number(n)||0)));
const clone=x=>JSON.parse(JSON.stringify(x));
const valid=x=>x?.version===1&&x.course&&Array.isArray(x.sessions)&&Array.isArray(x.assignments)&&x.progress&&typeof x.progress==="object"&&x.sessions.every(s=>s.id&&s.date&&s.start&&s.end&&s.title)&&x.assignments.every(a=>a.id&&a.title);
const bar=(n,den,ok=false)=>'<div class="bar '+(ok?"ok":"")+'" role="progressbar" aria-valuenow="'+clamp(n,den)+'" aria-valuemin="0" aria-valuemax="'+den+'"><span style="width:'+clamp(n/Math.max(den,1)*100,100)+'%"></span></div>';
let data=null,pending={},repo="",range="week",busy=false,again=false,timer=0,draft=null;
function config(){
  try{const c=JSON.parse(localStorage.getItem("ledger-github-config")||"null"),s=JSON.parse(sessionStorage.getItem("hub-github-session")||"null");
    if(!c?.repo||!/^[-\w.]+\/[-\w.]+$/.test(c.repo))return null;
    return {repo:c.repo,token:localStorage.getItem("ledger-github-token")||(s?.repo===c.repo?s.token:null)};
  }catch{return null}
}
const cacheKey=()=>CACHE+":"+repo;
function saveCache(){if(!repo||!data)return;try{localStorage.setItem(cacheKey(),JSON.stringify({data,pending}))}catch{notice("Storage is full; keep this page open and sync.",true)}}
function loadCache(next){repo=next;data=null;pending={};draft=null;try{const c=JSON.parse(localStorage.getItem(cacheKey())||"null");if(valid(c?.data)){data=c.data;pending=c.pending||{};apply(data,pending)}}catch{}}
function notice(msg,error=false){$("notice").textContent=msg;$("notice").classList.toggle("error",error);if(parent!==window)parent.postMessage({hub:true,module:"learning",type:"status",value:msg},location.origin)}
function apply(x,patch){
  const p=x.progress;p.sessionStates??={};p.assignmentStates??={};
  for(const [k,v] of Object.entries(patch)){
    if(k.startsWith("session:")){const id=k.slice(8);if(x.sessions.some(s=>s.id===id))p.sessionStates[id]=!!v}
    else if(k.startsWith("assignment:")){const id=k.slice(11);if(x.assignments.some(a=>a.id===id)&&["todo","submitted","approved","revision"].includes(v))p.assignmentStates[id]=v}
    else if(k==="watchedMinutes")p[k]=clamp(v,x.course.totalMinutes);
    else if(k==="watchedLectures")p[k]=clamp(v,x.course.lectureCount);
    else if(["certificate","refundRequested","refundReceived"].includes(k))p[k]=!!v
  }
  return x
}
function patch(values){Object.assign(pending,values);apply(data,values);saveCache();render();notice("Changes saved on this device. Syncing privately…");clearTimeout(timer);timer=setTimeout(sync,450)}
function render(){
  const content=$("content");
  if(!data){content.hidden=false;content.innerHTML='<section class="panel"><h1>Learning</h1><p class="hint">Your timetable is stored in your private Hub repository, not on this public site.</p><p class="hint">Use Private sync settings in the Hub, then open Learning again.</p><button id="retry" class="sync-button">Retry sync</button></section>';$("retry").onclick=sync;return}
  const oldScroll=$("schedule")?.scrollTop||0,focus=document.activeElement?.id,progressOpen=$("official-progress")?.open||!!draft;
  const {course:c,sessions,assignments,progress:p}=data,day=today();
  const watched=clamp(p.watchedMinutes,c.totalMinutes),lectures=clamp(p.watchedLectures,c.lectureCount),approved=assignments.filter(a=>p.assignmentStates?.[a.id]==="approved").length,submitted=assignments.filter(a=>["submitted","approved","revision"].includes(p.assignmentStates?.[a.id])).length;
  const completed=sessions.filter(s=>p.sessionStates?.[s.id]);
  const mins=t=>{const [h,m]=t.split(":").map(Number);return h*60+m};
  const studyMinutes=completed.reduce((sum,s)=>sum+Math.max(0,mins(s.end)-mins(s.start)),0);
  const done=completed.length,days=delta(c.refundDeadline,day),ready=watched>=c.minimumMinutes&&approved===assignments.length;
  let link="";try{if(new URL(c.url).protocol==="https:")link='<a href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">Open course ↗</a>'}catch{}
  const list=sessions.filter(s=>range==="all"||range==="today"&&s.date===day||range==="week"&&s.date>=day&&s.date<=shift(day,6)||range==="pending"&&s.date<=day&&!p.sessionStates?.[s.id]);
  let timeline="",prev=""; const counts={}; for(const s of list)counts[s.date]=(counts[s.date]||0)+1;
  for(const s of list){
    if(s.date!==prev){if(prev)timeline+="</section>";timeline+='<section class="date-group '+(s.date===day?"today ":"")+(counts[s.date]===1?"single":"")+'"><div class="date-head"><h3>'+esc(fmt(s.date))+'</h3>'+(s.date===day?'<span class="badge">Today</span>':"")+'</div>';prev=s.date}
    const checked=!!p.sessionStates?.[s.id];timeline+='<label class="session '+(checked?"done":"")+'"><input id="session-'+esc(s.id)+'" type="checkbox" data-session="'+esc(s.id)+'" '+(checked?"checked":"")+'><span><span class="time">'+esc(time(s.start)+" – "+time(s.end))+'</span><span class="label">'+esc(s.title)+'</span></span></label>'
  }
  if(prev)timeline+="</section>";else timeline='<p class="empty">No sessions in this view. Select All dates to see your full timetable.</p>';
  const slots=[["today","Today"],["week","Next 7 days"],["pending","Due / overdue"],["all","All dates"]];
  const assignmentRows=assignments.map((a,i)=>{const state=p.assignmentStates?.[a.id]||"todo";return '<div class="assignment"><span class="number">'+String(i+1).padStart(2,"0")+'</span><span><b>'+esc(a.title)+'</b><small>Module '+esc(a.module)+' · '+esc(dateOnly(a.due))+'</small></span><select aria-label="'+esc(a.title+" status")+'" id="assignment-'+esc(a.id)+'" class="'+esc(state)+'" data-assignment="'+esc(a.id)+'">'+[["todo","To do"],["submitted","Submitted"],["approved","Approved"],["revision","Revise"]].map(([v,t])=>'<option value="'+v+'" '+(state===v?"selected":"")+'>'+t+'</option>').join("")+'</select></div>'}).join("");
  const log=draft||{h:Math.floor(watched/60),m:watched%60,l:lectures};
  content.hidden=false;
  content.innerHTML='<div class="hero"><div><h1>'+esc(c.title)+'</h1><p>Target '+esc(dateOnly(c.target))+' · Refund deadline '+esc(dateOnly(c.refundDeadline))+'</p>'+link+'</div><div class="deadline"><strong class="'+(days<0?"overdue":"")+'">'+Math.max(0,days)+'</strong><small>'+ (days<0?"Deadline passed":"days to refund")+'</small></div></div>'+
    '<div class="metrics"><div class="metric"><small>Last dashboard viewing</small><strong>'+Math.round(watched/c.totalMinutes*100)+'%</strong>'+bar(watched,c.totalMinutes,watched>=c.minimumMinutes)+'<div class="fine">'+duration(watched)+' / '+duration(c.totalMinutes)+'</div></div>'+
    '<div class="metric"><small>Assignments approved</small><strong>'+approved+' / '+assignments.length+'</strong>'+bar(approved,assignments.length,approved===assignments.length)+'<div class="fine">'+submitted+' submitted · '+(assignments.length-submitted)+' to submit</div></div>'+
    '<div class="metric"><small>Study time logged</small><strong>'+duration(studyMinutes)+'</strong>'+bar(done,sessions.length,done===sessions.length)+'<div class="fine">'+done+' / '+sessions.length+' sessions checked · planned duration</div></div></div>'+
    '<div class="study-stack"><section class="panel timetable-panel"><div class="section-title"><h2>Timetable</h2><div class="range" aria-label="Timetable view">'+slots.map(([k,t])=>'<button data-range="'+k+'" aria-pressed="'+(range===k)+'">'+t+'</button>').join("")+'</div></div><p class="hint">'+esc(c.note||"")+'</p><div class="schedule '+(range==="all"?"schedule-all":"")+'" id="schedule">'+timeline+'</div></section>'+
    '<section class="panel assignment-panel"><div class="section-title"><h2>Assignments</h2><span class="badge">'+approved+' approved</span></div><div class="assignment-grid">'+assignmentRows+'</div></section>'+
    '<details class="panel official-progress" id="official-progress" '+(progressOpen?"open":"")+'><summary><span><b>Update dashboard figures</b><small>Optional · '+esc(lectures+" of "+c.lectureCount+" lectures")+'</small></span><span class="detail-arrow" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span></summary><p class="hint">Study time above is calculated from checked sessions automatically. Only update these figures when your course dashboard shows different figures.</p><form id="progress-form" class="actions"><label>Hours watched<input id="watch-h" type="number" min="0" max="'+Math.ceil(c.totalMinutes/60)+'" value="'+esc(log.h)+'" required></label><label>Minutes<input id="watch-m" type="number" min="0" max="59" value="'+esc(log.m)+'" required></label><label>Lectures<input id="watch-l" type="number" min="0" max="'+c.lectureCount+'" value="'+esc(log.l)+'" required></label><button class="primary" type="submit">Save</button></form></details>'+
    '<section class="panel refund-panel"><div class="section-title"><h2>Certificate & refund</h2><span class="badge '+(ready?"ready":"")+'">'+(ready?"Ready to check":"In progress")+'</span></div><div class="refund-grid"><div class="linecheck"><span>'+ (watched>=c.minimumMinutes?"✓":"○")+' Watch at least '+esc(duration(c.minimumMinutes))+'</span></div><div class="linecheck"><span>'+(approved===assignments.length?"✓":"○")+' Get every assignment approved</span></div>'+[["certificate","Certificate issued"],["refundRequested","Refund requested"],["refundReceived","Refund received"]].map(([k,t])=>'<label class="linecheck"><input id="'+k+'" type="checkbox" data-milestone="'+k+'" '+(p[k]?"checked":"")+'><span>'+t+'</span></label>').join("")+'</div><p class="hint">Track the confirmed course provider milestones here. Request your refund promptly when eligible.</p></section></div>';
  document.querySelectorAll("[data-range]").forEach(b=>b.onclick=()=>{range=b.dataset.range;render();$("schedule").scrollTop=0;document.querySelector('[data-range="'+range+'"]')?.focus()});
  document.querySelectorAll("[data-session]").forEach(b=>b.onchange=()=>patch({["session:"+b.dataset.session]:b.checked}));
  document.querySelectorAll("[data-assignment]").forEach(b=>b.onchange=()=>patch({["assignment:"+b.dataset.assignment]:b.value}));
  document.querySelectorAll("[data-milestone]").forEach(b=>b.onchange=()=>patch({[b.dataset.milestone]:b.checked}));
  const getDraft=()=>({h:$("watch-h").value,m:$("watch-m").value,l:$("watch-l").value});
  $("progress-form").oninput=()=>draft=getDraft();
  $("progress-form").onsubmit=e=>{e.preventDefault();const d=getDraft(),mins=Number(d.h)*60+Number(d.m);if(mins>c.totalMinutes){notice("Viewing time exceeds the total course duration.",true);return}draft=null;patch({watchedMinutes:mins,watchedLectures:Number(d.l)})};
  $("schedule").scrollTop=oldScroll;if(focus&&document.getElementById(focus))document.getElementById(focus).focus({preventScroll:true})
}
async function sync(){
  if(busy){again=true;return}
  const c=config();if(!c?.repo){if(data){data=null;pending={};repo=""}render();notice("Connect your private Hub repository to load Learning.");return}
  if(c.repo!==repo){loadCache(c.repo);render()}
  if(!c.token){notice("Open Private sync settings to connect. Cached progress stays on this device.",true);return}
  busy=true;
  const startRepo=repo;
  const request=async(path,opt={})=>{const res=await fetch("https://api.github.com"+path,{...opt,cache:"no-store",redirect:"error",headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+c.token,"X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"}});if(!res.ok){const error=new Error("Private sync failed ("+res.status+")");error.status=res.status;throw error}return res.json()};
  try{
    notice("Syncing learning plan…");
    const root="/repos/"+c.repo;
    if((await request(root)).private!==true)throw new Error("Learning requires a private repository.");
    const path=root+"/contents/learning-data.json";
    for(let tries=0;tries<3;tries++){
      const file=await request(path);let raw=file.content;
      if(!raw)raw=(await request(root+"/git/blobs/"+file.sha)).content;
      const remote=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.replace(/\s/g,"")),ch=>ch.charCodeAt(0))));
      if(!valid(remote))throw new Error("The private learning file has an invalid format.");
      if(config()?.repo!==startRepo)throw new Error("Sync account changed. Try again.");
      // Read latest shared file, then patch only the fields explicitly changed on this device.
      const sent={...pending};
      const merged=apply(clone(remote),sent);
      if(Object.keys(sent).length&&JSON.stringify(merged)!==JSON.stringify(remote)){
        const bytes=new TextEncoder().encode(JSON.stringify(merged,null,2));
        let binary="";for(const b of bytes)binary+=String.fromCharCode(b);
        try{await request(path,{method:"PUT",body:JSON.stringify({message:"Update private learning progress",content:btoa(binary),sha:file.sha})})}catch(e){if((e.status===409||e.status===422)&&tries<2)continue;throw e}
      }
      if(config()?.repo!==startRepo)throw new Error("Sync account changed. Try again.");
      for(const [key,value] of Object.entries(sent))if(pending[key]===value)delete pending[key];
      const shown=apply(merged,pending);const changed=JSON.stringify(data)!==JSON.stringify(shown);data=shown;saveCache();if(changed)render();notice(Object.keys(pending).length?"Changes queued for private sync…":"Learning plan synced privately");if(Object.keys(pending).length)again=true;break
    }
  }catch(e){notice(e.status===404?"No learning timetable found in the connected private repository.":e.message+" Your local progress is retained.",true);if(!data)render()}
  finally{busy=false;if(again){again=false;clearTimeout(timer);timer=setTimeout(sync,600)}}
}
window.addEventListener("message",e=>{if(e.origin!==location.origin||e.source!==parent||!e.data?.hub)return;if(e.data.type==="theme")document.body.classList.toggle("hub-dark",e.data.value==="dark");if(e.data.type==="sync"||e.data.type==="show")sync()});
window.addEventListener("focus",sync);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});
const initial=config();if(initial?.repo)loadCache(initial.repo);document.body.classList.toggle("hub-dark",localStorage.getItem("hub-theme")==="dark");render();if(parent!==window)parent.postMessage({hub:true,module:"learning",type:"ready",value:true},location.origin);sync();
})();
