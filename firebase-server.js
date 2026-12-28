'use strict';
const {readFileSync,existsSync}=require('node:fs');
const {join}=require('node:path');

// Only public web app settings are needed. Never expose service-account credentials.
module.exports=function firebaseConnection(){
 const file=join(__dirname,'firebase.web.json');
 if(!existsSync(file))return {};
 const {projectId,apiKey,authDomain,appId}=JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
 if(!/^[a-z][a-z0-9-]{4,29}$/.test(projectId)||authDomain!==projectId+'.firebaseapp.com'||
    !apiKey||!appId)throw Error('Check firebase.web.json against the web app settings in Firebase.');
 const {initializeApp}=require('firebase-admin/app');
 const {getAuth}=require('firebase-admin/auth');
 const auth=getAuth(initializeApp({projectId}));
 return {config:{projectId,apiKey,authDomain,appId},verifyIdentity:token=>auth.verifyIdToken(token)};
};
