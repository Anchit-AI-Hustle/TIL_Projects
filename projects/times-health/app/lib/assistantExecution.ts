export type ReminderKind="move"|"stand"|"water"|"bp"|"medicine"|"sleep";
export type ReminderRule={enabled:boolean;time:string};
export type ReminderSchedule=Record<ReminderKind,ReminderRule>;
export type AssistantAction={type:"save_reminder_schedule";label:string;rules:ReminderSchedule};
const STORAGE_KEY="th-personal-care-v1";
const definitions:[ReminderKind,string,number][]=[["move","Movement break",5200],["stand","Stand or change position",5201],["water","Hydration check",5202],["bp","Blood pressure check",5203],["medicine","Medication reminder",5204],["sleep","Wind-down routine",5205]];
export function timeAfter(time:string,minutes:number){const [h,m]=time.split(":").map(Number);const total=((h*60+m+minutes)%1440+1440)%1440;return String(Math.floor(total/60)).padStart(2,"0")+":"+String(total%60).padStart(2,"0")}
export function buildRoutineAction(wakeTime:string,bedTime:string):AssistantAction{
 const rules:ReminderSchedule={
  move:{enabled:true,time:timeAfter(wakeTime,45)},
  stand:{enabled:false,time:timeAfter(wakeTime,180)},
  water:{enabled:true,time:timeAfter(wakeTime,90)},
  bp:{enabled:false,time:"08:00"},
  medicine:{enabled:false,time:"09:00"},
  sleep:{enabled:true,time:timeAfter(bedTime,-30)}
 };
 return {type:"save_reminder_schedule",label:"Save 3 daily routine reminders",rules};
}
export async function executeAssistantAction(action:AssistantAction):Promise<string>{
 if(action.type!=="save_reminder_schedule")throw new Error("Unsupported assistant action.");
 for(const [id] of definitions){const rule=action.rules[id];if(!rule||typeof rule.enabled!=="boolean"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(rule.time))throw new Error("The proposed reminder schedule is invalid.");}
 localStorage.setItem(STORAGE_KEY,JSON.stringify(action.rules));
 window.dispatchEvent(new Event("th-personal-care-updated"));
 const cap=(window as Window&{Capacitor?:{isNativePlatform?:()=>boolean;Plugins?:{LocalNotifications?:{cancel:(v:{notifications:{id:number}[]})=>Promise<unknown>;requestPermissions:()=>Promise<{display:string}>;schedule:(v:{notifications:{id:number;title:string;body:string;schedule:{on:{hour:number;minute:number};repeats:boolean}}[]})=>Promise<unknown>}}}}).Capacitor;
 const plugin=cap?.isNativePlatform?.()?cap.Plugins?.LocalNotifications:undefined;
 if(!plugin)return "Your three reminders were saved on this device. On the website, export them to your calendar to receive alerts when the site is closed.";
 try{
  await plugin.cancel({notifications:definitions.map(([, ,id])=>({id}))});
  const enabled=definitions.filter(([kind])=>action.rules[kind].enabled);
  if(!enabled.length)return "Your reminder preferences were saved; all native alerts are turned off.";
  const permission=await plugin.requestPermissions();
  if(permission.display!=="granted")return "Your reminder preferences were saved, but notification permission was not granted. Enable notifications or export the schedule to your calendar.";
  await plugin.schedule({notifications:enabled.map(([kind,label,id])=>{const [hour,minute]=action.rules[kind].time.split(":").map(Number);return {id,title:"Times Health+",body:label,schedule:{on:{hour,minute},repeats:true}}})});
  return "Your three daily reminders were saved and scheduled on this device.";
 }catch{return "Your reminder preferences were saved on this device, but native notification scheduling failed. Check notification permissions and try again.";}
}

export type RoutineConversationPlan={mode:"clarify"|"action";answer:string;action?:AssistantAction};
export function planRoutineConversation(messages:string[]):RoutineConversationPlan|null{
 const conversation=messages.slice(-9).join("\n");
 const intent=/\b(set|create|plan|build|organise|organize|schedule|help me with)\b.{0,50}\b(daily )?(routine|reminder|habit|schedule)\b|\b(daily routine|my routine)\b|\b(roz ka routine|daily ka routine)\b/i.test(conversation);
 if(!intent)return null;
 const wake=conversation.match(/\b(?:wake(?:\s+up)?|get\s+up|uth(?:ta|ti)?|uthne)\b.{0,24}?(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?/i);
 const bed=conversation.match(/\b(?:sleep|bed(?:time)?|so(?:ta|ti)?|sone)\b.{0,24}?(\d{1,2})(?::([0-5]\d))?\s*(am|pm)?/i);
 const normalise=(match:RegExpMatchArray|null,defaultPeriod:"am"|"pm")=>{
  if(!match)return null;
  let hour=Number(match[1]),minute=Number(match[2]||0);
  const suffix=((match[3]||defaultPeriod).toLowerCase());
  if(suffix==="pm"&&hour<12)hour+=12;
  if(suffix==="am"&&hour===12)hour=0;
  if(hour>23||minute>59)return null;
  return String(hour).padStart(2,"0")+":"+String(minute).padStart(2,"0");
 };
 const wakeTime=normalise(wake,"am"),bedTime=normalise(bed,"pm");
 if(!wakeTime||!bedTime)return {mode:"clarify",answer:"Absolutely. I can help build and save a practical daily routine rather than just send you to another page. What time do you usually wake up and go to bed? You can reply naturally, for example: “I wake at 6:30 am and sleep at 10:30 pm.”"};
 const action=buildRoutineAction(wakeTime,bedTime);
 return {mode:"action",action,answer:"Based on your timings, I’ve prepared three optional reminders: movement at "+action.rules.move.time+", hydration at "+action.rules.water.time+", and a wind-down routine at "+action.rules.sleep.time+". Medication and blood-pressure reminders are left off; those should follow your own instructions. Review and save this schedule below."};
}
