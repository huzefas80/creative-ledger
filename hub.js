'use strict';
const icons={learning:'<path d="M3 5h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H3zM21 5h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6z"/>',home:'<path d="m3 10 9-7 9 7v11H3zM9 21v-8h6v8"/>',work:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V3h8v4M3 12h18M10 12v3h4v-3"/>',reset:'<path d="M3 10a9 9 0 1 1 0 5M3 3v7h7"/><path d="M12 7v5l3 2"/>',tea:'<path d="M4 8h13v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 9h2a3 3 0 0 1 0 6h-2M7 2v3M12 2v3"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',settings:'<path d="m9 3-1 3-3 1v4l-2 1 2 2v4l3 1 1 3h6l1-3 3-1v-4l2-2-2-1V7l-3-1-1-3z"/><circle cx="12" cy="12" r="3"/>',moon:'<path d="M20 14a8 8 0 0 1-10-10A9 9 0 1 0 20 14"/>',bell:'<path d="M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 21h4"/>',sync:'<path d="M3 9a9 9 0 0 1 15-5l3 3M21 2v5h-5M21 15a9 9 0 0 1-15 5l-3-3M3 22v-5h5"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 11h18"/>',wallet:'<path d="M20 8V4H6a3 3 0 0 0 0 6h14v11H6a3 3 0 0 1-3-3V7M16 14h4"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>'};
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[el.dataset.icon]+'</svg>');
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};
let active='overview',theme=localStorage.getItem('hub-theme')||'light';const frames={},queued={},moduleStatuses={};
function renderConnectionStatus(){const labels={work:'Work',tea:'Tea',reset:'Planner',learning:'Learning'};$('connection-status').textContent=active==='overview'?'Your records remain in separate private data files.':labels[active]+': '+(moduleStatuses[active]||'Loading…')}
function post(module,type,value){const frame=ensureFrame(module);if(frame.dataset.ready==='true')frame.contentWindow.postMessage({hub:true,type,value},location.origin);else(queued[module]??=[]).push({hub:true,type,value})}
function ensureFrame(module){if(frames[module])return frames[module];const frame=document.createElement('iframe');frame.src='modules/'+module+'.html?v='+(module==='tea'?'20270103-tea-status-hidden':module==='reset'?'20270103-planner-tools':'20270103-footer-sync');frame.title={work:'Creative Ledger',reset:'My Planner',tea:'Tea Tracker',learning:'Learning'}[module];frame.dataset.ready='false';frame.hidden=active!==module;frame.allow='notifications';$('modules').append(frame);frames[module]=frame;return frame}
function select(module){if(!['overview','work','reset','tea','learning'].includes(module))module='overview';const changed=active!==module;active=module;$('connection-status').hidden=module==='learning';renderConnectionStatus();location.hash=module;$('overview').hidden=module!=='overview';$('modules').hidden=module==='overview';Object.entries(frames).forEach(([k,f])=>f.hidden=k!==module);if(module!=='overview')ensureFrame(module).hidden=false;if(module==='learning')post('learning','show');$('crumb').textContent={overview:'Overview',work:'Creative Ledger',reset:'My Planner',tea:'Tea Tracker',learning:'Learning'}[module];document.querySelectorAll('.sidebar [data-tab]').forEach(button=>{
  const selected=button.dataset.tab===module;
  button.classList.toggle('active',selected);
  if(selected)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
});$('planner-nav').hidden=module!=='reset';document.body.classList.toggle('has-context',module==='reset');$('workspace-menu').open=false;if(module==='overview')refreshOverview();if(changed){$('modules').scrollTop=0;window.scrollTo(0,0)}}
function setTheme(next){theme=next;document.body.classList.toggle('dark',theme==='dark');localStorage.setItem('hub-theme',theme);$('workspace-theme-label').textContent=theme==='dark'?'Switch to light mode':'Switch to dark mode';$('workspace-theme').querySelector('i').innerHTML='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[theme==='dark'?'sun':'moon']+'</svg>';for(const key of Object.keys(frames))post(key,'theme',theme)}
window.addEventListener('message',event=>{if(event.origin!==location.origin||!event.data?.hub)return;const m=event.data;if(frames[m.module]?.contentWindow!==event.source)return;if(m.type==='ready'){frames[m.module].dataset.ready='true';post(m.module,'theme',theme);for(const msg of queued[m.module]||[])frames[m.module].contentWindow.postMessage(msg,location.origin);queued[m.module]=[]}if(m.type==='status'){if(m.module==='work'&&/synced/i.test(m.value)&&!/not|failed|error/i.test(m.value)){post('reset','sync');post('tea','sync');if(frames.learning)post('learning','sync');refreshOverview()}moduleStatuses[m.module]=String(m.value??'');if(m.module===active)renderConnectionStatus()}if(m.type==='view'&&m.module==='reset')highlightPlanner(m.value);if(m.type==='learning-open'&&m.module==='reset'&&typeof m.value==='string')openLearningSession(m.value);if(m.type==='learning-toggle'&&m.module==='reset'&&typeof m.value?.id==='string'&&typeof m.value.checked==='boolean')post('learning','toggle-session',m.value);if(m.type==='refresh')refreshOverview()});

const plannerViewNames={dashboard:'Today',planner:'To-do list',calendar:'Calendar',habits:'Habits',notes:'Notes',settings:'Settings'};
const plannerViewIcons={dashboard:'sun',planner:'check',calendar:'calendar',habits:'reset',notes:'notes',settings:'settings'};
icons.notes='<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>';
const plannerRoot={dashboard:'dashboard',planner:'planner',inbox:'planner',tasks:'planner',priorities:'planner',calendar:'calendar',upcoming:'calendar',habits:'habits',detox:'habits',history:'habits',analytics:'habits',notes:'notes',journal:'notes',goals:'notes',settings:'settings',health:'health',finance:'finance',reset:'reset'};
const plannerTools={health:'Health',finance:'Finance',reset:'Environment reset'};
const plannerToolIcons={health:'heart',finance:'wallet',reset:'reset'};
icons.heart='<path d="M20.8 8.6c0 4.1-8.8 9.7-8.8 9.7S3.2 12.7 3.2 8.6A4.4 4.4 0 0 1 12 7.8a4.4 4.4 0 0 1 8.8.8Z"/>';
let plannerView='';
function highlightPlanner(key){
  plannerView=key;
  const root=plannerRoot[key]||'planner';
  document.querySelectorAll('[data-planner-view]').forEach(button=>{
    const active=button.dataset.plannerView===root;
    button.classList.toggle('active',active);
    if(active)button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  if(Object.hasOwn(plannerTools,key))$('planner-tools').open=true;
}
const plannerButton=(key,label,legend)=>'<button type="button" data-planner-view="'+key+'"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+icons[legend[key]]+'</svg><span>'+esc(label)+'</span></button>';
$('planner-links').innerHTML=Object.entries(plannerViewNames).map(([key,label])=>plannerButton(key,label,plannerViewIcons)).join('')+'<details id="planner-tools"><summary>More tools<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></summary><div>'+Object.entries(plannerTools).map(([key,label])=>plannerButton(key,label,plannerToolIcons)).join('')+'</div></details>';
highlightPlanner('planner');
document.querySelectorAll('[data-planner-view]').forEach(b=>b.onclick=()=>{select('reset');post('reset','view',b.dataset.plannerView);highlightPlanner(b.dataset.plannerView)});
highlightPlanner(plannerView);
const workspaceMenu=$('workspace-menu');
document.addEventListener('pointerdown',event=>{if(workspaceMenu.open&&!workspaceMenu.contains(event.target))workspaceMenu.open=false});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&workspaceMenu.open){workspaceMenu.open=false;workspaceMenu.querySelector('summary').focus()}});
window.addEventListener('blur',()=>{workspaceMenu.open=false});

function todayId(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function learningTasks(){return window.hubLearningTasks?.()||[]}
function openLearningSession(id){select('learning');$('modules').scrollTop=0;window.scrollTo(0,0);post('learning','focus-session',id)}
function dueTasks(){const reset=read('project-reset-data-v1',{});return[...(reset.tasks||[]),...learningTasks()].filter(t=>t.status!=='done'&&t.date&&t.date<=todayId()).sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99')))}
function previewTasks(due,date){const rows=due.slice(0,3),known=new Set(rows.map(t=>t.id));for(const t of due)if(t.learning&&t.date===date&&!known.has(t.id)){rows.push(t);known.add(t.id)}return rows}
function refreshOverview(){
  const entries=read('graphicstaan-creative-ledger-v1',null);
  const reset=read('project-reset-data-v1',null);
  const ledgerKnown=Array.isArray(entries);
  const plannerKnown=Array.isArray(reset?.habits);
  const date=todayId();
  const learningKnown=learningTasks().length>0;const due=dueTasks();
  const habits=plannerKnown?reset.habits:[];
  const checks=reset?.days?.[date]?.checks||[];
  $('work-count').textContent=ledgerKnown?entries.length.toLocaleString('en-IN'):'—';
  $('work-pending').textContent=ledgerKnown?'₹'+entries.filter(entry=>entry.payment!=='Paid').reduce((sum,entry)=>sum+Number(entry.price||0),0).toLocaleString('en-IN'):'—';
  $('habit-progress').textContent=habits.length?checks.filter(id=>habits.some(habit=>habit.id===id)).length+' / '+habits.length:'—';
  $('task-count').textContent=(plannerKnown||learningKnown)?due.length:'—';
  $('ledger-count-note').textContent=ledgerKnown?'Ledger entries on this device':'Ledger data hasn’t loaded';
  $('ledger-pending-note').textContent=ledgerKnown?'From your local ledger':'Load your ledger to see balances';
  $('habit-count-note').textContent=!plannerKnown?'Open My Planner to load habits':habits.length?'Habits completed today':'No habits set up';
  $('task-count-note').textContent=(plannerKnown||learningKnown)?'Today and carried over':'Open My Planner to load tasks';
  $('bell-count').hidden=!due.length;
  $('bell-count').textContent=due.length;
  $('today-tasks').innerHTML=previewTasks(due,date).map(task=>task.learning?'<button type="button" class="mini-task learning-preview" data-learning-preview="'+esc(task.learningId)+'"><span>'+esc(task.title)+'</span><small>Learning · '+esc(task.time)+'–'+esc(task.end)+'</small></button>':'<div class="mini-task">'+esc(task.title)+'</div>').join('')||((plannerKnown||learningKnown)?'<p>No tasks due today.</p>':'<p>Open My Planner to see your tasks.</p>');
  document.querySelectorAll("[data-learning-preview]").forEach(b=>b.onclick=()=>openLearningSession(b.dataset.learningPreview));
  $('today').textContent=new Date().toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>select(b.dataset.tab));window.addEventListener('hashchange',()=>select(location.hash.slice(1)));
$('workspace-theme').onclick=()=>{setTheme(theme==='light'?'dark':'light');workspaceMenu.open=false;workspaceMenu.querySelector('summary').focus()};
$('theme').onclick=()=>setTheme(theme==='light'?'dark':'light');$('connect').onclick=$('setup-sync').onclick=()=>{select('work');post('work','connect')};$('sync').onclick=()=>{post('work','sync');post('reset','sync');post('tea','sync');if(frames.learning)post('learning','sync')};$('open-planner').onclick=()=>{select('reset');post('reset','planner')};$('bell').onclick=()=>{const due=dueTasks();$('notification-list').innerHTML=due.map(t=>'<div class="alert-item"><strong>'+esc(t.title)+'</strong><small>'+esc(t.date)+' '+esc(t.time||'')+(t.date<todayId()?' · Carried over':'')+'</small></div>').join('')||(Array.isArray(read('project-reset-data-v1',null)?.habits)?'<p>You’re all caught up.</p>':'<p>Open My Planner to load your tasks and reminders.</p>');$('notifications').showModal()};$('close-notifications').onclick=()=>$('notifications').close();$('view-planner').onclick=()=>{$('notifications').close();select('reset');post('reset','planner')};window.addEventListener('storage',refreshOverview);window.addEventListener('focus',refreshOverview);setInterval(refreshOverview,30000);setTheme(theme);select(location.hash.slice(1)||'overview');ensureFrame('work');ensureFrame('reset');ensureFrame('learning');






