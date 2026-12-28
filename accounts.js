'use strict';
const {DatabaseSync}=require('node:sqlite');
const {randomBytes,createHash}=require('node:crypto');
const {change,hour}=require('./public/core.js');
const hash=value=>createHash('sha256').update(value).digest('hex');
const random=n=>randomBytes(n).toString('hex');
const verify=(ok,message,status=400)=>{if(!ok)throw Object.assign(new Error(message),{status})};
const required=(value,max)=>typeof value==='string'&&value.trim()&&value.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(value);
const expired='Sign in again to continue.';

function accounts(file=':memory:',verifyIdentity){
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA foreign_keys=ON;
 PRAGMA secure_delete=ON;
 PRAGMA busy_timeout=4000;
 CREATE TABLE IF NOT EXISTS operators (
   id INTEGER PRIMARY KEY, firebase_uid TEXT UNIQUE NOT NULL, name TEXT NOT NULL, gym TEXT NOT NULL,
   form_id TEXT UNIQUE NOT NULL, serial INTEGER DEFAULT 0, revision INTEGER DEFAULT 0, created_at INTEGER NOT NULL
 );
 CREATE TABLE IF NOT EXISTS sessions (
   token_hash TEXT PRIMARY KEY, operator_id INTEGER REFERENCES operators(id) ON DELETE CASCADE,
   context TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL
 );
 CREATE TABLE IF NOT EXISTS enquiries (
   operator_id INTEGER NOT NULL REFERENCES operators(id) ON DELETE CASCADE, id INTEGER NOT NULL,
   details TEXT NOT NULL, PRIMARY KEY(operator_id,id)
 );
 CREATE TABLE IF NOT EXISTS activity_log (
   id INTEGER PRIMARY KEY, operator_id INTEGER NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
   at INTEGER NOT NULL, event TEXT NOT NULL, enquiry_id INTEGER
 );
 CREATE INDEX IF NOT EXISTS by_operator ON activity_log(operator_id,at);
 CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);`);
 const log=(id,event,lead=null)=>db.prepare('INSERT INTO activity_log(operator_id,at,event,enquiry_id) VALUES (?,?,?,?)').run(id,Date.now(),event,lead);
 function transaction(fn){
   db.exec('BEGIN IMMEDIATE');
   try{const value=fn();db.exec('COMMIT');return value}
   catch(error){db.exec('ROLLBACK');throw error}
 }
 function session(token){
   if(!token)return;
   return db.prepare(`SELECT s.operator_id AS id,s.context,o.name,o.gym,o.form_id AS form
    FROM sessions s LEFT JOIN operators o ON o.id=s.operator_id
    WHERE s.token_hash=? AND s.expires>?`).get(hash(token),Date.now());
 }
 function revoke(token){
   if(!token)return;
   const previous=session(token);
   if(previous?.id)log(previous.id,'logout');
   db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(token));
 }
 function issue(id,old,expires=Date.now()+8*hour){
   revoke(old);
   const token=random(32);
   db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
   db.prepare('INSERT INTO sessions VALUES (?,?,?,?)').run(hash(token),id,random(16),expires);
   if(id)log(id,'login');
   return {token,user:session(token)};
 }
 async function access(mode,d,old){
   if(mode==='demo')return transaction(()=>issue(null,old));
   verify(verifyIdentity,'Firebase is not connected to this local app yet.',503);
   verify(typeof d.token==='string'&&d.token.length>0&&d.token.length<12000,expired,401);
   let identity;
   try{identity=await verifyIdentity(d.token)}
   catch{verify(false,'We could not verify your sign-in. Please sign in again.',401)}
   const uid=identity.uid;
   verify(typeof uid==='string'&&uid.length>0&&uid.length<=128&&identity.exp*1000>Date.now()&&
      ['google.com','password'].includes(identity.firebase?.sign_in_provider),expired,401);
   return transaction(()=>{
     let id=db.prepare('SELECT id FROM operators WHERE firebase_uid=?').get(uid)?.id;
     if(!id){
       if(mode!=='register')return {setup:true,name:required(identity.name,50)?identity.name:''};
       verify(required(d.name,50)&&required(d.gym,45),'Enter your name and gym name.');
       id=db.prepare('INSERT INTO operators(firebase_uid,name,gym,form_id,created_at) VALUES(?,?,?,?,?)')
         .run(uid,d.name.trim(),d.gym.trim(),random(16),Date.now()).lastInsertRowid;
       log(id,'register');
     }
     return issue(id,old,Math.min(identity.exp*1000,Date.now()+hour));
   });
 }
 function workspace(id){
   const s=db.prepare('SELECT gym,serial,revision FROM operators WHERE id=?').get(id);
   verify(s,expired,401);
   s.rows=db.prepare('SELECT details FROM enquiries WHERE operator_id=? ORDER BY id DESC').all(id).map(r=>JSON.parse(r.details));
   return s;
 }
 function formOwner(form){
   const owner=db.prepare('SELECT id,gym FROM operators WHERE form_id=?').get(form);
   verify(owner,'This trial form is unavailable.',404);
   return owner;
 }
 function update(id,d,publicForm=false){
   return transaction(()=>{
     const s=workspace(id);
     if(publicForm){
       verify(d.gym===s.gym,'Reload the form to review the current gym name.');
       verify(s.rows.filter(r=>Date.now()-r.created<60000).length<12,'Please wait a minute before trying again.',429);
       d.action='join';d.manual=false;
     }else if(d.action==='join')d.manual=true;
     let lead;
     try{lead=change(s,d)}catch(error){verify(false,error.message)}
     if(lead===null){
       verify(publicForm,'This email already has an open enquiry. Search for it instead.');
       return {ok:true};
     }
     db.prepare('UPDATE operators SET gym=?,serial=?,revision=? WHERE id=?').run(s.gym,s.serial,s.revision,id);
     if(d.action==='delete'){
       db.prepare('DELETE FROM enquiries WHERE operator_id=? AND id=?').run(id,d.id);
       db.prepare('DELETE FROM activity_log WHERE operator_id=? AND enquiry_id=?').run(id,d.id);
     }else if(lead!==undefined){
       const row=s.rows.find(r=>r.id===lead);
       db.prepare(`INSERT INTO enquiries(operator_id,id,details) VALUES(?,?,?)
        ON CONFLICT(operator_id,id) DO UPDATE SET details=excluded.details`).run(id,lead,JSON.stringify(row));
     }
     log(id,publicForm?'trial_request':d.action,lead??null);
     return publicForm?{ok:true}:{state:s,id:lead};
   });
 }
 return {session,access,revoke,workspace,formOwner,update,close:()=>db.close()};
}
module.exports=accounts;
