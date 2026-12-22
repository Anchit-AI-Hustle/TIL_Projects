import assert from "node:assert/strict";
import {chromium} from "playwright";
const origin=process.env.HEALTH_TEST_ORIGIN||"http://127.0.0.1:3000";
const browser=await chromium.launch();
try{
 const context=await browser.newContext({viewport:{width:390,height:844},permissions:["geolocation"],geolocation:{latitude:28.6,longitude:77.2,accuracy:4}});
 const page=await context.newPage();
 await page.goto(origin+"/times-health/health");
 const water=page.locator("[data-activity-dashboard]");
 await water.getByRole("button",{name:"+1 glass",exact:true}).click();
 await water.getByText("250 ml of 2000 ml",{exact:true}).waitFor();
 await page.reload();
 await water.getByText("250 ml of 2000 ml",{exact:true}).waitFor();
 await water.getByRole("button",{name:"Undo",exact:true}).click();
 await water.getByText("0 ml of 2000 ml",{exact:true}).waitFor();
 console.log("PASS hydration add, reload, undo");
 const gps=page.locator("[data-gps-activity]");
 await gps.getByRole("button",{name:"Start GPS activity",exact:true}).click();
 await gps.getByText("GPS connected · keep the app open",{exact:true}).waitFor();
 await gps.getByRole("button",{name:"Pause",exact:true}).click();
 console.log("PASS browser geolocation permission and first fix");
 await context.close();
 // Browser location emulation does not guarantee watchPosition movement events after setGeolocation.
 // Deterministic synthetic fixes below exercise the actual production watch callback, not a mocked UI.
 const movement=await browser.newContext({viewport:{width:390,height:844}});
 await movement.addInitScript(()=>{
   let callback=null,error=null,stamp=Date.now();
   window.__gpsFixture={
     emit(lat,lon,accuracy=4,dt=3000){stamp+=dt;callback?.({coords:{latitude:lat,longitude:lon,accuracy},timestamp:stamp})},
     fail(code){error?.({code})},
     watching(){return !!callback}
   };
   Object.defineProperty(navigator,"geolocation",{configurable:true,value:{
     watchPosition(success,failure){callback=success;error=failure;return 1},
     clearWatch(){callback=null;error=null}
   }});
 });
 const walk=await movement.newPage();await walk.goto(origin+"/times-health/health");
 const run=walk.locator("[data-gps-activity]");
 const distance=()=>run.locator("[data-gps-distance-meters]");
 const measured=async()=>Number(await distance().getAttribute("data-gps-distance-meters"));
 await run.getByRole("button",{name:"Start GPS activity",exact:true}).click();
 await walk.waitForFunction(()=>window.__gpsFixture.watching());
 await walk.evaluate(()=>window.__gpsFixture.emit(28.6,77.2));
 await run.getByText("GPS connected · keep the app open",{exact:true}).waitFor();
 await walk.evaluate(()=>window.__gpsFixture.emit(28.60012,77.2));
 await run.getByText("0.01 km",{exact:true}).waitFor();
 const first=await measured();assert.ok(first>13&&first<14,"Measured Haversine distance must be 13–14 m");
 await walk.evaluate(()=>window.__gpsFixture.emit(28.60012,77.2));
 assert.equal(await measured(),first,"Duplicate fix must not add distance");
 await walk.evaluate(()=>window.__gpsFixture.emit(28.7,77.2,100));
 await run.getByText("Weak GPS",{exact:false}).waitFor();
 assert.equal(await measured(),first,"Poor accuracy must not add distance");
 await walk.evaluate(()=>window.__gpsFixture.emit(28.60024,77.2));
 await run.getByText("GPS connected · keep the app open",{exact:true}).waitFor();
 await walk.evaluate(()=>window.__gpsFixture.emit(28.60036,77.2));
 await run.getByText("0.03 km",{exact:true}).waitFor();
 const second=await measured();assert.ok(second>26&&second<28,"Valid resumed points must accumulate without bridging signal loss");
 await walk.waitForTimeout(1100);
 await run.getByRole("button",{name:"Pause",exact:true}).click();
 assert.equal(await walk.evaluate(()=>window.__gpsFixture.watching()),false);
 await run.getByRole("button",{name:"Resume",exact:true}).click();
 await walk.waitForFunction(()=>window.__gpsFixture.watching());
 await walk.evaluate(()=>window.__gpsFixture.emit(28.60048,77.2));
 await run.getByText("GPS connected · keep the app open",{exact:true}).waitFor();
 assert.equal(await measured(),second,"Resuming must not count movement during pause");
 await run.getByRole("button",{name:"Finish",exact:true}).click();
 await run.getByText("Activity saved on this device.",{exact:true}).waitFor();
 await walk.reload();
 await run.getByText("Recent GPS activities (1)",{exact:true}).waitFor();
 await run.getByRole("button",{name:"Start GPS activity",exact:true}).click();
 await walk.waitForFunction(()=>window.__gpsFixture.watching());
 await walk.evaluate(()=>window.__gpsFixture.fail(1));
 await run.getByText("Location permission denied.",{exact:false}).waitFor();
 await run.getByRole("button",{name:"Resume",exact:true}).waitFor();
 await movement.close();
 console.log("PASS GPS distance, duplicate/poor accuracy filtering, pause/resume, save/reload and permission denial");
 // Synthetic platform-bridge fixtures are TEST ONLY. This does not certify physical sensor access.
 const native=await browser.newContext({viewport:{width:390,height:844}});
 await native.addInitScript(()=>{
   const initial={steps:1200,denied:false,authRequests:0,queries:0};
   const read=()=>JSON.parse(sessionStorage.getItem("fixture-health-state")||JSON.stringify(initial));
   window.__healthTest={read,update(patch){sessionStorage.setItem("fixture-health-state",JSON.stringify({...read(),...patch}))}};
   window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>"android",Plugins:{Health:{
     isAvailable:async()=>({available:true}),
     requestAuthorization:async()=>{window.__healthTest.update({authRequests:read().authRequests+1});return {}},
     checkAuthorization:async()=>({readAuthorized:read().denied?[]:["steps","distance","calories"],readDenied:read().denied?["steps","distance","calories"]:[]}),
     queryAggregated:async({dataType})=>{const state=read();window.__healthTest.update({queries:state.queries+1});const d=new Date();d.setHours(0,0,0,0);return {samples:[{startDate:d.toISOString(),value:dataType==="steps"?state.steps:dataType==="distance"?800:50}]}}
   }}};
 });
 const app=await native.newPage();await app.goto(origin+"/times-health/health");
 const dash=app.locator("[data-activity-dashboard]");
 await dash.getByRole("button",{name:"Connect Health Connect",exact:true}).click();
 await dash.getByText("1,200 steps",{exact:true}).waitFor();
 await dash.locator("[data-health-sync-status]").waitFor();
 await app.evaluate(()=>window.__healthTest.update({steps:1750}));
 await dash.getByRole("button",{name:"Refresh health data",exact:true}).click();
 await dash.getByText("1,750 steps",{exact:true}).waitFor();
 assert.equal(await app.evaluate(()=>window.__healthTest.read().authRequests),1,"refresh never reopens permission prompt");
 await app.goto(origin+"/");
 await app.locator("[data-activity-dashboard]").getByText("1,750 steps",{exact:true}).waitFor();
 await app.goto(origin+"/times-health/health");
 await dash.getByRole("button",{name:"Refresh health data",exact:true}).waitFor();
 await app.evaluate(()=>{window.__healthTest.update({steps:2200});window.dispatchEvent(new Event("focus"))});
 await dash.getByText("2,200 steps",{exact:true}).waitFor();
 await app.evaluate(()=>window.__healthTest.update({denied:true}));
 await dash.getByRole("button",{name:"Refresh health data",exact:true}).click();
 await dash.getByText("No readable activity data yet. Check device permissions and recorded data.",{exact:true}).waitFor();
 assert.equal(await dash.getByText("2,200 steps",{exact:true}).count(),0,"revoked readings cannot remain visible");
 await dash.getByRole("button",{name:"Data settings",exact:true}).click();
 await dash.getByRole("button",{name:"Disconnect health data",exact:true}).click();
 await dash.getByRole("button",{name:"Connect Health Connect",exact:true}).waitFor();
 assert.equal(await app.evaluate(()=>sessionStorage.getItem("th-health-live-opt-in-v1")),null);
 await native.close();
 console.log("PASS native bridge refresh, cross-screen consistency, permission revocation and disconnect");
}finally{await browser.close()}
