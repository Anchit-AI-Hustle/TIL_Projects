// SMS-free concept accounts. Phone is a login identifier, NOT verified identity.
// Preview accounts must not authorize clinical records or third-party health-data OAuth.\n// Profile endpoints persist non-clinical preferences; provider catalogue is informational until verified auth exists.
const enc=new TextEncoder(), cookie="__Host-th_preview_session", ttl=86400;
const origin="https://times-health.anchit-tandon.com";
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
async function hmac(env,value){const k=await crypto.subtle.importKey("raw",enc.encode(env.PEPPER),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return hex(await crypto.subtle.sign("HMAC",k,enc.encode(value)))}
async function digest(value){return hex(await crypto.subtle.digest("SHA-256",enc.encode(value)))}
function equal(a,b){let n=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return n===0}
function reply(data,status=200,token){const h=new Headers({"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Cookie"});if(token!==undefined)h.set("Set-Cookie",cookie+"="+token+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+(token?ttl:0));return new Response(JSON.stringify(data),{status,headers:h})}
function sessionToken(req){return (req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(cookie+"="))?.slice(cookie.length+1)||""}
async function sessionAccount(db,token,now){if(!/^[a-f0-9]{64}$/.test(token))return null;return db.prepare("SELECT a.phone_key,a.phone_last4 FROM sessions s JOIN accounts a ON a.phone_key=s.phone_key WHERE s.token_hash=? AND s.expires_at>?").bind(await digest(token),now).first()}
async function limit(db,key,max,seconds,now){const row=await db.prepare("INSERT INTO limits(key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING count").bind(key,now+seconds,now,now).first();return row&&row.count<=max}
function parseArray(value){try{const parsed=JSON.parse(value||"[]");return Array.isArray(parsed)?parsed:[]}catch{return []}}
function profileShape(row){return row?{displayName:row.display_name,language:row.language,activityLevel:row.activity_level,goals:parseArray(row.goals_json),preferredActivities:parseArray(row.activities_json),unitSystem:row.unit_system,onboardingComplete:!!row.onboarding_complete,updatedAt:row.updated_at}:{displayName:"",language:"en",activityLevel:"moderate",goals:[],preferredActivities:[],unitSystem:"metric",onboardingComplete:false,updatedAt:null}}
const goalOptions=["build_consistency","improve_fitness","run_5k","run_10k","strength","flexibility","better_sleep","stress_management","general_wellbeing"];
const activityOptions=["walking","running","yoga","strength","cycling","swimming","sports","meditation"];
const connections=[
 {id:"apple_health",name:"Apple Health",kind:"native",status:"native_integration_required",canConnect:false,detail:"HealthKit is the correct iOS path, but the native plugin, entitlements and device-permission flow are not wired yet. Browser access is not supported."},
 {id:"health_connect",name:"Android Health Connect",kind:"native",status:"native_integration_required",canConnect:false,detail:"Health Connect is the correct Android path, but native SDK permissions and device tests are not wired yet."},
 {id:"strava",name:"Strava",kind:"oauth",status:"blocked",canConnect:false,detail:"Strava supports OAuth 2.0 and activity APIs. A registered developer app, client credentials, verified account authentication and encrypted token storage are required."},
 {id:"oura",name:"Oura",kind:"oauth",status:"blocked",canConnect:false,detail:"Oura API v2 supports OAuth 2.0. Register an OAuth app; personal access tokens were deprecated in December 2025. Verified account authentication and encrypted token storage are required."},
 {id:"whoop",name:"WHOOP",kind:"oauth",status:"blocked",canConnect:false,detail:"WHOOP supports OAuth 2.0, but requires a registered developer app, requested scopes, verified account authentication and encrypted token storage."},
 {id:"google_health",name:"Google Health",kind:"restricted_oauth",status:"review_required",canConnect:false,detail:"Google Health API replaces legacy Fitbit Web API. Access requires Google OAuth 2.0 and a privacy/security review for restricted health scopes."},
 {id:"garmin",name:"Garmin Connect",kind:"partner_api",status:"approval_required",canConnect:false,detail:"Garmin Health API access requires Garmin partner approval and approved credentials."},
 {id:"samsung_health",name:"Samsung Health",kind:"native",status:"via_health_connect",canConnect:false,detail:"Samsung Health data can be shared through Android Health Connect where the user enables it. This becomes available after the native Health Connect integration is shipped; the separate Samsung SDK has partner requirements."},
 {id:"fitbit",name:"Fitbit Web API",kind:"retired",status:"retired",canConnect:false,detail:"Legacy Fitbit Web API and OAuth endpoints were turned off on 2 November 2026. New integrations should use Google Health API, subject to restricted-scope review."},
 {id:"google_fit",name:"Google Fit",kind:"deprecated",status:"use_health_connect",canConnect:false,detail:"Google Fit APIs are being deprecated in 2026. Use Android Health Connect for on-device Android data."}
];
export default {async fetch(req,env){
 const pathname=new URL(req.url).pathname;
 if(!["/api/account","/api/account/profile","/api/account/fitness"].includes(pathname))return reply({error:"Not found"},404);
 if(!env.DB||!env.PEPPER||env.PEPPER.length<32)return reply({configured:false,signedIn:false,error:"Account service unavailable"},503);
 const now=Math.floor(Date.now()/1000),token=sessionToken(req);
 try{
  if(pathname==="/api/account"){
   if(req.method==="GET"){
    const row=await sessionAccount(env.DB,token,now);
    return row?reply({configured:true,signedIn:true,phoneLast4:row.phone_last4,phoneVerified:false}):reply({configured:true,signedIn:false,phoneVerified:false},200,"");
   }
   if(req.method!=="POST")return reply({error:"Method not allowed"},405);
   if(req.headers.get("Origin")!==origin)return reply({error:"Invalid request origin"},403);
   if(!req.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"Invalid request"},415);
   const raw=await req.text();if(raw.length>2048)return reply({error:"Invalid request"},400);let b;try{b=JSON.parse(raw)}catch{return reply({error:"Invalid request"},400)}
   if(!b||typeof b!=="object")return reply({error:"Invalid request"},400);
   if(b.action==="logout"){if(/^[a-f0-9]{64}$/.test(token))await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();return reply({signedIn:false},200,"")}
   if(b.action!=="start"||!["signup","signin"].includes(b.mode)||typeof b.phone!=="string"||!(/^\+91[6-9]\d{9}$/).test(b.phone)||typeof b.pin!=="string"||!(/^\d{4}$/).test(b.pin))return reply({error:"Enter a valid mobile number and four-digit PIN."},400);
   const ip=req.headers.get("CF-Connecting-IP");if(!ip)return reply({error:"Account service unavailable"},503);
   const id=await hmac(env,"phone:"+b.phone),ipKey=await hmac(env,"ip:"+ip);
   if(!await limit(env.DB,"ip:"+ipKey,30,3600,now)||!await limit(env.DB,"phone:"+id,5,86400,now))return reply({error:"Too many attempts. Try again later."},429);
   const salt=random(),attempt=await hmac(env,"pin:"+id+":"+salt+":"+b.pin);
   if(b.mode==="signup"){
    if(!await limit(env.DB,"signup:"+ipKey,5,86400,now))return reply({error:"Too many attempts. Try again later."},429);
    if(new Set(b.pin).size===1||["1234","4321","0123","9876"].includes(b.pin))return reply({error:"Choose a less predictable four-digit PIN."},400);
    const result=await env.DB.prepare("INSERT OR IGNORE INTO accounts(phone_key,phone_last4,salt,pin_digest,created_at) VALUES(?,?,?,?,?)").bind(id,b.phone.slice(-4),salt,attempt,now).run();if(result.meta.changes!==1)return reply({error:"Unable to create account. If you already have one, sign in."},409);
   }else{
    const account=await env.DB.prepare("SELECT salt,pin_digest FROM accounts WHERE phone_key=?").bind(id).first();const check=await hmac(env,"pin:"+id+":"+(account?.salt||salt)+":"+b.pin);if(!account||!equal(check,account.pin_digest))return reply({error:"Mobile number or PIN is incorrect."},401);
   }
   const next=random();await env.DB.batch([env.DB.prepare("DELETE FROM sessions WHERE expires_at<=?").bind(now),env.DB.prepare("DELETE FROM limits WHERE expires_at<=?").bind(now),env.DB.prepare("INSERT INTO sessions(token_hash,phone_key,expires_at) VALUES(?,?,?)").bind(await digest(next),id,now+ttl)]);
   return reply({configured:true,signedIn:true,phoneLast4:b.phone.slice(-4),phoneVerified:false},200,next);
  }
  const account=await sessionAccount(env.DB,token,now);
  if(!account)return reply({error:"Sign in to manage your profile and connections."},401);
  if(pathname==="/api/account/profile"){
   if(req.method==="GET"){
    const row=await env.DB.prepare("SELECT display_name,language,activity_level,goals_json,activities_json,unit_system,onboarding_complete,updated_at FROM profiles WHERE phone_key=?").bind(account.phone_key).first();
    return reply({profile:profileShape(row)});
   }
   if(req.method!=="PUT")return reply({error:"Method not allowed"},405);
   if(req.headers.get("Origin")!==origin)return reply({error:"Invalid request origin"},403);
   if(!req.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"Invalid request"},415);
   const raw=await req.text();if(raw.length>4096)return reply({error:"Profile is too large."},413);let p;try{p=JSON.parse(raw)}catch{return reply({error:"Invalid profile."},400)}
   const displayName=typeof p.displayName==="string"?p.displayName.trim():"";
   const language=p.language==="hi"?"hi":p.language==="en"?"en":null;
   const activityLevel=["low","moderate","active","very_active"].includes(p.activityLevel)?p.activityLevel:null;
   const unitSystem=p.unitSystem==="imperial"?"imperial":p.unitSystem==="metric"?"metric":null;
   const goals=Array.isArray(p.goals)?[...new Set(p.goals.filter(x=>goalOptions.includes(x)))]:null;
   const activities=Array.isArray(p.preferredActivities)?[...new Set(p.preferredActivities.filter(x=>activityOptions.includes(x)))]:null;
   if(!displayName||displayName.length>60||!language||!activityLevel||!unitSystem||!goals||goals.length>5||!activities||activities.length>8||typeof p.onboardingComplete!=="boolean")return reply({error:"Complete the required profile fields using the available options."},400);
   await env.DB.prepare("INSERT INTO profiles(phone_key,display_name,language,activity_level,goals_json,activities_json,unit_system,onboarding_complete,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(phone_key) DO UPDATE SET display_name=excluded.display_name,language=excluded.language,activity_level=excluded.activity_level,goals_json=excluded.goals_json,activities_json=excluded.activities_json,unit_system=excluded.unit_system,onboarding_complete=excluded.onboarding_complete,updated_at=excluded.updated_at").bind(account.phone_key,displayName,language,activityLevel,JSON.stringify(goals),JSON.stringify(activities),unitSystem,p.onboardingComplete?1:0,now,now).run();
   return reply({saved:true,profile:{displayName,language,activityLevel,goals,preferredActivities:activities,unitSystem,onboardingComplete:p.onboardingComplete,updatedAt:now}});
  }
  if(pathname==="/api/account/fitness"&&req.method==="GET")return reply({verifiedAccountRequired:true,connections});
  return reply({error:"Method not allowed"},405);
 }catch{return reply({error:"Account service temporarily unavailable."},503)}
}};
