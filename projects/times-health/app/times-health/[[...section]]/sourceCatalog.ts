// Official-source snapshot, verified 2026-12-05. Keep one source of truth for all cards and detail screens.
export const sourceVerifiedOn="2026-12-05";
export const raceSource="https://timeshealthplus.com/times-events/marathon";
export const yogaSource="https://timeshealthplus.com/TH/plans";
export const dietSource="https://timeshealthplus.com/TH/diet-plans";
export const raceEditions=[
 {slug:"bengaluru",city:"Bengaluru",year:2026,date:"2026-12-20",categories:["3K","5K","10K","21K"],source:raceSource+"/bengaluru/2026"},
 {slug:"mumbai",city:"Mumbai",year:2027,date:"2027-02-14",categories:["3K","5K","10K","21K"],source:raceSource+"/mumbai/2027"},
 {slug:"delhi",city:"Delhi",year:2027,date:"2027-03-28",categories:["3K","5K","10K","21K"],source:raceSource+"/delhi/2027"}
] as const;
export const pastRaces=[
 {slug:"hyderabad",city:"Hyderabad",year:2026,date:"2026-10-25",source:"https://m.economictimes.com/news/india/times-internet-half-marathon-hyderabad-celebrating-a-successful-race-and-the-people-behind-it/articleshow/135354745.cms"},
 {slug:"delhi-2026",city:"Delhi",year:2026,date:"2026-03-29",source:raceSource+"/delhi/2026"}
] as const;
export function raceDate(date:string){return new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Kolkata"}).format(new Date(date+"T00:00:00+05:30"))}
export function upcomingRaces(now=new Date()){const today=new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:"Asia/Kolkata"}).format(now);return raceEditions.filter(r=>r.date>=today)}
export const yogaImage=(id:number)=>"https://static.toiimg.com/photo/imgsize-12345%2Cmsid-"+id+"/"+id+".jpg";
export const runPhoto={url:"https://static.toiimg.com/thumb/msid-130642893%2Cimgsize-838452%2Cwidth-400%2Cheight-225%2Cresizemode-4/left-to-right-shivpratap-prajapati-shubham-kumar-and-anil-jindal.jpg",source:"https://timesofindia.indiatimes.com/india/experience-meets-performance-in-3039-age-group-10k-mens-category/articleshow/130642868.cms",caption:"Delhi 2026 · 10K race highlights"};
export const yogaPrograms=[
 {slug:"daily-asana",name:"Daily Yoga Asana Sessions",teacher:"Apurva & Shynee",description:"Daily guided asana practice focused on flexibility and strength.",image:yogaImage(121644504),source:yogaSource},
 {slug:"pranayama",name:"Weekly Pranayama & Meditation",teacher:"The Yoga Institute",description:"Guided breathwork and meditation.",image:yogaImage(121644509),source:yogaSource},
 {slug:"mobility",name:"Joint Health & Mobility Bootcamp",teacher:"The Yoga Institute",description:"Guided mobility and posture practice.",image:yogaImage(121644507),source:yogaSource},
 {slug:"nutrition",name:"Holistic Nutrition & Mindful Eating for Weight Loss",teacher:"The Yoga Institute",description:"Mindful eating and sustainable habits.",image:yogaImage(121644506),source:yogaSource},
 {slug:"meditation",name:"Masterclass on Yogic Meditation & Inner Healing",teacher:"Yogacharya Surakshit Goswami",description:"Explore the official yogic meditation masterclass.",image:yogaImage(121644505),source:yogaSource}
] as const;
export const dietPhoto={url:"/brands/diet-hero.webp",source:dietSource,alt:"Times Health+ personalised Indian diet plans built around home-cooked meals"};
export const dietGoals=[
 {id:"weight-loss",label:"Lose weight",headline:"Personalised care for your weight-loss journey",summary:"Stubborn weight and frequent cravings can slow your progress.",points:["Protein at every meal, so you stay full","Smaller portions of the foods you already eat","Meal timing that fits your work day","Practical everyday food swaps"]},
 {id:"pcos",label:"Manage PCOS",headline:"Personalised care for your PCOS journey",summary:"Irregular periods, weight changes and frequent cravings can make PCOS difficult to manage.",points:["Steady meals to calm sugar spikes","Fewer refined carbs, more fibre","Regular meal times to settle cravings","One sustainable food swap at a time"]},
 {id:"blood-sugar",label:"Manage blood sugar",headline:"Better blood sugar control",summary:"High blood sugar can affect your energy and make everyday food choices harder.",points:["Carbs paired with protein and fibre","A katori of rice, not a plate","Meals timed around your medicine","Practical Indian home-food adjustments"]},
 {id:"thyroid",label:"Support thyroid health",headline:"Support your thyroid health",summary:"Thyroid imbalances can affect your weight, energy levels and hair health.",points:["Breakfast timed after your tablet","Iron, zinc and protein in daily meals","Energy-steady snacks for the afternoon","Weekly check-ins around your routine"]},
 {id:"gut-health",label:"Improve gut health",headline:"Better gut health",summary:"Frequent bloating, acidity and digestive discomfort can make everyday eating difficult.",points:["Spot your trigger foods together","Smaller, earlier dinners","Gut-friendly curd, buttermilk and fibre","Gentle adjustments that fit home cooking"]}
] as const;
export const dietConditions=[
 "Weight loss","PCOS / PCOD","Type 2 diabetes","Pre-diabetes","Thyroid","New mothers",
 "Iron deficiency","IBS","Acidity / GERD","B12 deficiency","Acne","Hypertension",
 "Fatty liver","High cholesterol","Hair fall","Weak immunity"
] as const;
export const dietSampleDay={
 label:"Week 1 sample day · Monday",
 fibre:"22 g fibre",
 total:"1,400 kcal sample",
 meals:[
  {time:"7:30 AM",slot:"Breakfast",dish:"Jeera water + soaked almonds",kcal:"280 kcal"},
  {time:"10:30 AM",slot:"Mid-morning",dish:"Oats chilla, mint chutney, curd",kcal:"140 kcal"},
  {time:"1:00 PM",slot:"Lunch",dish:"Rajma, jeera rice, kachumber",kcal:"480 kcal"},
  {time:"4:30 PM",slot:"Snack",dish:"Bhuna chana + masala chai, no sugar",kcal:"110 kcal"},
  {time:"7:30 PM",slot:"Dinner",dish:"Palak paneer, 2 phulka, dahi",kcal:"390 kcal"}
 ]
} as const;
export const dietMealSwaps=[
 {id:"samosa",swap:"Baked samosa",insteadOf:"Deep-fried samosa",saves:"Saves ~150 kcal",tip:"Keep the flavour and crunch while cutting excess frying oil."},
 {id:"chana-chaat",swap:"Roasted chana chaat",insteadOf:"Fried namkeen or evening fritters",saves:"Saves ~140 kcal",tip:"Adds plant protein and fibre to settle late-afternoon cravings."},
 {id:"sprouts-chaat",swap:"Sprouts chaat",insteadOf:"Heavy tea-time snack",saves:"Saves ~150 kcal",tip:"Fresh, high-fibre snack with onion, tomato, lemon and chaat masala."}
] as const;
export const dietPlans=[
 {id:"kickstart",name:"Kickstart",tag:"Starter support",summary:"Structured weekly guidance to build sustainable Indian home-food habits.",highlights:["4 dietitian consultations","Weekly personalised meal plan","Daily WhatsApp support","Audio consultations"],source:dietSource},
 {id:"transform",name:"Transform",tag:"Most comprehensive 12-week cadence",summary:"Deeper 1-on-1 dietitian support with blood-work review and pause flexibility.",highlights:["12 personal dietitian consultations","Weekly personalised meal plan","Daily WhatsApp support","Blood-work review","One-time pause facility (15 days)","No Cost EMI available"],source:dietSource},
 {id:"transform-plus",name:"Transform+",tag:"Extended video-led care",summary:"Long-term clinical nutrition partnership with video consultations and extended pause cover.",highlights:["24 personal dietitian consultations","Weekly personalised meal plan","Daily WhatsApp support","Video consultations","Blood-work review","Two-time pause facility (30 days)","No Cost EMI available"],source:dietSource}
] as const;
export const dietJourneySteps=[
 {step:"01",title:"Tell us about yourself",detail:"Share your health details, food habits and goals so your dietitian understands your needs."},
 {step:"02",title:"Talk to your dietitian",detail:"Connect 1-on-1 with a certified dietitian to discuss your health, routine and food preferences."},
 {step:"03",title:"Get your weekly meal plan",detail:"Receive a personalised plan built around your daily schedule and home-cooked Indian meals."},
 {step:"04",title:"Track, review and improve",detail:"Monitor progress with weekly reviews and daily WhatsApp support from your dietitian."}
] as const;
export const dietComparison=[
 {point:"Pace",timesHealth:"No crash diets",others:"Crash diets"},
 {point:"Food",timesHealth:"Your own home food",others:"Special, costly meals"},
 {point:"Supplements",timesHealth:"None needed",others:"May be pushed"},
 {point:"Your reports",timesHealth:"Reviewed 1-on-1 weekly",others:"Group check-ins"},
 {point:"Medical approach",timesHealth:"No steroids or medicines",others:"Can be medicine-led"},
 {point:"Festivals & travel",timesHealth:"Guides built in",others:"Plan gets disrupted"},
 {point:"Calories & macros",timesHealth:"Calculated for you",others:"General targets"}
] as const;
export const dietFaqs=[
 {q:"What happens on the free 15-minute call?",a:"A dietitian asks about your goal, health reports and food habits, answers your questions, and suggests the plan that fits. Confirm current call slots on the official Times Health+ page."},
 {q:"Will I speak to a real dietitian?",a:"Yes. You have 1-on-1 consultations with a qualified dietitian who understands your goals, answers your questions and guides your weekly plan."},
 {q:"How is this actually personalised?",a:"Your plan is created by a qualified dietitian after understanding your routine, food preferences, regional cuisine, health conditions, goals and lifestyle — built around Indian meals you already eat, not a generic PDF."},
 {q:"Do you offer personalised meal plans for specific health conditions?",a:"Yes. Specialised dietitians customise plans around your individual blood reports and needs for conditions including weight loss, PCOS/PCOD, diabetes, thyroid, hypertension, fatty liver and more."}
] as const;

