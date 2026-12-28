// Shared by the SQLite service and the offline practice file. Times are epoch milliseconds.
const Loop = (() => {
  const hour = 3600000, day = 24 * hour, minute = 60000;
  const sources = ['Instagram','Walk-in','Referral','Google','Other'];
  const times = ['Morning','Afternoon','Evening','Any time'];
  const reasons = ['Opted out','No response','Schedule conflict','No longer interested','Cancelled','Other'];
  const stages = ['New','Contacted','Booked','Attended','No-show','Closed'];
  const empty = (gym='Pulse Fitness') => ({gym, serial:0, rows:[], revision:0});
  const check = (condition, message) => { if(!condition) throw new Error(message) };
  const clean = (v,max) => typeof v==='string' && v.trim() && v.trim().length<=max && !/[\u0000-\u001f\u007f]/.test(v);
  const sameDay = t => new Date(t).toDateString();
  const booked = r => ['Booked','Attended','No-show'].includes(r.status);
  const late = (r,now) => !!r.due && r.due<now;
  const missed = (r,now) => r.missed + Number(late(r,now));
  function change(s, d, now=Date.now()) {
    check(d && typeof d==='object','Check the submitted details.');
    if(d.action==='join') {
      check(d.agree===true, 'Please give permission for trial follow-up.');
      check(clean(d.name,50),'Enter a name up to 50 characters.');
      check(clean(d.email,150) && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/i.test(d.email.trim()),'Enter one valid email address.');
      check(times.includes(d.time) && sources.includes(d.source),'Choose your preferred time and a valid source.');
      const email=d.email.trim().toLowerCase();
      if(s.rows.some(r=>r.email===email && (r.due || r.status==='Booked'))) return null;
      const r={id:++s.serial,name:d.name.trim(),email,time:d.time,source:d.source,status:'New',created:now,
        consent:d.manual?'Recorded by staff':'Trial form',due:now+2*hour,replied:null,slot:null,missed:0,version:1,draft:'',
        history:[{at:now,label:'Permission recorded',auto:true}]};
      s.rows.unshift(r);
      s.revision++;
      return r.id;
    }
    if(d.action==='rename') {
      check(clean(d.gym,45),'Enter a gym name up to 45 characters.');
      check(!s.rows.length,'The gym name is locked once consent has been collected.');
      s.gym=d.gym.trim();
      s.revision++;
      return;
    }
    const r=s.rows.find(v=>d.id===v.id);
    check(r && d.version===r.version,'This enquiry changed. Close it and refresh to see the latest details.');
    const allowed={New:['reply','save','close'],Contacted:['follow','save','book','close'],
      Booked:['reschedule','attend','absent','close'],Attended:[],'No-show':[],Closed:[]};
    const a=d.action;
    if(a==='delete'){
      s.rows=s.rows.filter(x=>x!==r);s.revision++;return;
    }
    check(allowed[r.status].includes(a),'This action is unavailable at this stage.');
    const wasLate=late(r,now);
    let label;
    switch(a){
      case 'save':
        check(typeof d.draft==='string'&&d.draft.trim()&&d.draft.length<=1500,'Write a message of up to 1,500 characters.');
        r.draft=d.draft.trim();label='Draft saved';break;
      case 'reply': case 'follow':
        check(d.confirmed===true,'Confirm that you already sent this message yourself.');
        if(a==='reply') r.replied=now;
        r.status='Contacted';r.due=now+day;
        label=a==='reply'?'First reply logged':'Follow-up logged';break;
      case 'book': case 'reschedule':
        check(d.confirmed===true,'Confirm the visitor agreed to this time.');
        check(Number.isSafeInteger(d.slot) && d.slot>now && d.slot<now+366*day,'Choose a future time within the next year.');
        check(!s.rows.some(v=>v.id!==r.id&&booked(v)&&Math.abs(v.slot-d.slot)<30*minute),'That time overlaps another trial. Choose a different time.');
        r.status='Booked';r.slot=d.slot;r.due=null;
        label=a==='book'?'Trial booked':'Trial rescheduled';break;
      case 'attend': case 'absent':
        check(r.slot<=now,'Record attendance once the trial starts.');
        r.status=a==='attend'?'Attended':'No-show'; label=r.status;break;
      case 'close':
        check(reasons.includes(d.reason),'Choose a reason to close.');
        r.status='Closed';r.reason=d.reason;r.due=null;r.slot=null;label='Closed · '+d.reason;break;
    }
    if(a!=='save'){
      if(wasLate) r.missed++;
      r.draft='';
    }
    r.history.unshift({at:now,label});r.version++;s.revision++;
    return r.id;
  }
  function summary(rows,from,to,asOf=to) {
    const list=rows.filter(r=>r.created>=from && r.created<to);
    const delays=list.filter(r=>r.replied!==null).map(r=>r.replied-r.created).sort((a,b)=>a-b);
    const k=delays.length, n=list.length, b=list.filter(booked).length;
    const events=rows.flatMap(r=>r.history.filter(h=>!h.auto && h.at>=from && h.at<to));
    return {list,n,k,b,attended:list.filter(r=>r.status==='Attended').length,rate:n?100*b/n:null,
      median:k?(delays[Math.floor((k-1)/2)]+delays[Math.floor(k/2)])/2:null,
      missed:list.reduce((total,r)=>total+missed(r,asOf),0),actions:events.length,
      days:new Set(events.map(h=>sameDay(h.at))).size};
  }
  function draft(r,gym) {
    const interest=r.time==='Any time'?'What day and time would suit you?':'Which '+r.time.toLowerCase()+' works best for you this week?';
    const intro=r.status==='New'
      ? 'Thanks for asking about a 30-minute trial at '+gym+'. '+interest
      : 'Are you still interested in a trial at '+gym+'? '+interest+' If your plans have changed, let me know and I’ll close your request.';
    return 'Hi '+r.name.split(' ')[0]+',\n\n'+intro+'\n\n'+gym+' team';
  }
  return {minute,hour,day,sources,times,reasons,stages,empty,booked,late,missed,change,summary,draft};
})();
if(typeof module!=='undefined') module.exports=Loop;
