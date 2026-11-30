import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,signInAnonymously} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getFirestore,doc,getDoc,runTransaction,collection,query,orderBy,limit,getDocsFromServer,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {firebaseConfig} from './firebase-config.js';
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const ready=signInAnonymously(auth).then(({user})=>user);
window.cloudReady=async(name)=>{const user=await ready;if(!name)return null;const snap=await getDoc(doc(db,'forestScores',user.uid+'_'+name));return snap.exists()?snap.data():null};
window.recordAttempt=async(selected,name,mode)=>{
 const user=await ready,ref=doc(db,'forestScores',user.uid+'_'+name);
 return runTransaction(db,async tx=>{const snap=await tx.get(ref),old=snap.exists()?snap.data():null;if(old?.attempts>=3)throw new Error('LIMIT');if(old&&old.mode!==mode)throw new Error('MODE');
 const load=[[520,340,900,760],[180,130,85,40],[140,180,160,65]],cost=[[900,450,2200,1800],[320,400,180,80],[480,700,620,160]],carbon=[[32,11,284,198],[8,23,4,2],[14,57,46,3]];
 const expense=selected.reduce((a,x,i)=>a+cost[i][x],0),valid=selected.every((x,i)=>load[i][x]>=[400,100,100][i])&&expense<=3000,total10=selected.reduce((a,x,i)=>a+carbon[i][x],0);
 const payload={name:name.slice(0,16),mode,attempts:(old?.attempts||0)+1,last:selected,best10:valid?Math.min(old?.best10??100000,total10):(old?.best10??100000),updatedAt:serverTimestamp()};tx.set(ref,payload);return payload;});
};
window.loadScores=async(mode)=>{await ready;const snap=await getDocsFromServer(query(collection(db,'forestScores'),orderBy('best10'),limit(300)));return snap.docs.map(d=>d.data()).filter(r=>r.best10<100000).map(r=>({...r,total:r.best10/10})).slice(0,100)};
window.dispatchEvent(new Event('forest-cloud-ready'));

window.restartPlayer=async(name)=>{const user=await ready,ref=doc(db,'forestScores',user.uid+'_'+name);return runTransaction(db,async tx=>{const snap=await tx.get(ref);if(!snap.exists())return null;const old=snap.data();if(old.attempts>0)tx.update(ref,{attempts:0,updatedAt:serverTimestamp()});return {...old,attempts:0};});};
