import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {createHmac} from "node:crypto";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const ACCESS="th_account_access",REFRESH="th_account_refresh";
function config(){const url=process.env.TH_AUTH_SUPABASE_URL,key=process.env.TH_AUTH_SUPABASE_PUBLIC_KEY,pepper=process.env.TH_AUTH_PIN_PEPPER;if(!url||!key||!pepper||pepper.length<32||!url.startsWith("https://"))return null;return {url,key,pepper}}
function reply(body:Record<string,unknown>,status=200){return NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}})}
function client(c:NonNullable<ReturnType<typeof config>>){return createClient(c.url,c.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})}
function password(c:NonNullable<ReturnType<typeof config>>,phone:string,pin:string){return createHmac("sha256",c.pepper).update("times-health-pin-v1:"+phone+":"+pin).digest("hex")}
function clear(response:NextResponse){for(const name of [ACCESS,REFRESH])response.cookies.set(name,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:0});return response}
export async function GET(req:NextRequest){const c=config();if(!c)return reply({configured:false,signedIn:false});const token=req.cookies.get(ACCESS)?.value;if(!token)return reply({configured:true,signedIn:false});try{const {data,error}=await client(c).auth.getUser(token);if(error||!data.user)return clear(reply({configured:true,signedIn:false}));return reply({configured:true,signedIn:true,phoneLast4:data.user.phone?.slice(-4)??""})}catch{return reply({configured:true,signedIn:false},503)}}
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Invalid request origin."},403);
 const c=config();if(!c)return reply({error:"Account access is not available yet. Secure phone verification must be configured."},503);
 try{
 if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({error:"Invalid request."},415);
 const b=await req.json();const auth=client(c);
 if(b.action==="logout"){const access_token=req.cookies.get(ACCESS)?.value,refresh_token=req.cookies.get(REFRESH)?.value;if(access_token&&refresh_token){try{const {error}=await auth.auth.setSession({access_token,refresh_token});if(!error)await auth.auth.signOut({scope:"local"})}catch{}}return clear(reply({signedIn:false}))}
 const phone=typeof b.phone==="string"?b.phone:"",pin=typeof b.pin==="string"?b.pin:"";
 if(!/^\+91[6-9]\d{9}$/.test(phone)||!/^\d{4}$/.test(pin)||!["signup","signin"].includes(b.mode))return reply({error:"Enter a valid Indian mobile number and a four-digit PIN."},400);
 if(b.action==="start"){
 if(b.mode==="signup"){const {data,error}=await auth.auth.signUp({phone,password:password(c,phone,pin),options:{channel:"sms"}});if(error)return reply({error:"Unable to start verification. Check your number or try again later."},400);if(data.session){await auth.auth.signOut({scope:"local"});return reply({error:"Phone confirmation is not configured correctly."},503)}}
 else{const {error}=await auth.auth.signInWithOtp({phone,options:{shouldCreateUser:false,channel:"sms"}});if(error)return reply({error:"Unable to start verification. Check your number or try again later."},400)}
 return reply({otpRequired:true});
 }
 if(b.action!=="verify"||typeof b.otp!=="string"||!/^\d{6}$/.test(b.otp))return reply({error:"Enter the six-digit verification code."},400);
 const {data:verified,error:otpError}=await auth.auth.verifyOtp({phone,token:b.otp,type:"sms"});
 if(otpError||!verified.session||!verified.user)return reply({error:"Verification failed. Request a new code and try again."},401);
 const passwordClient=client(c);
 const {data:login,error:pinError}=await passwordClient.auth.signInWithPassword({phone,password:password(c,phone,pin)});
 await auth.auth.signOut({scope:"local"});
 if(pinError||!login.session||login.user?.id!==verified.user.id){if(login.session)await passwordClient.auth.signOut({scope:"local"});return reply({error:"Mobile number or PIN could not be verified. Start again."},401)}
 const session=login.session;const response=reply({signedIn:true,phoneLast4:phone.slice(-4)});const options={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict" as const,path:"/",maxAge:Math.min(session.expires_in,3600)};
 response.cookies.set(ACCESS,session.access_token,options);response.cookies.set(REFRESH,session.refresh_token,options);return response;
 }catch{return reply({error:"Account service is temporarily unavailable."},503)}
}
