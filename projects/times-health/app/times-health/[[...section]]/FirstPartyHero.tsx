import Link from "next/link";
import {ArrowLeft,ArrowRight,CalendarDays,Users,Apple} from "lucide-react";
import CinematicMedia from "./CinematicMedia";
import {yogaPrograms,yogaSource,raceSource,runPhoto,upcomingRaces,raceDate,dietSource,dietPhoto} from "./sourceCatalog";
import s from "./firstPartyHero.module.css";
export default function FirstPartyHero({theme}:{theme:"yoga"|"run"|"nutrition"}){
 const yoga=theme==="yoga";const nutrition=theme==="nutrition";const race=upcomingRaces()[0];
 return <section className={s.shell} data-vertical={theme} data-service-landing={theme} data-first-party-hero={theme}>
 <Link className={s.back} href="/explore"><ArrowLeft size={16}/> Explore services</Link>
 <div className={s.hero}>
 <div className={s.copy}><div className={s.brand}>{yoga?<img src="/brands/timeshealth.svg" alt="TimesHealth+" style={{width:148,height:"auto"}}/>:nutrition?<><img src="/brands/timeshealth.svg" alt="TimesHealth+" style={{width:148,height:"auto"}}/><span>DIET PLANS</span></>:<><img src="/brands/times-internet.webp" alt="Times Internet" style={{width:155,height:"auto",objectFit:"contain"}}/><span>HALF MARATHON</span></>}</div>
 <h1>{yoga?"Daily online yoga classes":nutrition?"Personalised Indian diet plans":"Your next finish line."}</h1>
 <p>{yoga?"Make time for movement, breathwork and calm with expert-led yoga.":nutrition?"Certified dietitians build weekly plans around your home-cooked Indian meals, routine and blood reports — with daily WhatsApp support.":"Discover city editions, select your race distance and start preparing for the day."}</p>
 {yoga?<div className={s.instructors}><Users size={19}/><div><strong>Apurva Tilwani & Shynee Narang</strong><small>Daily yoga instructors</small></div></div>:nutrition?<div className={s.instructors}><Apple size={19}/><div><strong>1-on-1 certified dietitians</strong><small>Weekly consultations · Daily WhatsApp support · Home food</small></div></div>:race?<Link href={"/times-health/run/"+race.slug} className={s.instructors}><CalendarDays size={19}/><div><strong>{race.city} · {raceDate(race.date)}</strong><small>Next scheduled race</small></div><ArrowRight size={17}/></Link>:null}
 <div className={s.actions}><a href={yoga?yogaSource:nutrition?dietSource:"#race-catalogue"} target={yoga||nutrition?"_blank":undefined} rel={yoga||nutrition?"noopener noreferrer":undefined} className={s.primary}>{yoga?"Explore classes & plans":nutrition?"Explore plans on Times Health+":"Find a race"}<ArrowRight size={19}/></a><a href={yoga?"#yoga-programmes":nutrition?"#diet-experience":raceSource} className={s.secondary}>{yoga?"Browse programmes":nutrition?"Explore goals & sample day":"Event highlights"}</a></div>
 </div>
 <div className={s.visual}><CinematicMedia src={yoga?yogaPrograms[0].image:nutrition?dietPhoto.url:runPhoto.url} alt={yoga?yogaPrograms[0].name:nutrition?dietPhoto.alt:"Delhi 2026 Times Internet Half Marathon coverage"} theme={theme} kind={yoga?"art":"photo"} priority/><div className={s.tag}>{yoga?"Daily Yoga Asana Sessions":nutrition?"Dietitian-led · Everyday Indian home food":"Delhi 2026 · Race highlights"}</div></div>
 </div>
 <div className={s.source}><a href={yoga?yogaSource:nutrition?dietSource:runPhoto.source} target="_blank" rel="noopener noreferrer">{yoga?"Times Health+ programme imagery":nutrition?"Times Health+ personalised diet plans":"Times of India event photography"}</a></div>
 </section>
}
