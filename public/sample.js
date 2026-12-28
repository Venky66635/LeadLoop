// Synthetic records only. All addresses are reserved examples.
function practice(now=Date.now()) {
  const {empty,day,hour,minute,sources,times}=typeof module!=='undefined'?require('./core.js'):Loop, s=empty();
  const first='Aarav Priya Rohan Ananya Karan Sneha Aditya Meera Arjun Kavya Ishaan Neha Rahul Aisha Dev Pooja Akash Isha Nikhil Riya Sameer Maya Aman Anika'.split(' ');
  const last='Sharma Patel Mehta Reddy Iyer Kapoor Singh Rao Shah Nair Joshi Das'.split(' ');
  const end=new Date(now);end.setHours(0,0,0,0);
  for(let period=0;period<2;period++){
    const count=period?80:96;
    const limit=period?28:42;
    for(let i=0;i<count;i++){
      const id=++s.serial, open=!period&&i<9;
      const slotIndex=i-16;
      const converted=slotIndex>=0 && slotIndex<limit;
      const already=converted && (period||slotIndex>=8);
      const newLead=open&&[0,2,3,5].includes(i);
      const status=newLead?'New':open?'Contacted':converted?(already?(slotIndex%11===0?'No-show':'Attended'):'Booked'):'Closed';
      let created=+end-(period*30+2+Math.floor(i*27/count))*day+(8+i%9)*hour+(7*i%50)*minute;
      const delay=(period?26:9)+((i*13)%19);
      let replied=newLead||(!open && i>=9&&i<16)?null:created+delay*minute;
      if(open) {
        let due=now+[-147,-82,-23,25,44,89,125,290,420][i]*minute;
        replied=newLead?null:due-day;
        created=newLead?due-2*hour:replied-delay*minute;
      }
      let slot=null;
      if(converted) {
        slot=already?created+day:+end+(1+Math.floor(slotIndex/3))*day+(8+3*(slotIndex%3))*hour;
      }
      let source=sources[[0,1,2,0,3,0,1,4,2,0,1,3,0,2,1,0,4,0,2,1,3,0,1,0,2,3,0,1,4,0,3][i%31]];
      const name=first[i%first.length]+' '+last[(i+Math.floor(i/first.length)*5)%last.length];
      const r={id,name,email:name.toLowerCase().replace(' ','.')+id+'@example.com',time:times[[2,0,1,2,3,0,2][i%7]],source,status,created,
        consent:'Trial form',replied,slot,due:open?(replied?replied+day:created+2*hour):null,
        missed:0,version:1,draft:'',history:[{at:created,label:'Permission recorded',auto:true}]};
      if(replied) r.history.unshift({at:replied,label:'First reply logged'});
      if(converted) r.history.unshift({at:replied+hour,label:'Trial booked'});
      if(already) r.history.unshift({at:slot+30*minute,label:status});
      if(status==='Closed'){
        r.reason=replied?'Schedule conflict':'No response';
        r.missed=Number(!replied||i%(period?4:12)===0);
        r.history.unshift({at:created+(r.missed?27:3)*hour,label:'Closed · '+r.reason});
      }
      s.rows.push(r);
    }
  }
  return s;
}
if(typeof module!=='undefined') module.exports=practice;
