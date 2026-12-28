'use strict';
const {hour,day,minute,late,booked,missed,summary,sources,times,reasons,stages}=Loop;
const $=s=>document.querySelector(s);
const root=$('#root'),modal=$('#dialog');
const hosted=document.documentElement.hasAttribute('data-hosted');
const webDemo=hosted&&location.pathname==='/demo';
const offline=location.protocol==='file:'||webDemo, cacheKey='LeadLoop.pulse.demo.1';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
function icon(name,size=18){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">${vectors[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}</svg>`;
}
const brand=`<span class="brand"><svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke-width="3.9" stroke-linecap="round"><path stroke="white" d="M23 16l-8 8a6 6 0 1 1 0-8l10 8a6 6 0 1 0 0-8"/><path stroke="#a8ebff" d="M17 22l8-6"/></svg>LeadLoop</span>`;
const opt=(vals,current)=>vals.map(v=>`<option ${v===current?'selected':''}>${esc(v)}</option>`).join('');
const fmt=(t,params)=>new Date(t).toLocaleString('en-GB',params);
const date=t=>fmt(t,{day:'numeric',month:'short',year:'numeric'});
const clock=t=>fmt(t,{hour:'2-digit',minute:'2-digit',hour12:true});
const stamp=t=>fmt(t,{day:'numeric',month:'short'})+', '+clock(t);
function duration(t){
 if(t==null) return '—';
 const m=Math.floor(t/minute);
 return m<1?'<1m':m<60?m+'m':m<1440?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):Math.floor(m/1440)+'d '+Math.floor(m/60%24)+'h';
}
function iso(t){const d=new Date(t);return new Date(+d-d.getTimezoneOffset()*minute).toISOString().slice(0,16)}
const percent=v=>v==null?'—':Number(v.toFixed(1))+'%';
const tag=r=>`<span class="tag ${r.status.toLowerCase()}">${r.status}</span>`;
const avatar=r=>`<span class="avatar c${(r.id-1)%6}">${esc(r.name.split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join('').toUpperCase())}</span>`;
const person=r=>`<span class="person">${avatar(r)}<span><b>${esc(r.name)}</b><small>${esc(r.email)}</small></span></span>`;
const action=r=>r.status==='New'?'First reply':r.status==='Contacted'?'Follow-up':r.status==='Booked'?'Trial visit':r.reason||r.status;
const menu=[['Overview','LayoutDashboard'],['Enquiries','UsersRound'],['Follow-ups','Clock3'],['Trial calendar','CalendarDays'],['Reports','ChartNoAxesCombined']];
let state,info,operator='',tab='Overview',windowDays=30,now=Date.now(),search='',filter='All',source='All sources',timer,calendarDay='',limit=12,focusId,scope='',memoryOnly=false;
const demo=()=>!info.pilot&&!info.member;
const overdue=()=>state.rows.filter(r=>late(r,now));
const pending=()=>state.rows.filter(r=>r.due).sort((a,b)=>a.due-b.due);
function notify(message){
 clearTimeout(timer);const el=$('#toast');el.textContent=message;el.hidden=false;
 timer=setTimeout(()=>el.hidden=true,3600);
}
function fail(err){
 const target=modal.open?$('#dialog .error'):$('#root .error');
 if(target){target.textContent=err.message;target.hidden=false;target.focus()}else notify(err.message);
}
async function api(method,data){
 const resp=await fetch('/api/'+method,{method:data?'POST':'GET',cache:'no-store',
 headers:{'Content-Type':'application/json',...(operator?{'X-Operator':operator}:{}),...(info?.context?{'X-Workspace':info.context}:{})},body:data?JSON.stringify(data):undefined});
 const result=await resp.json();
 if(resp.status===401&&info?.accounts&&['data','update','logout'].includes(method)){
   await endSession('Your session ended. Sign in again.');
   throw Error(result);
 }
 if(!resp.ok)throw Error(result);
 return result;
}
function persist(s){
 try{localStorage.setItem(cacheKey,JSON.stringify(s))}catch{memoryOnly=true}
 state=s;
}
async function mutate(d,publicForm=false){
 if(offline){
   const next=d.action==='reset'?practice():structuredClone(state);
   const id=d.action==='reset'?undefined:Loop.change(next,d);
   if(id===null&&!publicForm) throw Error('This email already has an open enquiry. Search for it instead.');
   persist(next);info.gym=state.gym;return id;
 }
 const result=await api(publicForm?'trial?form='+encodeURIComponent(info.form||'demo'):'update',d);
 if(result.state){state=result.state;info.gym=state.gym}
 return result.id;
}
const trialForm=location.pathname.startsWith('/trial/')?location.pathname.slice(7):location.pathname==='/trial'?'demo':'';
const trialURL=()=>offline?'#trial':info?.member?'/trial/'+info.form:'/trial';
let firebaseReady,config,setupToken='';
async function start(){
 try{
   if(offline){
     try{state=JSON.parse(localStorage.getItem(cacheKey))}catch{memoryOnly=true}
     if(!state)persist(practice());
     info={gym:state.gym,pilot:false};
     if(location.hash==='#trial')return trial();
     return render();
   }
   info=await api(trialForm?'info?form='+encodeURIComponent(trialForm):'info');
   if(trialForm)return trial();
   if(info.accounts&&!info.signedIn){
     config=info.firebase;
     return accountScreen();
   }
   if(info.pilot){
     try{operator=sessionStorage.getItem('ll.operator')||''}catch{}
     if(!operator)return signIn();
   }
   state=await api('data');
   render();
 }catch(e){if(info?.pilot)signIn(e.message);else if(!$('.authcard'))root.innerHTML=`<div class="loading">${esc(e.message)} <button class="link" data-do="reload">Try again</button></div>`}
}
const googleMark=`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.05 5.05 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.17v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.62 6.62 0 0 1 0-4.2V7.06H2.17a11 11 0 0 0 0 9.88z"/><path fill="#EA4335" d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.83 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37z"/></svg>`;
const demoMark=`<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="currentColor"><circle cx="10" cy="10" r="9"/><path fill="white" d="M8 5.9v8.2l6-4.1z"/></svg>`;
function accountScreen(mode='signin',message='',name=''){
 if(modal.open)modal.close();
 state=null;operator='';focusId=null;windowDays=30;
 if(mode!=='setup')setupToken='';
 $('#toast').hidden=true;
 document.body.className='access';
 const login=mode==='signin',signup=mode==='signup',setup=mode==='setup',reset=mode==='forgot';
 const [heading,subtitle,action]={
  signin:['Welcome back','Sign in to your operator workspace.','Sign in'],
  signup:['Create account','Set up a private workspace for your gym.','Create account'],
  forgot:['Reset password','Enter your email to request a password reset link.','Send reset link'],
  setup:['Set up your gym','These details belong to your new workspace.','Open workspace']
 }[mode];
 document.title=heading+' · LeadLoop';
 root.innerHTML=`<main id="content" class="gate auth" tabindex="-1">
 <div class="authcard">
 <div class="line">${brand}${!setup?`<button class="trydemo" data-do="demo">${demoMark}Try demo</button>`:''}</div>
 <h1>${heading}</h1><p>${subtitle}</p>
 ${message?`<p class="saved" role="status">${esc(message)}</p>`:''}
 <form class="stack" id="accountForm" data-mode="${mode}">
 ${setup?`<label>Your name<input name="name" autocomplete="name" required maxlength="50" value="${esc(name)}" placeholder="Full name"></label>
 <label>Gym name<input name="gym" autocomplete="organization" maxlength="45" required placeholder="Your gym"></label>`:
 `<label>Email address<input type="email" name="email" autocomplete="username" maxlength="150" required placeholder="you@example.com"></label>
 ${reset?'':`<div class="password"><div class="line"><label for="password">Password</label>${login?'<button type="button" class="link" data-access="forgot">Forgot password?</button>':''}</div>
 <input id="password" type="password" name="password" autocomplete="${signup?'new-password':'current-password'}" ${signup?'minlength="8"':''} required placeholder="${signup?'At least 8 characters':'Enter your password'}"></div>`}`}
 <p class="error" role="alert" tabindex="-1" hidden></p>
 <button class="btn primary" type="submit">${action}</button>
 </form>
 ${login||signup?`<div class="or">or</div><button class="btn google" data-do="google">${googleMark}Continue with Google</button>`:''}
 <div class="switch">${login?'New to LeadLoop? ':signup?'Already have an account? ':''}<button class="link" data-access="${login?'signup':'signin'}">${login?'Create account':signup?'Sign in':'Back to sign in'}</button></div>
 </div></main>`;
 window.scrollTo(0,0);
 if(config&&!firebaseReady){
   firebaseReady=import('/firebase.bundle.js').then(m=>m.connect(config)).catch(()=>null);
 }
}
function accessError(e){
 const errors={
   'auth/invalid-credential':'Check your email and password and try again.',
   'auth/user-not-found':'Check your email and password and try again.',
   'auth/wrong-password':'Check your email and password and try again.',
   'auth/email-already-in-use':'This email already has an account. Try signing in.',
   'auth/invalid-email':'Enter a valid email address.',
   'auth/weak-password':'Choose a stronger password.',
   'auth/popup-closed-by-user':'Google sign-in was cancelled.',
   'auth/popup-blocked':'Allow the Google sign-in window for this site and try again.',
   'auth/unauthorized-domain':'This address is not enabled for Google sign-in yet.',
   'auth/too-many-requests':'Please wait before trying again.',
   'auth/network-request-failed':'Check your connection and try again.'
 };
 return e.code?new Error(errors[e.code]||'Sign-in is unavailable. Please try again.'):e;
}
async function enter(mode,data={}){
 if(mode==='demo'&&hosted){location.assign('/demo');return}
 const card=$('.authcard');
 if(!card)return;
 card.querySelector('.error').hidden=true;
 card.setAttribute('aria-busy','true');
 for(const el of card.querySelectorAll('button'))el.disabled=true;
 const main=card.querySelector('.primary'),label=main.textContent;
 main.textContent=mode==='forgot'?'Requesting link…':mode==='signup'?'Creating account…':'Signing in…';
 try{
   let result;
   if(mode==='demo')result=await api('demo',{});
   else if(mode==='setup')result=await api('register',{token:setupToken,name:data.name,gym:data.gym});
   else{
     const client=await firebaseReady;
     if(!client)throw Error(config?'Could not load sign-in. Reload and try again.':'Firebase setup is pending. Use Try demo to explore the workspace.');
     if(mode==='forgot'){
       try{await client.reset(data.email)}catch(e){if(e.code!=='auth/user-not-found')throw e}
       return accountScreen('signin','If an account exists, check your inbox for a reset link.');
     }
     const token=await client.signIn(mode,data);
     try{result=await api('login',{token})}finally{await client.clear()}
     if(result.setup){setupToken=token;return accountScreen('setup','',result.name)}
   }
   info=result.info;setupToken='';
   state=await api('data');navigate('Overview');
 }catch(e){throw accessError(e)}
 finally{
   card.removeAttribute('aria-busy');
   for(const el of card.querySelectorAll('button'))el.disabled=false;
   main.textContent=label;
 }
}
async function endSession(message){
 if(offline)return;
 if(modal.open)modal.close();
 if(info?.pilot){operator='';sessionStorage.removeItem('ll.operator');document.body.className='';return signIn()}
 info={accounts:true,pilot:false,signedIn:false};
 // Finish the session transition before presenting active sign-in buttons.
 if(!config){
   state=null;
   document.body.className='access';
   root.innerHTML='<div class="loading" role="status">Opening sign-in…</div>';
   const current=await api('info').catch(()=>null);
   config=current?.firebase;
 }
 accountScreen('signin',message);
}
function signIn(error=''){
 state=null;
 root.innerHTML=`<main class="gate" id="content"><form id="login" class="box stack">${brand}<h1>Operator access</h1><p>Use the private code in the terminal running the local pilot.</p><label>Operator code<input type="password" name="code" required autocomplete="off"></label><p class="error" role="alert" tabindex="-1">${esc(error)}</p><button class="btn primary">Sign in</button><a class="link" href="/trial">Open trial form</a></form></main>`;
}
function navigate(next,mode='All'){
 tab=next;filter=mode;source='All sources';scope='';limit=12;search='';calendarDay='';
 render();window.scrollTo(0,0);$('#content')?.focus({preventScroll:true});
}
function render(){
 now=Date.now();
 document.title=tab+' · LeadLoop';
 document.body.className='workspace'+(demo()?' demo':'');
 const n=overdue().length;
 const nav=([label,ic])=>`<button data-page="${label}" ${tab===label?'aria-current="page"':''}>${icon(ic,19)}${label}${label==='Follow-ups'&&n?'<span class="count">'+n+'</span>':''}</button>`;
 root.innerHTML=`<header class="mobile"><button aria-label="Open menu" aria-expanded="false" aria-controls="rail" data-do="menu">${icon('Menu',23)}</button>${brand}<button aria-label="Overdue replies" data-do="alert">${icon('Bell',20)}${n?'<i></i>':''}</button></header>
 <div class="dock" role="navigation" aria-label="Quick navigation">${menu.map(([label,ic])=>`<button data-page="${label}" ${tab===label?'aria-current="page"':''}>${icon(ic,22)}${label==='Trial calendar'?'Calendar':label}${label==='Follow-ups'&&n?'<span class="count">'+n+'</span>':''}</button>`).join('')}</div>
 <button class="shade" aria-label="Close navigation" data-do="menu"></button>
 <aside id="rail"><a href="#" data-page="Overview" aria-label="LeadLoop home">${brand}</a>
 <button class="gym" data-do="settings"><span class="gymicon">${icon('Dumbbell',19)}</span><span><b>${esc(state.gym)}</b><small>${demo()?'Demo data':info.member?'My workspace':'Local pilot'}</small></span>${icon('Settings',15)}</button>
 <nav aria-label="Main">${menu.map(nav).join('')}<hr>
 <a href="${trialURL()}" ${offline?'':'target="_blank" rel="noopener"'}>${icon('FileText',19)}Enquiry form ${icon('ArrowUpRight',16)}</a>
 ${nav(['Case study','ClipboardCheck'])}</nav>
 <nav class="bottom" aria-label="Utilities"><button data-do="help">${icon('CircleHelp',19)}How it works</button><button data-do="settings">${icon('Settings',19)}Settings</button></nav>
 <div class="account"><span class="avatar c0">${demo()?'VG':icon('UserRound')}</span><span><b>${demo()?'Venkatesh G.':esc(info.name||'Gym operator')}</b>${webDemo?'<a class="link logoff" href="/">Exit demo</a>':offline?'<small>Demo operator</small>':'<button class="link logoff" data-do="logout">Sign out '+icon('LogOut',14)+'</button>'}</span></div>
 </aside>
 <main id="content" tabindex="-1"><div class="wrap">
 <header class="headline"><div><h1>${tab}</h1><div class="sub">${tab==='Overview'?fmt(now,{weekday:'long',day:'numeric',month:'long',year:'numeric'}):({Enquiries:'All opted-in trial requests','Follow-ups':'First replies within 2 hours, then follow up after 24 hours','Trial calendar':'30-minute trials · Local time',Reports:'Current outcomes by enquiry date','Case study':'Gym trial bookings · Field evidence pending'})[tab]}</div></div>
 <div class="tools">
 ${['Overview','Reports'].includes(tab)?`<div class="periods" role="group" aria-label="Enquiry period">${[7,14,30,60,0].map(n=>`<button data-period="${n}" aria-pressed="${n===windowDays}" aria-label="${n?'Last '+n+' days':'All time'}" title="${n?'Last '+n+' days':'All time'}">${n?n+'D':'All'}</button>`).join('')}</div>`:''}
 ${tab==='Reports'?`<button class="btn primary" data-do="export">${icon('Download',16)}Export CSV</button>`:tab==='Case study'?`<button class="btn" data-do="print">${icon('Printer')}Print case study</button>`:
 `<button class="btn primary" data-do="add">${icon('Plus',18)}Add enquiry</button>`}
 <button class="bell" aria-label="${n} overdue follow-ups" title="Overdue follow-ups" data-do="alert">${icon('Bell',20)}${n?'<i></i>':''}</button>
 </div></header>
 ${memoryOnly?'<p class="notice">Browser storage is unavailable. Changes last only until you reload.</p>':''}
 <div id="view"></div>
 <footer>${icon('ShieldCheck',15)}${demo()?'Fictional demo data · No messages are sent':'Private workspace · Follow-ups are sent manually'}<button class="link" data-do="refresh">${icon('RefreshCw',14)}Refresh</button></footer>
 </div></main>`;
 const view=$('#view');
 if(tab==='Overview') view.innerHTML=overview();
 else if(tab==='Reports') view.innerHTML=reports();
 else if(tab==='Trial calendar') view.innerHTML=calendar();
 else if(tab==='Case study')view.innerHTML=study();
 else listPage();
}
function periods(){
 const d=new Date(now);d.setHours(0,0,0,0);
 const ago=n=>{const v=new Date(d);v.setDate(d.getDate()-n);return +v};
 const start=windowDays?ago(windowDays-1):0, prev=windowDays?ago(2*windowDays-1):0;
 return {a:summary(state.rows,start,now+1,now),b:summary(state.rows,prev,start,now),start,prev};
}
function delta(v,p,kind){
 if(!windowDays||p==null||v==null||(!p&&kind!=='points'))return '';
 const diff=kind==='points'?v-p:100*(v-p)/p;
 const better=kind==='time'?diff<0:diff>0;
 return `<span class="delta ${diff===0?'flat':better?'good':'bad'}" title="Compared with the preceding ${windowDays} days">${diff?icon(diff>0?'ArrowUpRight':'ArrowDownRight',14):''}${Number(Math.abs(diff).toFixed(1))}${kind==='points'?' pp':'%'}</span>`;
}
function metrics(a,b){
 return `<section class="metrics box" aria-label="Compared with the preceding period">${[
 ['Total enquiries','UsersRound','n',a.n,'count'],['Trials booked','CalendarCheck','b',a.b,'count'],
 ['Booking rate','Target','rate',percent(a.rate),'points'],['Median first reply','Clock3','median',duration(a.median),'time']
 ].map(([name,ic,key,val,type],i)=>`<div class="measure"><div><span class="metricicon m${i}">${icon(ic,17)}</span>${name}</div><div><strong>${val}</strong>${delta(a[key],b[key],type)}</div></div>`).join('')}</section>`;
}
function funnel(a){
 const steps=[
  ['Contacted',a.k,'#ff245b','#ff5964'],
  ['Booked',a.b,'#12b85e','#65dc48'],
  ['Attended',a.attended,'#007dff','#2bcefc']
 ];
 const rings=steps.map(([,count,start,end],i)=>{
  const r=97-i*22, share=a.n?100*count/a.n:0;
  return `<defs><linearGradient id="ring${i}" x1="0" y1="0" x2="1" y2="0"><stop stop-color="${end}"/><stop offset="1" stop-color="${start}"/></linearGradient></defs>
   <circle r="${r}" stroke="${start}" opacity=".12"/>
   ${count?`<circle class="progress" r="${r}" pathLength="100" stroke="url(#ring${i})" stroke-dasharray="${share} 100"/>`:''}`;
 }).join('');
 return `<section class="box chart funnel"><div class="line"><h2>Booking funnel</h2><button class="quiet" data-do="funnel" aria-label="About the funnel">${icon('Info',19)}</button></div>
 ${a.n?`<div class="breakdown"><button class="rings" data-stage="0" title="View all enquiries in this period">
 <svg aria-hidden="true" viewBox="-110 -110 220 220"><g fill="none" transform="rotate(-90)" stroke-width="18" stroke-linecap="round">${rings}</g></svg>
 <span><strong>${a.n}</strong>Enquiries</span></button>
 <div class="stages">${steps.map(([name,count,color],i)=>`<button data-stage="${i+1}"><span><i style="background:${color}"></i>${name}</span>
 <b>${count}</b><small>${percent(100*count/a.n)}</small>${icon('ChevronRight',16)}</button>`).join('')}</div></div>`:empty('No enquiries in this period','Add an enquiry or choose another date range.')}</section>`;
}
function channels(a){
 const parts=sources.map(name=>({name,n:a.list.filter(r=>r.source===name).length})).filter(p=>p.n).sort((a,b)=>b.n-a.n);
 return `<section class="box chart sources"><div class="line"><h2>Enquiry sources</h2><button class="quiet" data-do="sources" aria-label="About sources">${icon('Info',19)}</button></div>
 ${parts.length?`<div class="distribution">${parts.map(p=>`<button data-source="${p.name}">${p.name}<b>${p.n}</b><small>${percent(p.n*100/a.n)}</small><span><i style="width:${100*p.n/a.n}%"></i></span></button>`).join('')}</div>`:empty('No sources yet','Sources appear as enquiries arrive.')}</section>`;
}
function overview(){
 const {a,b}=periods(),jobs=pending(),n=overdue().length;
 return `${metrics(a,b)}<div class="charts">${funnel(a)}${channels(a)}</div>
 <section class="box queue"><div class="line"><div class="inline"><h2>Follow-up queue</h2>${n?`<button class="overdue" data-do="alert">${n} overdue</button>`:''}</div><button class="link" data-page="Follow-ups">View all ${icon('ArrowRight',16)}</button></div>
 ${jobs.length?table(jobs.slice(0,5),'queue'):empty('All caught up','New trial requests appear here.')}</section>`;
}
function empty(title,detail){return `<div class="empty">${icon('Inbox',26)}<h3>${title}</h3><p>${detail}</p></div>`}
function deadline(r){
 if(!r.due)return r.slot?stamp(r.slot):'—';
 return `<span class="due ${late(r,now)?'late':''}" title="${stamp(r.due)}">${icon('Clock3',14)}${late(r,now)?duration(now-r.due)+' late':'In '+duration(r.due-now)}</span>`;
}
function table(list,type){
 const queue=type==='queue',cal=type==='calendar';
 const heads=queue?['Name','Source','Status','Next action','Due']:cal?['Name','Trial date','Status','Preference','Time']:['Name','Source','Status','Received','Next step'];
 return `<div class="gridtable"><div class="tblrow tblhead">${heads.map(h=>'<span>'+h+'</span>').join('')}<span></span></div>
 ${list.map(r=>`<button class="tblrow" data-row="${r.id}">${person(r)}<span class="secondary">${cal?date(r.slot):r.source}</span>${tag(r)}
 <span class="secondary">${cal?r.time:queue?action(r):stamp(r.created)}</span>
 <span class="maincol">${cal?'<span class="mobiledate">'+fmt(r.slot,{day:'numeric',month:'short'})+' · </span>'+clock(r.slot):queue?deadline(r):r.due?deadline(r):action(r)}</span>
 <span class="rowbtn">${queue?'Review':'View'}${icon('ChevronRight',14)}</span></button>`).join('')}</div>`;
}
function listPage(){
 const follow=tab==='Follow-ups';
 const choices=follow?['All','Overdue','First reply','Follow-up']:['All',...stages];
 $('#view').innerHTML=`<section class="box list"><div class="listtools">
 <label class="search">${icon('Search',18)}<input id="search" type="search" value="${esc(search)}" placeholder="Search name or email" aria-label="Search name or email"></label>
 <select id="source" aria-label="Source">${opt(['All sources',...sources],source)}</select>
 <select id="filter" aria-label="Status">${opt(choices,filter)}</select></div>
 <div class="line result"><span role="status" id="results"></span><button data-do="clear" class="link">Clear filters</button></div>
 <div id="records"></div></section>`;
 fillList();
}
function fillList(){
 const follow=tab==='Follow-ups';
 let rows=follow?pending():scope?periods().a.list:state.rows;
 if(scope&&scope!=='Sources')rows=rows.filter(r=>[true,r.replied,booked(r),r.status==='Attended'][Number(scope)]);
 const list=rows.filter(r=>(r.name+' '+r.email).toLowerCase().includes(search.trim().toLowerCase())&&(source==='All sources'||source===r.source)
  &&(filter==='All'||(filter==='Overdue'?late(r,now):follow?action(r)===filter:r.status===filter)));
 if(!follow)list.sort((a,b)=>b.created-a.created);
 $('#results').textContent=list.length+' '+(list.length===1?'enquiry':'enquiries')+(scope?' · '+(['Enquired','Contacted','Booked','Attended'][Number(scope)]||source)+' · '+(windowDays?'Last '+windowDays+' days':'All time'):'');
 $('#records').innerHTML=list.length?table(list.slice(0,limit),follow?'queue':'all')+(list.length>limit?`<button class="more link" data-do="more">Show more (${list.length-limit} remaining)</button>`:''):empty('No matching enquiries',state.rows.length?'Try another filter or clear your search.':'Add your first trial request to get started.');
}
function calendar(){
 const days=Array.from({length:7},(_,i)=>{let t=new Date(now);t.setDate(t.getDate()+i);return iso(t).slice(0,10)});
 const trials=state.rows.filter(booked).sort((a,b)=>a.slot-b.slot);
 const filtered=calendarDay==='past'?trials.filter(r=>r.slot<now).reverse():calendarDay?trials.filter(r=>iso(r.slot).startsWith(calendarDay)):trials.filter(r=>r.slot>=now);
 return `<div class="box calendar"><div class="line"><h2>Trial schedule</h2><input aria-label="Choose a date" type="date" id="calendarDate" value="${calendarDay==='past'?'':calendarDay}"></div>
 <div class="week">${days.map((d,i)=>{const count=trials.filter(r=>iso(r.slot).startsWith(d)).length;return `<button data-day="${d}" aria-pressed="${calendarDay===d}"><small>${i?fmt(d+'T12:00',{weekday:'short'}):'Today'}</small><b>${d.slice(-2)}</b><small>${count} ${count===1?'trial':'trials'}</small></button>`}).join('')}</div>
 <div class="caltools"><button class="link" data-day="" aria-pressed="${!calendarDay}">Upcoming</button><button class="link" data-day="past" aria-pressed="${calendarDay==='past'}">Past trials</button>
 <button class="link" data-do="booklist">${icon('CalendarPlus',16)}Book a trial</button></div>
 ${filtered.length?table(filtered,'calendar'):empty('No trials scheduled here','Open a contacted enquiry to confirm a time.')}</div>`;
}
const fields=[['Enquiries','n'],['First replies','k'],['Unanswered','unanswered'],['Trial bookings','b'],['Booking rate','rate'],['Median first reply','median'],['Missed follow-ups','missed'],['Attended','attended'],['Active days','days'],['Operator actions','actions']];
const pretty=(o,k)=>k==='rate'?percent(o.rate):k==='unanswered'?o.n-o.k:k==='median'?duration(o.median):o[k];
function comparison(a,b,prev,start){
 return `<div class="box totals"><div class="line"><h2>${windowDays?'Period comparison':'All-time results'}</h2></div><table><thead><tr><th>Metric</th>${windowDays?`<th>Previous<small>${date(prev)} – ${date(start-1)}</small></th>`:''}<th>Current<small>${windowDays?date(start)+' – ':''}${date(now)}</small></th></tr></thead><tbody>${fields.map(([label,k])=>`<tr><td>${label}</td>${windowDays?'<td>'+pretty(b,k)+'</td>':''}<td>${pretty(a,k)}</td></tr>`).join('')}</tbody></table></div>`;
}
function reports(){
 const {a,b,prev,start}=periods();
 return `<div class="notice">${icon('Info')}${demo()?'Synthetic practice data. These comparisons cannot establish real-world impact.':'This is a rolling comparison. Use equal observation windows for the pilot.'}</div>
 <div class="reportgrid">${comparison(a,b,prev,start)}
 <div class="stack"><section class="box totals"><div class="line"><h2>Bookings by source</h2></div><table><thead><tr><th>Source</th><th>Enquiries</th><th>Booked</th><th>Rate</th></tr></thead><tbody>${sources.map(src=>{
 const l=a.list.filter(r=>r.source===src),count=l.filter(booked).length;
 return `<tr><td>${src}</td><td>${l.length}</td><td>${count}</td><td>${percent(l.length?count*100/l.length:null)}</td></tr>`}).join('')}</tbody></table></section>
 <article class="box prose"><h2>How to read this</h2><p>Outcomes reflect the current status of each period’s enquiries. Bookings include attendance and no-shows. Cancellations are excluded.</p><p>First reply is the time between intake and logging a human reply. Unanswered enquiries stay in the funnel and out of the median.</p><p>Each missed deadline counts once, including work still overdue. Active days count local dates with a staff action, including draft saves, across all leads.</p><p>Newer leads have had less time to book. The current day is incomplete.</p></article></div></div>`;
}
function study(){
 return `<div class="notice">${icon('Info')}No verified gym results yet. This case study separates a software test from a field pilot.</div>
 <article class="box prose case"><h2>Can a gym recover missed trial requests?</h2>
 <p>The working hypothesis is that a busy front desk loses enquiries between the first message and a confirmed appointment. The first step is to observe a real shift and ask three operators where handoffs fail.</p>
 <h3>The workflow to test</h3>
 <ol><li>A visitor chooses a preferred time and opts in to email about a trial.</li><li>Reception sees the first reply deadline. A late request moves to the top of the queue.</li><li>Staff review a personalised draft and send it separately. Logging the reply sets the next reminder.</li><li>Once the visitor agrees, staff book a 30-minute slot and later record attendance.</li></ol>
 <h3>Before and after</h3><p>Use the same gym, enquiry sources, deadlines and observation length. Give both groups the same time to book. Keep names and contact details out of the comparison.</p>
 <table><thead><tr><th>Measure</th><th>Before</th><th>With LeadLoop</th></tr></thead><tbody>${['Enquiries and bookings','Booking rate','Median first reply','Missed follow-ups','Active days'].map(k=>`<tr><td>${k}</td><td>Pending</td><td>Pending</td></tr>`).join('')}</tbody></table>
 <h3>Controlled test with one fictional enquiry</h3><p>A visitor asks at 9 am. At 11.05 am the queue shows one overdue reply and zero bookings. Saving the draft leaves both counts unchanged. Logging the reply at 11.10 am records 130 minutes and clears the alert. A confirmed trial at noon moves bookings to one. The missed deadline remains in the report.</p><p>This tests how the system counts actions. The effect on gym bookings is unknown.</p><button class="link" data-page="Reports">Explore ${demo()?'demo':hosted?'workspace':'local'} reports ${icon('ArrowRight',16)}</button></article>`;
}
function download(){
 const {a,b,prev,start}=periods();
 const rows=[['LeadLoop',demo()?'SYNTHETIC DEMO':hosted?'Operator workspace':'Local pilot'],['Generated',new Date(now).toISOString()],['Metric','Current',...(windowDays?['Previous']:[])],
 ['Start (local)',start?iso(start):'All time',...(windowDays?[iso(prev)]:[])],['End (local)',iso(now),...(windowDays?[iso(start-1)]:[])],
 ...fields.map(([label,k])=>[k==='median'?'Median first reply (minutes)':label,...(windowDays?[a,b]:[a]).map(v=>k==='median'?(v.median==null?'':+(v.median/minute).toFixed(2)):pretty(v,k))]),
 [],['Source','Enquiries','Bookings'],...sources.map(s=>[s,a.list.filter(r=>r.source===s).length,a.list.filter(r=>r.source===s&&booked(r)).length])];
 const el=document.createElement('a');
 el.href=URL.createObjectURL(new Blob(['\ufeff',rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 el.download='LeadLoop-'+(demo()?'DEMO':'pilot')+'-'+iso(now).slice(0,10)+'.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000);
}
const errorBox='<p class="error" role="alert" tabindex="-1" hidden></p>';
function panel(title,html,drawer=false){
 modal.className=drawer?'drawer':'';
 modal.innerHTML=`<div class="line modalhead"><h2 id="dialogTitle">${title}</h2><button data-do="dismiss" class="close" aria-label="Close panel">${icon('X',20)}</button></div><div class="modalbody stack">${html}${errorBox}</div>`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function enquiryForm(manual){
 return `<form class="stack" id="${manual?'manual':'publicForm'}">
 ${demo()?'<div class="demoNote">Demo only. Use fictional details. <button type="button" data-do="sample" class="link">Fill example</button></div>':''}
 <label>First name<input name="name" required autocomplete="off" maxlength="50" placeholder="Your first name"></label>
 <label>Email address<input type="email" name="email" required maxlength="150" autocomplete="off" placeholder="name@example.com"></label>
 <fieldset><legend>Preferred time</legend><div class="timeoptions">${times.map((t,i)=>`<label><input type="radio" name="time" required value="${t}" ${i===3?'checked':''}><span>${t}</span></label>`).join('')}</div></fieldset>
 <label>${manual?'Enquiry source':'How did you hear about us?'} <small>(optional)</small><select name="source"><option value="">Choose a source</option>${opt(sources)}</select></label>
 <label class="agree"><input type="checkbox" name="agree" required><span>${manual?'I have permission for '+esc(info.gym)+' to email this person about a trial.':'I agree to receive emails from '+esc(info.gym)+' about my trial request. I can opt out by replying to the gym.'}</span></label>
 ${manual?'':errorBox}
 <button class="btn primary">${manual?'Save enquiry':'Request a trial'} ${icon('ArrowRight',17)}</button>
 </form>`;
}
function trial(){
 document.body.className='visitor';document.title=info.gym+' · Trial request';
 root.innerHTML=`<main id="content" class="landing"><section class="photo"><div class="gymName">${icon('Dumbbell',27)}${esc(info.gym)}</div><div><h1>Try your first<br>session.</h1><p>Explore the gym and meet a coach on a 30-minute visit.</p></div></section>
 <section class="formside"><div class="formwrap"><div class="line">${brand}${demo()?'<a class="link" href="'+(offline?'#':'/')+'">Dashboard '+icon('ArrowUpRight',16)+'</a>':''}</div>
 <div id="formArea"><h2>Plan your visit</h2><p>Tell us when you’re free. The team will confirm a slot by email.</p>${enquiryForm(false)}</div>
 <small class="privacy">${icon('ShieldCheck',16)}For trial coordination only. Please leave out health details.</small></div></section></main>`;
}
function detail(id){
 focusId=id;now=Date.now();
 const r=state.rows.find(l=>l.id===id),isBooked=r.status==='Booked',initial=r.status==='New';
 if(!r)return;
 const ready=r.status==='Contacted'||isBooked;
 const contact=r.due?`<form id="composer" class="stack">
 <div class="line"><h3>${initial?'First reply':'Follow-up'} draft</h3><small>${r.draft?'Saved draft':'Suggested text'}</small></div>
 <textarea id="draft" name="draft" aria-label="Message draft" rows="7" maxlength="1500" required>${esc(r.draft||Loop.draft(r,state.gym))}</textarea>
 <div class="inline"><button type="button" class="btn" data-do="copy">${icon('Copy',16)}Copy draft</button><button class="btn">Save draft</button></div>
 <small>Review and send from your own email app. Saving or copying won’t send anything.</small>
 <button type="button" class="btn ${initial?'primary':''}" data-do="log">${icon('Check')}Log ${initial?'first reply':'follow-up'}</button></form>`:'';
 const booking=ready?`<details class="booking" ${isBooked?'':'open'}><summary>${isBooked?'Reschedule trial':'Book a trial'}</summary><form id="booking" class="stack">
 <label>Start time · 30 minutes<input type="datetime-local" required name="slot" min="${iso(now+minute)}" value="${r.slot&&r.slot>now?iso(r.slot):''}"></label>
 <label class="agree"><input name="confirmed" type="checkbox" required>The visitor agreed to this time.</label>
 <button class="btn primary">${icon('CalendarCheck')}${isBooked?'Reschedule':'Confirm booking'}</button></form></details>`:'';
 panel('Enquiry details',`<div class="line identity">${person(r)}${tag(r)}</div>
 <div class="facts"><div>Source<b>${r.source}</b></div><div>Prefers<b>${r.time}</b></div><div>${r.due?action(r):r.slot?'Trial':'Closed'}<b>${r.due?deadline(r):r.slot?stamp(r.slot):r.reason}</b></div></div>
 ${isBooked&&r.slot<=now?`<div class="inline"><button class="btn primary" data-do="attend">Mark attended</button><button class="btn" data-do="absent">No-show</button></div>`:''}
 ${booking}${contact}
 ${r.due||isBooked?`<details><summary>${isBooked?'Cancel trial':'Close enquiry or opt out'}</summary><form id="closeLead" class="stack"><label>Reason<select name="reason" required><option value="">Choose a reason</option>${opt(reasons)}</select></label><button class="btn danger">Close and stop reminders</button></form></details>`:''}
 <div class="history"><h3>Activity</h3>${r.history.map(h=>`<div class="line"><span>${esc(h.label)}${h.auto?' · '+r.consent:''}</span><small>${stamp(h.at)}</small></div>`).join('')}</div>
 <button class="link danger" data-do="delete">${icon('Trash2',15)}Delete personal data</button>`,true);
 const input=$('#draft');
 if(input)input.dataset.orig=input.value;
}
const current=()=>state.rows.find(r=>r.id===focusId);
async function record(action,extra={},message){
 const r=current();
 const updated=await mutate({id:r.id,version:r.version,action,...extra});
 render();
 if(['reply','follow','save','book','reschedule'].includes(action)){
  detail(updated);
  const banner=document.createElement('div');banner.className='saved';banner.setAttribute('role','status');banner.textContent=message;
  $('.modalbody').prepend(banner);
 }else {modal.close();notify(message)}
}
function settings(){
 panel('Workspace settings',`<form id="gymSettings" class="stack"><label>Gym name<input name="gym" value="${esc(state.gym)}" maxlength="45" ${state.rows.length?'readonly':''} required></label>${state.rows.length?'<small>The name is locked while there are consent records.</small>':'<button class="btn">Save name</button>'}</form>
 <h3>Follow-up rules</h3><p>First reply within 2 hours of intake. Once contact is logged, the next follow-up is due in 24 hours. Timers include nights and weekends. Alerts refresh every 15 seconds while the workspace is open.</p>
 <h3>${demo()?'Demo workspace':info.member?'Private workspace':'Local pilot'}</h3>
 ${demo()?`<p>Fictional records are saved in ${offline?'this browser':'a local demo database'}. Operator accounts have separate records.</p><button class="btn" data-do="reset">${icon('RotateCcw',16)}Reset demo data</button>${offline?'':'<button class="btn" data-do="logout">Sign out</button>'}`:`<p>Share the enquiry form with visitors. Sign out before handing this device to someone else.</p><button class="btn" data-do="logout">Sign out</button>`}`);
}
function help(){
 panel('How it works',`<div class="prose"><h3>From enquiry to trial</h3><ol><li>Open the enquiry form and record permission to follow up.</li><li>Use Follow-ups to find the earliest deadline. Red times are overdue.</li><li>Review the draft, send it yourself and log a reply. In the demo, simulate this step.</li><li>When the visitor agrees, choose a free time and confirm the booking.</li><li>Use the trial calendar to log attendance. Check Reports to see the funnel and reply times.</li></ol><p>The form collects no health details. Nothing sends automatically.</p></div><button class="btn primary" data-do="add">Add enquiry</button>`);
}
const dirty=()=>modal.open&&$('#draft')&&$('#draft').value!==$('#draft').dataset.orig;
const discard=()=>!dirty()||confirm('Discard your unsaved draft changes?');
modal.addEventListener('cancel',e=>{if(!discard())e.preventDefault()});
modal.addEventListener('close',()=>{if(!modal.open)modal.innerHTML=''});
let saving=false;
async function guarded(fn){
 if(saving)return;
 saving=true;
 try{await fn()}catch(e){fail(e)}finally{saving=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 const d=b.dataset;
 if(d.access){if(!saving)accountScreen(d.access);return}
 if(d.period!==undefined){
   windowDays=+d.period;now=Date.now();
   for(const el of document.querySelectorAll('[data-period]'))el.setAttribute('aria-pressed',String(el===b));
   $('#view').innerHTML=tab==='Overview'?overview():reports();return;
 }
 if(d.page){e.preventDefault();navigate(d.page);return}
 if(d.row){detail(+d.row);return}
 if(d.stage||d.source){navigate('Enquiries');scope=d.stage||'Sources';source=d.source||source;listPage();return}
 if(d.day!==undefined){calendarDay=d.day;$('#view').innerHTML=calendar();return}
 if(!d.do)return;
 e.preventDefault();
 guarded(async()=>{
 switch(d.do){
 case 'dismiss':if(discard())modal.close();break;
 case 'menu':showMenu(!document.body.classList.contains('open'));break;
 case 'alert':navigate('Follow-ups','Overdue');break;
 case 'booklist':navigate('Enquiries','Contacted');break;
 case 'settings':settings();break;
 case 'help':help();break;
 case 'refresh':await refresh(true);break;
 case 'reload':location.reload();break;
 case 'demo':case 'google':await enter(d.do);break;
 case 'logout':if(!info.pilot)await api('logout',{});await endSession('You’re signed out.');break;
 case 'reset':
   if(confirm('Replace all demo changes with fresh fictional enquiries?')){
    await mutate({action:'reset'});windowDays=30;modal.close();navigate('Overview');notify('Demo reset');
   }break;
 case 'add':panel('Add enquiry',enquiryForm(true));break;
 case 'sample':{
   const f=b.closest('form').elements;
   f.namedItem('name').value='Sam';f.email.value='sam.'+Date.now().toString().slice(-6)+'@example.com';
   f.time.value='Evening';f.source.value='Referral';f.agree.checked=false;f.agree.focus();break;
 }
 case 'copy':
   try{await navigator.clipboard.writeText($('#draft').value);b.textContent='Copied'}
   catch{$('#draft').focus();$('#draft').select();throw Error('Use Ctrl+C to copy the selected text.')}break;
 case 'log':{
   const initial=current().status==='New';
   if(confirm(demo()?'Simulate a message sent by the operator? No email will be sent.':'Have you sent this message yourself? Logging it will clear the draft.')){
     await record(initial?'reply':'follow',{confirmed:true},'Contact logged. Next follow-up in 24 hours.');
   }break;
 }
 case 'attend':case 'absent':
   if(confirm('Record this trial as '+(d.do==='attend'?'attended':'a no-show')+'?'))await record(d.do,{},'Attendance recorded');break;
 case 'delete':
   if(confirm('Permanently delete this enquiry, its activity and any trial appointment? This also removes it from reports.'))await record('delete',{},'Enquiry deleted');break;
 case 'more':limit+=20;fillList();break;
 case 'clear':navigate(tab);break;
 case 'export':download();break;
 case 'print':window.print();break;
 case 'sources':panel('Enquiry sources','<p>Each enquiry has one source. An omitted source counts as Other. Select a source to see those enquiries for the chosen period.</p>');break;
 case 'funnel':panel('Booking funnel','<p>The centre shows all enquiries in the selected period. Each ring shows the share that reached that stage. Select the centre or a stage to see the matching enquiries. Contacted includes anyone with a logged first reply. Booked excludes cancellations and includes no-shows.</p><p>Arrows compare this period with the preceding one. Booking rate changes are in percentage points (pp).</p>');break;
 }
 });
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 const form=e.target, data=Object.fromEntries(new FormData(form));
 guarded(async()=>{
  const btn=e.submitter||form.querySelector('button:last-child');
  if(btn)btn.disabled=true;
  try{
   switch(form.id){
    case 'accountForm':await enter(form.dataset.mode,data);break;
    case 'login':
     operator=data.code.trim();state=await api('data');sessionStorage.setItem('ll.operator',operator);render();break;
    case 'gymSettings':await mutate({action:'rename',gym:data.gym});modal.close();render();notify('Gym name saved');break;
    case 'manual': case 'publicForm':{
     const manual=form.id==='manual';
     const id=await mutate({...data,source:data.source||'Other',action:'join',manual,agree:!!data.agree,gym:info.gym},!manual);
     if(manual){navigate('Enquiries');detail(id)}
     else {
      $('#formArea').innerHTML=`<div class="stack thanks">${icon('CircleCheckBig',44)}<h2 tabindex="-1">Request received</h2><p>If there’s an existing request with this address, the team will use that one. Your trial is confirmed only after you agree on a time.</p>${demo()?'<a class="btn primary" href="'+(offline?'#':'/')+'">Return to dashboard</a>':'<a class="link" href="'+trialURL()+'">Start another request</a>'}</div>`;
      $('.thanks h2').focus();
     }break;
    }
    case 'composer':await record('save',{draft:data.draft},'Draft saved. No email was sent.');break;
    case 'booking':if(discard())await record(current().status==='Booked'?'reschedule':'book',{slot:+new Date(data.slot),confirmed:!!data.confirmed},'Trial confirmed. The calendar has been updated.');break;
    case 'closeLead':if(confirm('Close the enquiry and stop all reminders?'))await record('close',{reason:data.reason},'Enquiry closed');break;
   }
  }finally{if(btn)btn.disabled=false}
 });
});
document.addEventListener('change',e=>{
 const v=e.target.value;
 switch(e.target.id){
  case 'source':source=v;limit=12;fillList();break;
  case 'filter':filter=v;limit=12;fillList();break;
  case 'calendarDate':calendarDay=v;$('#view').innerHTML=calendar();break;
 }
});
document.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;limit=12;fillList()}});
function showMenu(open){
 const trigger=$('.mobile [data-do="menu"]');
 if(!trigger)return;
 document.body.classList.toggle('open',open);
 trigger.setAttribute('aria-expanded',String(open));
 for(const sel of ['.mobile','.dock','#content'])$(sel).inert=open;
 (open?$('#rail .gym'):trigger).focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.open&&document.body.classList.contains('open'))showMenu(false);
});
matchMedia('(min-width:1081px)').addEventListener('change',e=>{
 if(e.matches&&document.body.classList.contains('open'))showMenu(false);
});
async function refresh(manual=false){
 if(!state||(!manual&&saving)||document.body.classList.contains('visitor'))return;
 if(modal.open){if(info?.accounts&&(await api('info')).context!==info.context)await endSession('Your session ended. Sign in again.');return;}
 const start=state;
 const next=offline?(memoryOnly?state:JSON.parse(localStorage.getItem(cacheKey))):await api('data');
 if(start!==state||modal.open||document.body.classList.contains('visitor'))return;
 const before=overdue().length;
 if(!manual && (['INPUT','SELECT'].includes(document.activeElement.tagName)||document.body.classList.contains('open')))return;
 if(!manual && next?.revision===state.revision && next?.rows[0]?.created===state.rows[0]?.created &&
    Date.now()-now<60000 && !state.rows.some(r=>late(r,now)!==late(r,Date.now())))return;
 if(next)state=next;
 const focus=document.activeElement;
 const selector=focus.dataset?.row?'[data-row="'+focus.dataset.row+'"]':focus.dataset?.page?(focus.closest('.dock')?'.dock ':'#rail ')+'[data-page="'+focus.dataset.page+'"]':focus.dataset?.period?'[data-period="'+focus.dataset.period+'"]':'';
 const keepOpen=document.body.classList.contains('open');
 render();
 document.body.classList.add('synced');
 if(keepOpen)showMenu(true);
 if(selector)$(selector)?.focus({preventScroll:true});
 if(manual)notify('Workspace refreshed');
 else if(overdue().length>before)notify('A follow-up is overdue.');
}
if(offline)window.addEventListener('hashchange',()=>{if(location.hash==='#trial')trial();else navigate('Overview')});
window.addEventListener('pageshow',e=>{if(e.persisted&&!offline&&!trialForm)location.reload()});
window.addEventListener('focus',()=>{if(!saving&&document.body.classList.contains('workspace'))refresh().catch(fail)});
setInterval(()=>{if(!saving&&!document.hidden&&document.body.classList.contains('workspace'))refresh().catch(fail)},15000);
start();
