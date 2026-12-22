import Buddhi from "./Buddhi";
import type {Metadata,Viewport} from "next";
import "./globals.css";
import "./responsive.css";
import {ExperienceProvider} from "./times-health/[[...section]]/ExperiencePreferences";
export const metadata:Metadata={title:"Times Health+ | Life in Motion",description:"Yoga, running and everyday wellbeing in one place.",icons:{icon:"/favicon.svg"},robots:{index:false,follow:false}};
export const viewport:Viewport={width:"device-width",initialScale:1,themeColor:"#faf8f5",viewportFit:"cover"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><ExperienceProvider>{children}<Buddhi/></ExperienceProvider></body></html>}
