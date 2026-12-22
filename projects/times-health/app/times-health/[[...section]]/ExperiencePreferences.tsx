"use client";
import {createContext,useContext,useEffect,useState} from "react";
import {Sun,Sunrise,Moon,Sunset} from "lucide-react";
import s from "./experiencePreferences.module.css";
type Phase="morning"|"afternoon"|"evening"|"night";
type Mode="cinematic"|"balanced"|"essential";
type PhasePref=Phase|"auto";type ModePref=Mode|"auto";
const defaults={phase:"morning" as Phase,mode:"cinematic" as Mode,phasePref:"auto" as PhasePref,modePref:"auto" as ModePref,setPhase:(_:PhasePref)=>{},setMode:(_:ModePref)=>{}};
const Context=createContext(defaults);
function timePhase():Phase{const hour=new Date().getHours();return hour>=5&&hour<12?"morning":hour>=12&&hour<17?"afternoon":hour>=17&&hour<21?"evening":"night"}
export function ExperienceProvider({children}:{children:React.ReactNode}){
 const [clock,setClock]=useState<Phase>("morning");const [capability,setCapability]=useState<Mode>("cinematic"); const [phasePref,setPhase]=useState<PhasePref>("auto");const [modePref,setMode]=useState<ModePref>("auto");
 useEffect(()=>{const m=matchMedia("(prefers-reduced-motion: reduce)");const sync=()=>{setClock(timePhase());const n=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean;effectiveType?:string}};const low=n.connection?.saveData||/^(slow-2g|2g)$/.test(n.connection?.effectiveType||"");setCapability(m.matches||low?"essential":(n.deviceMemory!==undefined&&n.deviceMemory<3)?"balanced":"cinematic")};sync();m.addEventListener("change",sync);const id=setInterval(sync,60000);return()=>{m.removeEventListener("change",sync);clearInterval(id)}},[]);
 const phase=phasePref==="auto"?clock:phasePref;const mode=capability==="essential"?"essential":modePref==="auto"?capability:modePref;
 return <Context.Provider value={{phase,mode,phasePref,modePref,setPhase,setMode}}><div data-visual-mode={mode} data-day-phase={phase} className={s.environment}>{children}</div></Context.Provider>
}
export const useExperience=()=>useContext(Context);
export function LivingIntro(){const {phase}=useExperience();const copy={morning:["Good morning","Start your day with movement and mindful habits.",Sunrise],afternoon:["Good afternoon","Make time for your health and daily activity.",Sun],evening:["Good evening","Stay active, unwind and plan your care.",Sunset],night:["Good evening","Prepare for restful sleep and a healthier tomorrow.",Moon]} as const;const [greeting,headline,Icon]=copy[phase];return <div className={s.intro} data-living-intro><div><p><Icon size={17}/>{greeting}</p><h1>Your health & wellbeing</h1><span>{headline}</span></div></div>}
