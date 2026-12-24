const monthYear = document.getElementById("monthYear");
const calendarContent = document.getElementById("calendarContent");
const eventList = document.getElementById("eventList");
const eventForm = document.getElementById("eventForm");
const eventTitle = document.getElementById("eventTitle");
const eventDate = document.getElementById("eventDate");
const eventTime = document.getElementById("eventTime");

let currentDate = new Date();
let selectedDate = null;
let currentView = "month";
let searchTerm = "";
let events = JSON.parse(localStorage.getItem("lavenderEvents") || "[]");

const pad = n => String(n).padStart(2, "0");
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseDate = value => { const [y,m,d] = value.split("-").map(Number); return new Date(y,m-1,d); };
const niceDate = d => d.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"});
const monthName = d => d.toLocaleDateString("en-US",{month:"long",year:"numeric"});
function saveEvents(){ localStorage.setItem("lavenderEvents",JSON.stringify(events)); }

function render(){
  if(currentView==="month") renderMonth();
  else if(currentView==="year") renderYear();
  else if(currentView==="week" || currentView==="three") renderTimeView(currentView==="week"?7:3);
  else renderAgenda();
  renderEvents();
}
function renderMonth(){
  const y=currentDate.getFullYear(), m=currentDate.getMonth();
  monthYear.textContent=monthName(currentDate);
  const first=new Date(y,m,1).getDay(), total=new Date(y,m+1,0).getDate();
  let out='<div class="weekdays">'+["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(x=>`<div>${x}</div>`).join("")+'</div><div class="days">';
  for(let i=0;i<first;i++) out+='<div class="day empty"></div>';
  for(let day=1;day<=total;day++){
    const date=new Date(y,m,day), key=keyOf(date);
    const dayEvents=events.filter(e=>e.date===key);
    let cls="day";
    if(key===keyOf(new Date())) cls+=" today";
    if(selectedDate===key) cls+=" selected";
    out+=`<button class="${cls}" data-date="${key}"><span class="day-number">${day}</span>${dayEvents.slice(0,2).map(e=>`<span class="event-dot">${escapeHTML(e.title)}</span>`).join("")}${dayEvents.length>2?`<small>+${dayEvents.length-2} more</small>`:""}</button>`;
  }
  out+="</div>"; calendarContent.innerHTML=out;
  calendarContent.querySelectorAll("[data-date]").forEach(b=>b.addEventListener("click",()=>{selectedDate=b.dataset.date;eventDate.value=selectedDate;renderMonth();}));
}
function renderYear(){
  monthYear.textContent=currentDate.getFullYear();
  let out='<div class="year-grid">';
  for(let m=0;m<12;m++){
    const first=new Date(currentDate.getFullYear(),m,1).getDay(), total=new Date(currentDate.getFullYear(),m+1,0).getDate();
    out+=`<div class="mini-month"><h3>${new Date(currentDate.getFullYear(),m,1).toLocaleDateString("en-US",{month:"long"})}</h3><div class="mini-days">${["S","M","T","W","T","F","S"].map(x=>`<b>${x}</b>`).join("")}`;
    for(let i=0;i<first;i++) out+='<i></i>';
    for(let d=1;d<=total;d++){const key=keyOf(new Date(currentDate.getFullYear(),m,d));const has=events.some(e=>e.date===key);out+=`<button class="${has?"has-event":""}" data-date="${key}">${d}</button>`;}
    out+='</div></div>';
  }
  out+='</div>';calendarContent.innerHTML=out;
  calendarContent.querySelectorAll("[data-date]").forEach(b=>b.addEventListener("click",()=>{currentDate=parseDate(b.dataset.date);selectedDate=b.dataset.date;currentView="month";render();}));
}
function startOfWeek(d){const x=new Date(d);x.setDate(x.getDate()-x.getDay());x.setHours(0,0,0,0);return x;}
function renderTimeView(days){
  const start= currentView==="week"?startOfWeek(currentDate):new Date(currentDate);
  monthYear.textContent=days===7?`Week of ${niceDate(start)}`:`${niceDate(start)} – ${niceDate(new Date(start.getFullYear(),start.getMonth(),start.getDate()+days-1))}`;
  let out=`<div class="time-view" style="--day-count:${days}"><div class="time-head"><div></div>`;
  for(let i=0;i<days;i++){const d=new Date(start);d.setDate(d.getDate()+i);out+=`<div>${d.toLocaleDateString("en-US",{weekday:"short"})}<strong>${d.getDate()}</strong></div>`;}
  out+='</div>';
  for(let hour=7;hour<=21;hour++){out+=`<div class="time-row"><div class="hour-label">${hour===12?"12":hour%12||12} ${hour<12?"AM":"PM"}</div>`;
    for(let i=0;i<days;i++){const d=new Date(start);d.setDate(d.getDate()+i);const key=keyOf(d);const dayEvents=events.filter(e=>e.date===key && e.time && Number(e.time.split(":")[0])===hour);out+=`<div class="time-cell" data-date="${key}">${dayEvents.map(e=>`<div class="time-event">${escapeHTML(e.title)}<small>${e.time}</small></div>`).join("")}</div>`;}
    out+='</div>';
  }
  out+='</div>';calendarContent.innerHTML=out;
  calendarContent.querySelectorAll(".time-cell").forEach(c=>c.addEventListener("click",()=>{eventDate.value=c.dataset.date;selectedDate=c.dataset.date;}));
}
function renderAgenda(){
  monthYear.textContent="Agenda";
  const sorted=[...events].sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
  const filtered=sorted.filter(e=>!searchTerm || e.title.toLowerCase().includes(searchTerm.toLowerCase()));
  calendarContent.innerHTML=filtered.length?`<div class="agenda-list">${filtered.map(e=>`<div class="agenda-row"><div class="agenda-date">${niceDate(parseDate(e.date))}<small>${e.time||"All day"}</small></div><div class="agenda-title">${escapeHTML(e.title)}</div><button class="small-delete" data-delete="${e.id}">Delete</button></div>`).join("")}</div>`:'<p class="empty-state">No events found. Add a new event to get started 🌸</p>';
  calendarContent.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteEvent(b.dataset.delete)));
}
function renderEvents(){
  const sorted=[...events].sort((a,b)=>(a.date+(a.time||"")).localeCompare(b.date+(b.time||"")));
  const filtered=sorted.filter(e=>(!searchTerm||e.title.toLowerCase().includes(searchTerm.toLowerCase())));
  document.getElementById("eventCount").textContent=filtered.length;
  eventList.innerHTML=filtered.length?"":'<p class="no-events">No upcoming events yet 🌸</p>';
  filtered.forEach(e=>{const item=document.createElement("div");item.className="event-item";const h=document.createElement("h3");h.textContent=e.title;const p=document.createElement("p");p.textContent=e.date+(e.time?" • "+e.time:"");const del=document.createElement("button");del.className="delete-btn";del.textContent="Delete";del.onclick=()=>deleteEvent(e.id);item.append(h,p,del);eventList.appendChild(item);});
}
function deleteEvent(id){events=events.filter(e=>String(e.id)!==String(id));saveEvents();render();}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

eventForm.addEventListener("submit",e=>{e.preventDefault();const title=eventTitle.value.trim(),date=eventDate.value,time=eventTime.value;if(!title||!date)return;events.push({id:Date.now(),title,date,time});saveEvents();currentDate=parseDate(date);selectedDate=date;eventForm.reset();render();});

document.getElementById("prevMonth").onclick=()=>{if(currentView==="year")currentDate.setFullYear(currentDate.getFullYear()-1);else if(currentView==="week")currentDate.setDate(currentDate.getDate()-7);else if(currentView==="three")currentDate.setDate(currentDate.getDate()-3);else currentDate.setMonth(currentDate.getMonth()-1);render();};
document.getElementById("nextMonth").onclick=()=>{if(currentView==="year")currentDate.setFullYear(currentDate.getFullYear()+1);else if(currentView==="week")currentDate.setDate(currentDate.getDate()+7);else if(currentView==="three")currentDate.setDate(currentDate.getDate()+3);else currentDate.setMonth(currentDate.getMonth()+1);render();};
document.getElementById("todayBtn").onclick=()=>{currentDate=new Date();selectedDate=null;searchTerm="";render();};

const viewMenu=document.getElementById("viewMenu"),moreMenu=document.getElementById("moreMenu");
document.getElementById("viewMenuBtn").onclick=()=>{viewMenu.classList.toggle("show");moreMenu.classList.remove("show");};
document.getElementById("moreMenuBtn").onclick=()=>{moreMenu.classList.toggle("show");viewMenu.classList.remove("show");};
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{currentView=b.dataset.view;searchTerm="";viewMenu.classList.remove("show");render();});
document.addEventListener("click",e=>{if(!e.target.closest(".menu-wrap")){viewMenu.classList.remove("show");moreMenu.classList.remove("show");}});

const overlay=document.getElementById("dialogOverlay"),dialogContent=document.getElementById("dialogContent");
function openDialog(content){dialogContent.innerHTML=content;overlay.hidden=false;}
function closeDialog(){overlay.hidden=true;}
document.getElementById("closeDialog").onclick=closeDialog;
overlay.addEventListener("click",e=>{if(e.target===overlay)closeDialog();});
document.getElementById("searchBtn").onclick=()=>{moreMenu.classList.remove("show");openDialog(`<h2>Search for events</h2><input id="searchInput" type="search" placeholder="Type an event name..." value="${escapeHTML(searchTerm)}"><button class="add-btn" id="doSearch">Search</button><button class="secondary-btn" id="clearSearch">Clear search</button>`);document.getElementById("doSearch").onclick=()=>{searchTerm=document.getElementById("searchInput").value.trim();currentView="agenda";closeDialog();render();};document.getElementById("clearSearch").onclick=()=>{searchTerm="";closeDialog();render();};};
document.getElementById("jumpBtn").onclick=()=>{moreMenu.classList.remove("show");openDialog('<h2>Jump to date</h2><label>Select a date</label><input id="jumpDate" type="date"><button class="add-btn" id="doJump">Go to date</button>');document.getElementById("doJump").onclick=()=>{const v=document.getElementById("jumpDate").value;if(v){currentDate=parseDate(v);selectedDate=v;currentView="month";closeDialog();render();}};};
document.getElementById("calculateBtn").onclick=()=>{moreMenu.classList.remove("show");openDialog('<h2>Calculate date</h2><label>Start date</label><input id="calcStart" type="date"><label>End date</label><input id="calcEnd" type="date"><button class="add-btn" id="doCalc">Calculate days</button><p id="calcResult" class="calc-result"></p>');document.getElementById("doCalc").onclick=()=>{const a=document.getElementById("calcStart").value,b=document.getElementById("calcEnd").value;if(!a||!b){document.getElementById("calcResult").textContent="Please select both dates.";return;}const days=Math.round(Math.abs((parseDate(b)-parseDate(a))/86400000));document.getElementById("calcResult").textContent=`There are ${days} day(s) between the selected dates.`;};};
document.getElementById("settingsBtn").onclick=()=>{moreMenu.classList.remove("show");openDialog(`<h2>Calendar settings</h2><label class="setting-line"><input type="checkbox" id="compactSetting"> Compact calendar view</label><label class="setting-line"><input type="checkbox" id="darkSetting"> Dark mode</label><button class="add-btn" id="saveSettings">Save settings</button>`);document.getElementById("compactSetting").checked=document.body.classList.contains("compact");document.getElementById("darkSetting").checked=document.body.classList.contains("dark");document.getElementById("saveSettings").onclick=()=>{document.body.classList.toggle("compact",document.getElementById("compactSetting").checked);document.body.classList.toggle("dark",document.getElementById("darkSetting").checked);closeDialog();};};
render();
