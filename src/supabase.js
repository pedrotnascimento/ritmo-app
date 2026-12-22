const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const storageKey = 'ritmo-supabase-session';
const listeners = new Set();

export const supabaseConfigured = Boolean(url && anonKey);
let currentSession = null;
const emit = event => listeners.forEach(callback => callback(event, currentSession));
const setSession = session => { currentSession = session; try { session ? localStorage.setItem(storageKey, JSON.stringify(session)) : localStorage.removeItem(storageKey); } catch {} };
const json = async response => { let body={}; try { body=await response.json(); } catch {} if(!response.ok){const error=new Error(body.msg||body.message||body.error_description||body.error||`Erro ${response.status}`);error.status=response.status;throw error} return body; };
async function authRequest(path, body, token){const response=await fetch(`${url}/auth/v1/${path}`,{method:'POST',headers:{'content-type':'application/json','apikey':anonKey,...(token?{authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)});return json(response)}
function toSession(data){return {...data,expires_at:Date.now()/1000+Number(data.expires_in||3600)}}
async function refreshSession(session){const fresh=toSession(await authRequest('token?grant_type=refresh_token',{refresh_token:session.refresh_token}));setSession(fresh);emit('TOKEN_REFRESHED');return fresh}
async function ensureSession(){if(!currentSession){try{currentSession=JSON.parse(localStorage.getItem(storageKey)||'null')}catch{currentSession=null}}if(currentSession?.refresh_token&&Number(currentSession.expires_at||0)<Date.now()/1000+60)return refreshSession(currentSession);return currentSession}
const auth={
 async getSession(){try{return {data:{session:await ensureSession()},error:null}}catch(error){setSession(null);return {data:{session:null},error}}},
 onAuthStateChange(callback){listeners.add(callback);return {data:{subscription:{unsubscribe:()=>listeners.delete(callback)}}}},
 async signInWithPassword({email,password}){try{const data=toSession(await authRequest('token?grant_type=password',{email,password}));setSession(data);emit('SIGNED_IN');return {data:{session:data,user:data.user},error:null}}catch(error){return {data:{session:null,user:null},error}}},
 async signOut(){try{const s=await ensureSession();if(s)await fetch(`${url}/auth/v1/logout`,{method:'POST',headers:{apikey:anonKey,authorization:`Bearer ${s.access_token}`}})}catch{}setSession(null);emit('SIGNED_OUT');return {error:null}}
};
function table(name){return {select(columns){let owner=null;return {eq(column,value){if(column==='user_id')owner=value;return this},async maybeSingle(){try{const s=await ensureSession();const response=await fetch(`${url}/rest/v1/${name}?select=${encodeURIComponent(columns)}&user_id=eq.${encodeURIComponent(owner)}`,{headers:{apikey:anonKey,authorization:`Bearer ${s?.access_token||anonKey}`,accept:'application/vnd.pgrst.object+json'}});if(response.status===406)return {data:null,error:null};return {data:await json(response),error:null}}catch(error){return {data:null,error}}}}},async upsert(values){try{const s=await ensureSession();const response=await fetch(`${url}/rest/v1/${name}?on_conflict=user_id`,{method:'POST',headers:{apikey:anonKey,authorization:`Bearer ${s?.access_token||anonKey}`,'content-type':'application/json',prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(values)});await json(response);return {error:null}}catch(error){return {error}}}}}
export const supabase=supabaseConfigured?{auth,from:table}:null;
