const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const STORE="weekflow_lifeos_v2";
const todayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dateFrom=k=>{const [y,m,d]=k.split("-").map(Number);return new Date(y,m-1,d)};
const shift=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const monthStart=d=>new Date(d.getFullYear(),d.getMonth(),1);
const monthName=d=>new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric"}).format(d);
const fmt=d=>new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(d);
const defaults=[["Wake up at 06:00","☼"],["Meditation","◉"],["Gym","↗"],["Cold shower","❄"],["Deep work","⌁"],["Read 10 pages","▤"],["Learn a skill","✧"],["Sleep before 23:00","☾"]];
let data=load(),view="overview",month=monthStart(new Date()),plannerDate=new Date();plannerDate.setHours(0,0,0,0);let editing=null;
function load(){try{const x=JSON.parse(localStorage.getItem(STORE));if(x&&Array.isArray(x.habits))return x}catch(e){}return {habits:defaults.map((a,i)=>({id:"h"+i,name:a[0],icon:a[1],checks:{}})),tasks:{}}}
function save(){localStorage.setItem(STORE,JSON.stringify(data));}
function done(h,k){return !!h.checks[k]}
function setDone(h,k,v){h.checks[k]=v;save();renderAll()}
function daysIn(d){return new Date(d.getFullYear(),d.getMonth()+1,0).getDate()}
function rateForDate(d){if(!data.habits.length)return 0;let k=todayKey(d);return Math.round(data.habits.filter(h=>done(h,k)).length/data.habits.length*100)}
function rangeRate(d){let total=0,yes=0;data.habits.forEach(h=>{for(let n=1;n<=daysIn(d);n++){const dt=new Date(d.getFullYear(),d.getMonth(),n);if(dt>new Date())continue;total++;if(done(h,todayKey(dt)))yes++}});return total?Math.round(yes/total*100):0}
function streak(){let n=0,d=new Date();d.setHours(0,0,0,0);if(rateForDate(d)===0)d=shift(d,-1);while(n<366&&rateForDate(d)>0){n++;d=shift(d,-1)}return n}
function show(v){view=v;$$(".view").forEach(x=>x.classList.toggle("active",x.id===v+"-view"));$$(".nav").forEach(x=>x.classList.toggle("active",x.dataset.view===v));$("#crumb").textContent=v.toUpperCase();if(v==="habits")renderMatrix();if(v==="planner")renderTasks();if(v==="insights")renderInsights();if(v==="overview")renderOverview()}
$$(".nav").forEach(b=>b.addEventListener("click",()=>show(b.dataset.view)));$$("[data-goto]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.goto)));
function renderAll(){renderOverview();renderMatrix();renderTasks();renderInsights()}
function renderOverview(){
 const now=new Date(),key=todayKey(now),pct=rateForDate(now),completed=data.habits.filter(h=>done(h,key)).length;
 $("#today-label").textContent=fmt(now);$("#today-pct").innerHTML=pct+'<small>%</small>';$("#today-bar").style.width=pct+"%";$("#today-caption").textContent=`${completed} of ${data.habits.length} habits completed`;$("#streak-value").innerHTML=streak()+'<small> days</small>';
 $("#month-pct").innerHTML=rangeRate(now)+'<small>%</small>';$("#month-caption").textContent=monthName(now)+" consistency";
 const list=$("#today-habits");list.innerHTML="";if(!data.habits.length)list.innerHTML='<p class="muted small">Add your first habit in Habit matrix.</p>';
 data.habits.forEach(h=>{const row=document.createElement("div");row.className="today-habit";row.innerHTML=`<span class="habit-icon">${esc(h.icon)}</span><span class="habit-name">${esc(h.name)}</span><button class="tiny-check ${done(h,key)?"done":""}" aria-label="Toggle ${esc(h.name)}">${done(h,key)?"✓":""}</button>`;row.querySelector("button").onclick=()=>setDone(h,key,!done(h,key));list.append(row)});
 $("#today-summary").textContent=pct===100?"All habits completed. Excellent work.":`${data.habits.length-completed} actions left for today.`;
 drawChart($("#trend-chart"),Array.from({length:14},(_,i)=>{let d=shift(now,i-13);return {label:d.getDate(),value:rateForDate(d),today:i===13}}),$("#chart-average"));
}
function renderMatrix(){
 $("#month-title").textContent=monthName(month);$("#trend-month-label").textContent=monthName(month);const count=daysIn(month),today=new Date(),table=$("#matrix");let html="<thead><tr><th>MY HABITS</th>";
 for(let n=1;n<=count;n++){let d=new Date(month.getFullYear(),month.getMonth(),n);html+=`<th title="${fmt(d)}">${n}</th>`}html+="</tr></thead><tbody>";
 data.habits.forEach(h=>{html+=`<tr><td><div class="matrix-name"><span class="habit-icon">${esc(h.icon)}</span><span>${esc(h.name)}</span></div></td>`;for(let n=1;n<=count;n++){let d=new Date(month.getFullYear(),month.getMonth(),n),k=todayKey(d),future=d>today;html+=`<td><button class="matrix-cell ${done(h,k)?"done":""}" data-h="${h.id}" data-k="${k}" ${future?"disabled":""} aria-label="${esc(h.name)} ${fmt(d)}">${done(h,k)?"✓":""}</button></td>`}html+="</tr>"});
 if(!data.habits.length)html+='<tr><td colspan="'+(count+1)+'" class="muted">No habits yet — add one to get started.</td></tr>';
 html+="</tbody>";table.innerHTML=html;$$(".matrix-cell").forEach(b=>b.onclick=()=>{let h=data.habits.find(x=>x.id===b.dataset.h);if(h)setDone(h,b.dataset.k,!done(h,b.dataset.k))});
 $("#matrix-count").textContent=`${data.habits.length} habit${data.habits.length===1?"":"s"}`;let values=Array.from({length:count},(_,i)=>{let d=new Date(month.getFullYear(),month.getMonth(),i+1);return {label:i+1,value:d>today?0:rateForDate(d),today:todayKey(d)===todayKey(today)}});drawChart($("#month-chart"),values,$("#matrix-average"));
}
function drawChart(el,items,averageEl){el.innerHTML="";let vals=items.filter(x=>x.value!==null);let avg=vals.length?Math.round(vals.reduce((a,x)=>a+x.value,0)/vals.length):0;averageEl.textContent=avg+"% average";items.forEach(x=>{let col=document.createElement("div");col.className="bar-col";let bar=document.createElement("div");bar.className="bar"+(x.today?" today":"");bar.style.height=Math.max(2,x.value)+"%";bar.title=x.label+": "+x.value+"%";let lab=document.createElement("span");lab.className="bar-label";lab.textContent=x.label;col.append(bar,lab);el.append(col)})}
function renderTasks(){let k=todayKey(plannerDate),tasks=data.tasks[k]||[];$("#planner-date").textContent=fmt(plannerDate);$("#planner-day-title").textContent=plannerDate.toDateString()===new Date().toDateString()?"Today":fmt(plannerDate);let box=$("#task-list");box.innerHTML="";if(!tasks.length)box.innerHTML='<p class="muted small">Nothing planned yet. Add one task above.</p>';tasks.forEach((t,i)=>{let row=document.createElement("div");row.className="task-row"+(t.done?" done":"");row.innerHTML=`<input type="checkbox" ${t.done?"checked":""}><span>${esc(t.text)}</span><button aria-label="Delete task">×</button>`;row.querySelector("input").onchange=e=>{t.done=e.target.checked;save();renderTasks()};row.querySelector("button").onclick=()=>{tasks.splice(i,1);save();renderTasks()};box.append(row)})}
function renderInsights(){let now=new Date(),count=0;data.habits.forEach(h=>{for(let n=1;n<=daysIn(now);n++)if(done(h,todayKey(new Date(now.getFullYear(),now.getMonth(),n))))count++});$("#total-checkins").textContent=count;$("#active-habits").textContent=data.habits.length;let best=data.habits.map(h=>({h,rate:Array.from({length:daysIn(now)},(_,i)=>done(h,todayKey(new Date(now.getFullYear(),now.getMonth(),i+1)))).filter(Boolean).length})).sort((a,b)=>b.rate-a.rate)[0];$("#best-habit").textContent=best?best.h.name:"—";let box=$("#breakdown");box.innerHTML="";data.habits.forEach(h=>{let rate=Math.round(Array.from({length:daysIn(now)},(_,i)=>done(h,todayKey(new Date(now.getFullYear(),now.getMonth(),i+1)))).filter(Boolean).length/daysIn(now)*100);let row=document.createElement("div");row.className="breakdown-row";row.innerHTML=`<span>${esc(h.icon)} &nbsp;${esc(h.name)}</span><div class="breakdown-track"><i style="width:${rate}%"></i></div><b>${rate}%</b>`;box.append(row)})}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#prev-month").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);renderMatrix()};$("#next-month").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);renderMatrix()};
function openModal(h=null){editing=h?.id||null;$("#modal-title").textContent=h?"Edit habit":"Add a habit";$("#habit-name").value=h?.name||"";$("#habit-icon").value=h?.icon||"✦";$("#modal").hidden=false;$("#habit-name").focus()}
function closeModal(){$("#modal").hidden=true}
$("#add-habit").onclick=()=>openModal();$("#close-modal").onclick=closeModal;$("#cancel-modal").onclick=closeModal;$("#modal").onclick=e=>{if(e.target.id==="modal")closeModal()};
$("#habit-form").onsubmit=e=>{e.preventDefault();let name=$("#habit-name").value.trim(),icon=$("#habit-icon").value;if(!name)return;if(editing){let h=data.habits.find(x=>x.id===editing);h.name=name;h.icon=icon}else data.habits.push({id:"h"+Date.now(),name,icon,checks:{}});save();closeModal();renderAll()};
$("#task-form").onsubmit=e=>{e.preventDefault();let input=$("#task-input"),text=input.value.trim();if(!text)return;let k=todayKey(plannerDate);(data.tasks[k]??=[]).push({text,done:false});save();input.value="";renderTasks()};
$("#prev-day").onclick=()=>{plannerDate=shift(plannerDate,-1);renderTasks()};$("#next-day").onclick=()=>{plannerDate=shift(plannerDate,1);renderTasks()};
$("#theme-btn").onclick=()=>{document.body.classList.toggle("light");localStorage.setItem("weekflow_theme",document.body.classList.contains("light")?"light":"dark")};
if(localStorage.getItem("weekflow_theme")==="light")document.body.classList.add("light");
renderAll();if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
