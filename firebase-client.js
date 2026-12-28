import {initializeApp} from 'firebase/app';
import {initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, GoogleAuthProvider,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, sendPasswordResetEmail, signOut} from 'firebase/auth';

export function connect(config){
 const auth=initializeAuth(initializeApp(config),{persistence:inMemoryPersistence,popupRedirectResolver:browserPopupRedirectResolver});
 const google=new GoogleAuthProvider();
 google.setCustomParameters({prompt:'select_account'});
 return {
   async signIn(mode,data){
     const result=await (mode==='google'?signInWithPopup(auth,google):
       mode==='signup'?createUserWithEmailAndPassword(auth,data.email.trim(),data.password):
       signInWithEmailAndPassword(auth,data.email.trim(),data.password));
     return result.user.getIdToken();
   },
   async reset(email){await sendPasswordResetEmail(auth,email.trim())},
   async clear(){await signOut(auth)}
 };
}
