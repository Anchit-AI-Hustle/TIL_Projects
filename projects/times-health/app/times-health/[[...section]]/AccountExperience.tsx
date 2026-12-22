"use client";

import {useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {ShieldCheck,ArrowRight,RefreshCw,LogOut} from "lucide-react";
import ProfileExperience from "./ProfileExperience";
import s from "./wellbeing.module.css";

type AccountState={configured:boolean;signedIn:boolean;phoneLast4?:string;phoneVerified?:boolean};


export default function AccountExperience(){
 const [mode,setMode]=useState<"signin"|"signup">("signin");
 const [phone,setPhone]=useState("");
 const [pin,setPin]=useState("");
 const [confirm,setConfirm]=useState("");
 const [otp,setOtp]=useState("");
 const [step,setStep]=useState<"details"|"otp">("details");
 const [configured,setConfigured]=useState<boolean|null>(null);
 const [signedIn,setSignedIn]=useState(false);
 const [last4,setLast4]=useState("");
 const [phoneVerified,setPhoneVerified]=useState(false);
 const [busy,setBusy]=useState(false);
 const [checking,setChecking]=useState(true);
 const [error,setError]=useState("");

 const refresh=useCallback(async()=>{
  setChecking(true);
  try{
   const response=await fetch("/api/account",{cache:"no-store"});
   const data=await response.json() as AccountState;
   if(!response.ok)throw new Error("Account status could not be checked.");
   setConfigured(data.configured===true);
   setSignedIn(data.signedIn===true);
   setLast4(typeof data.phoneLast4==="string"?data.phoneLast4:"");
   setPhoneVerified(data.phoneVerified===true);
   setError("");
  }catch(e){
   setConfigured(false);
   setError(e instanceof Error?e.message:"Account service is temporarily unavailable.");
  }finally{setChecking(false)}
 },[]);

 useEffect(()=>{void refresh()},[refresh]);

 function reset(next:"signin"|"signup"){
  setMode(next);setStep("details");setPin("");setConfirm("");setOtp("");setError("");
 }

 async function submit(action:"start"|"verify"|"logout"){
  setError("");
  if(action!=="logout"&&(!/^[6-9]\d{9}$/.test(phone)||!/^\d{4}$/.test(pin))){
   setError("Enter a valid 10-digit Indian mobile number and a four-digit PIN.");return;
  }
  if(action==="start"&&mode==="signup"&&pin!==confirm){setError("Your PINs do not match.");return}
  setBusy(true);
  try{
   const response=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(action==="logout"?{action}:{action,mode,phone:"+91"+phone,pin,otp})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Account request failed.");
   if(action==="logout"){
    setSignedIn(false);setLast4("");setPhoneVerified(false);reset("signin");
   }else if(data.otpRequired===true){
    setStep("otp");setOtp("");
   }else if(data.signedIn===true){
    setSignedIn(true);setLast4(typeof data.phoneLast4==="string"?data.phoneLast4:"");setPhoneVerified(data.phoneVerified===true);
    setPin("");setConfirm("");setOtp("");setPhone("");setStep("details");
   }else throw new Error("The account service returned an incomplete sign-in response.");
  }catch(e){
   setError(e instanceof Error?e.message:"Account service unavailable.");
   if(action==="verify"){setStep("details");setOtp("")}
  }finally{setBusy(false)}
 }

 return <div className={s.page} data-account-experience>
  <section className={s.hero}>
   <ShieldCheck size={26}/>
   <h1>{signedIn?"Your Times Health+ space":"Welcome to Times Health+"}</h1>
   <p>{signedIn?"Your account is active. Choose a feature to continue.":"Sign in or create an account using your mobile number and a four-digit PIN."}</p>
   {signedIn&&<span>{phoneVerified?"Verified mobile account":"Preview account · mobile ownership not verified"}{last4?" · ending "+last4:""}</span>}
  </section>

  {signedIn?<section className={s.panel} data-account-home>
   <ProfileExperience/>
   <div className={s.accountActions}>
    <Link href="/explore">Explore all services <ArrowRight size={17}/></Link>
    <button type="button" disabled={busy} onClick={()=>void submit("logout")}><LogOut size={17}/>{busy?"Signing out…":"Sign out"}</button>
   </div>
  </section>:<section className={s.panel}>
   <div className={s.topics}>
    <button type="button" aria-pressed={mode==="signin"} onClick={()=>reset("signin")} disabled={busy}>Sign in</button>
    <button type="button" aria-pressed={mode==="signup"} onClick={()=>reset("signup")} disabled={busy}>Sign up</button>
   </div>
   <h2>{step==="otp"?"Verify your mobile number":mode==="signup"?"Create your account":"Sign in to your account"}</h2>
   {checking&&<p role="status">Checking account availability…</p>}
   {configured===false&&<div role="status"><p>Account service is unavailable. You can continue exploring public features, but sign-in is disabled until the service responds.</p><button type="button" disabled={checking} onClick={()=>void refresh()}><RefreshCw size={16}/> Retry account connection</button></div>}
   <form onSubmit={e=>{e.preventDefault();void submit(step==="details"?"start":"verify")}}>
    {step==="details"?<>
     <label htmlFor="account-phone">Mobile number (+91)</label>
     <input id="account-phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={e=>{const digits=e.target.value.replace(/\D/g,"");setPhone((digits.length===12&&digits.startsWith("91")?digits.slice(2):digits).slice(0,10))}} placeholder="10-digit mobile number" required pattern="[6-9][0-9]{9}"/>
     <label htmlFor="account-pin">{mode==="signup"?"Create four-digit PIN":"Four-digit PIN"}</label>
     <input id="account-pin" type="password" inputMode="numeric" autoComplete={mode==="signup"?"new-password":"current-password"} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,4))} maxLength={4} pattern="[0-9]{4}" required/>
     {mode==="signup"&&<><label htmlFor="account-confirm">Confirm PIN</label><input id="account-confirm" type="password" inputMode="numeric" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value.replace(/\D/g,"").slice(0,4))} maxLength={4} pattern="[0-9]{4}" required/></>}
    </>:<>
     <p>Enter the SMS verification code sent to your mobile number ending in {phone.slice(-4)}.</p>
     <label htmlFor="account-otp">Six-digit SMS code</label>
     <input id="account-otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} pattern="[0-9]{6}" maxLength={6} required/>
     <button type="button" onClick={()=>{setStep("details");setOtp("");setError("")}} disabled={busy}>Change number or request another code</button>
    </>}
    <button type="submit" disabled={busy||checking||configured!==true}>{busy?"Processing…":step==="otp"?"Verify and sign in":mode==="signup"?"Create account":"Sign in"} <ArrowRight size={18}/></button>
   </form>
   <p className={s.note}>This is a PIN-only preview account. Mobile ownership is not verified. Do not use it to store sensitive medical records.</p>
   <Link href="/">Continue browsing without signing in</Link>
   {error&&<p role="alert">{error}</p>}
  </section>}
 </div>;
}
