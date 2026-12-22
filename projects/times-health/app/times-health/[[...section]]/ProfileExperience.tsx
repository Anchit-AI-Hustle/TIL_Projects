"use client";

import {useEffect,useState} from "react";
import {Activity,ArrowRight,CheckCircle2,Clock3,LockKeyhole,Smartphone,Watch} from "lucide-react";
import styles from "./profileExperience.module.css";

type Profile={
 displayName:string;language:"en"|"hi";activityLevel:"low"|"moderate"|"active"|"very_active";
 goals:string[];preferredActivities:string[];unitSystem:"metric"|"imperial";onboardingComplete:boolean;updatedAt:number|null;
};
type Connection={id:string;name:string;kind:string;status:string;canConnect:boolean;detail:string};
const defaults:Profile={displayName:"",language:"en",activityLevel:"moderate",goals:[],preferredActivities:[],unitSystem:"metric",onboardingComplete:false,updatedAt:null};
const goals=[["build_consistency","Build a consistent routine"],["improve_fitness","Improve overall fitness"],["run_5k","Prepare for a 5K"],["run_10k","Prepare for a 10K"],["strength","Build strength"],["flexibility","Improve flexibility"],["better_sleep","Improve sleep routine"],["stress_management","Manage everyday stress"],["general_wellbeing","Support everyday wellbeing"]];
const activities=[["walking","Walking"],["running","Running"],["yoga","Yoga"],["strength","Strength training"],["cycling","Cycling"],["swimming","Swimming"],["sports","Sports"],["meditation","Meditation"]];
const statusLabel:Record<string,string>={device_permission:"Device permission",native_integration_required:"Native integration required",blocked:"Not enabled",approval_required:"Partner approval required",native_sdk_required:"Native SDK required",use_health_connect:"Use Health Connect",review_required:"Privacy review required",retired:"Retired",via_health_connect:"Via Health Connect"};

export default function ProfileExperience(){
 const [profile,setProfile]=useState<Profile>(defaults),[connections,setConnections]=useState<Connection[]>([]),[step,setStep]=useState(1),[editing,setEditing]=useState(false),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 useEffect(()=>{
  let active=true;
  Promise.all([
   fetch("/api/account/profile",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load your profile.");return d.profile as Profile}),
   fetch("/api/account/fitness",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load connection options.");return d.connections as Connection[]})
  ]).then(([p,c])=>{if(!active)return;setProfile({...defaults,...p});setConnections(Array.isArray(c)?c:[]);setStep(p?.displayName?2:1);}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Profile service is unavailable.")}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[]);
 function toggle(field:"goals"|"preferredActivities",value:string){setProfile(p=>({...p,[field]:p[field].includes(value)?p[field].filter(x=>x!==value):[...p[field],value]}))}
 async function save(complete:boolean){
  setError("");setMessage("");
  if(!profile.displayName.trim()){setError("Add the name you want us to use.");setStep(1);return}
  if(profile.displayName.trim().length>60){setError("Keep your display name within 60 characters.");return}
  setSaving(true);
  try{
   const response=await fetch("/api/account/profile",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({...profile,displayName:profile.displayName.trim(),onboardingComplete:complete})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Profile could not be saved.");
   setProfile({...defaults,...data.profile});setEditing(false);setStep(2);setMessage(complete?"Your profile is ready. You can update it any time.":"Your progress has been saved. Finish setup when you are ready.");
  }catch(e){setError(e instanceof Error?e.message:"Profile could not be saved.")}finally{setSaving(false)}
 }
 if(loading)return <section className={styles.root} aria-busy="true"><p role="status">Loading your profile and connection options…</p></section>;
 const onboarding=!profile.onboardingComplete&&!editing;
 const showForm=onboarding||editing;
 return <div className={styles.root} data-profile-experience>
  <header className={styles.header}><div className={styles.avatar}>{profile.displayName.trim()?profile.displayName.trim().slice(0,1).toUpperCase():"+"}</div><div><p className={styles.kicker}>{onboarding?"PERSONALISE YOUR EXPERIENCE":"YOUR ACCOUNT"}</p><h2>{onboarding?"Let's set up your profile":profile.displayName||"Your profile"}</h2><p>{onboarding?"A few details help tailor your wellness experience. You can change these later.":"Your preferences and connected fitness services."}</p></div></header>
  {showForm?<section className={styles.panel}>
   <div className={styles.steps}><span aria-current={step===1?"step":undefined}>1. About you</span><span aria-current={step===2?"step":undefined}>2. Your routine</span></div>
   {step===1?<div className={styles.form}>
    <label htmlFor="profile-name">What should we call you?</label><input id="profile-name" autoComplete="given-name" maxLength={60} value={profile.displayName} onChange={e=>setProfile(p=>({...p,displayName:e.target.value}))} placeholder="Your name"/>
    <label htmlFor="profile-language">Preferred language</label><select id="profile-language" value={profile.language} onChange={e=>setProfile(p=>({...p,language:e.target.value as Profile["language"]}))}><option value="en">English</option><option value="hi">हिन्दी</option></select>
    <p className={styles.hint}>We only ask for basic profile details here. You do not need to provide your date of birth, gender, diagnosis or medication information.</p>
    <div className={styles.actions}><button type="button" onClick={()=>void save(false)} disabled={saving}>Save progress</button><button type="button" onClick={()=>setStep(2)}>Continue <ArrowRight size={17}/></button></div>
   </div>:<div className={styles.form}>
    <label htmlFor="profile-activity">Current activity level</label><select id="profile-activity" value={profile.activityLevel} onChange={e=>setProfile(p=>({...p,activityLevel:e.target.value as Profile["activityLevel"]}))}><option value="low">Getting started</option><option value="moderate">Moderately active</option><option value="active">Active</option><option value="very_active">Very active</option></select>
    <fieldset><legend>What would you like to focus on? <small>Choose up to five</small></legend><div className={styles.choices}>{goals.map(([id,label])=><label key={id}><input type="checkbox" checked={profile.goals.includes(id)} disabled={!profile.goals.includes(id)&&profile.goals.length>=5} onChange={()=>toggle("goals",id)}/><span>{label}</span></label>)}</div></fieldset>
    <fieldset><legend>Which activities do you enjoy?</legend><div className={styles.choices}>{activities.map(([id,label])=><label key={id}><input type="checkbox" checked={profile.preferredActivities.includes(id)} onChange={()=>toggle("preferredActivities",id)}/><span>{label}</span></label>)}</div></fieldset>
    <label htmlFor="profile-units">Measurement units</label><select id="profile-units" value={profile.unitSystem} onChange={e=>setProfile(p=>({...p,unitSystem:e.target.value as Profile["unitSystem"]}))}><option value="metric">Metric (km, kg)</option><option value="imperial">Imperial (mi, lb)</option></select>
    <div className={styles.actions}><button type="button" className={styles.secondary} onClick={()=>setStep(1)}>Back</button><button type="button" onClick={()=>void save(true)} disabled={saving}>{saving?"Saving…":"Complete profile"} <CheckCircle2 size={17}/></button></div>
   </div>}
  </section>:<section className={styles.panel}>
   <div className={styles.profileSummary}><div><span>Display name</span><strong>{profile.displayName}</strong></div><div><span>Language</span><strong>{profile.language==="hi"?"हिन्दी":"English"}</strong></div><div><span>Activity level</span><strong>{{low:"Getting started",moderate:"Moderately active",active:"Active",very_active:"Very active"}[profile.activityLevel]}</strong></div><div><span>Units</span><strong>{profile.unitSystem==="metric"?"Metric":"Imperial"}</strong></div></div>
   <div className={styles.summaryGroup}><h3>Your goals</h3><p>{profile.goals.length?profile.goals.map(id=>goals.find(x=>x[0]===id)?.[1]||id).join(" · "):"No goals selected yet."}</p></div>
   <div className={styles.summaryGroup}><h3>Preferred activities</h3><p>{profile.preferredActivities.length?profile.preferredActivities.map(id=>activities.find(x=>x[0]===id)?.[1]||id).join(" · "):"No activities selected yet."}</p></div>
   <button type="button" className={styles.edit} onClick={()=>setEditing(true)}>Edit profile</button>
  </section>}
  <section className={styles.panel} data-fitness-connections>
   <div className={styles.sectionHead}><div><p className={styles.kicker}>FITNESS DATA SOURCES</p><h3>Connect your fitness apps</h3><p>Bring supported activity data together. You choose what to connect and can revoke access.</p></div><Watch size={25}/></div>
   <div className={styles.connectionList}>
    {connections.map(item=><article className={styles.connection} key={item.id}>
     <div className={styles.connectionIcon}>{item.kind==="native"?<Smartphone size={20}/>:<Activity size={20}/>}</div>
     <div className={styles.connectionCopy}><strong>{item.name}</strong><span>{item.detail}</span></div>
     <span className={styles.status}><Clock3 size={13}/>{statusLabel[item.status]||item.status}</span>
     <span className={styles.locked}><LockKeyhole size={14}/>{item.canConnect?"Connect account":"Connection not enabled"}</span>
    </article>)}
   </div>
   <p className={styles.privacy}><LockKeyhole size={16}/> Your current account uses an unverified preview sign-in. Third-party health-data OAuth connections remain disabled until verified account authentication, provider credentials and encrypted token storage are in place. We will not show a fake “Connected” state.</p>
   <p className={styles.privacy}>On iPhone, Apple Health access is granted through HealthKit in a compatible native build. On Android, use Health Connect. The browser cannot request either native permission.</p>
  </section>
  {message&&<p className={styles.success} role="status">{message}</p>}
  {error&&<p className={styles.error} role="alert">{error}</p>}
  <p className={styles.disclaimer}>This preview profile stores basic preferences only. It is not a medical record and must not be used to store clinical or sensitive health information.</p>
 </div>;
}
