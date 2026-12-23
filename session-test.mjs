import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {adminStorage as storage} from './app/admin/storage.ts';
const cookies=new Map(), legacy=new Map();
globalThis.location={protocol:'https:'};
globalThis.localStorage={getItem:k=>legacy.get(k)??null,removeItem:k=>legacy.delete(k)};
globalThis.document={
 get cookie(){return [...cookies].map(([k,v])=>k+'='+v).join('; ')},
 set cookie(value){
   assert.match(value,/Path=\/admin;/);
   assert.match(value,/Secure/);
   assert.match(value,/SameSite=Lax/);
   const [k,v]=value.split(';')[0].split('=');
   if(value.includes('Max-Age=0'))cookies.delete(k);
   else {assert.match(value,/Max-Age=2592000/);cookies.set(k,v)}
 }
};
legacy.set('test','old');
assert.equal(await storage.getItem('test'),'old');
assert.equal(legacy.size,0);
const large='మ'.repeat(3500);
await storage.setItem('test',large);
assert.equal(await storage.getItem('test'),large);
await storage.setItem('test','short');
assert.equal(cookies.size,1);
storage.removeItem('test');
assert.equal(cookies.size,0);
const auth={storage,storageKey:'test',autoRefreshToken:false,persistSession:true,detectSessionInUrl:false};
const client=()=>createClient('https://example.supabase.co','test',{auth,global:{fetch:async url=>{
 if(url.includes('/recover'))return Response.json({});
 if(url.includes('/user'))return Response.json({id:'demo'});
 if(url.includes('logout'))return new Response(null,{status:204});
 assert.match(url,/token\?grant_type=(password|refresh_token)/);
 return Response.json({access_token:'demo',refresh_token:url.includes('refresh_token')?'rotated':'first',expires_in:3600,token_type:'bearer',user:{id:'demo'}});
}}});
const login=await client().auth.signInWithPassword({email:'demo@example.com',password:'example-password'});
assert.ifError(login.error);
const saved=JSON.parse(await storage.getItem('test'));
assert.ok(!JSON.stringify(saved).includes('example-password'));
assert.equal((await client().auth.getSession()).data.session.refresh_token,'first');
await storage.setItem('test',JSON.stringify({...saved,expires_at:1}));
const next=client();
assert.equal((await next.auth.getSession()).data.session.refresh_token,'rotated');
assert.ifError((await next.auth.resetPasswordForEmail('demo@example.com',{redirectTo:'https://example.com/admin?reset=1'})).error);
assert.ifError((await next.auth.updateUser({password:'fake-new-password'})).error);
assert.ok(!(await storage.getItem('test')).includes('fake-new-password'));
assert.ifError((await next.auth.signOut({scope:'local'})).error);
assert.equal((await client().auth.getSession()).data.session,null);
assert.equal(cookies.size,0);
console.log('PASS migration, cookie attributes, chunk cleanup, password exclusion, restoration, refresh and logout');
