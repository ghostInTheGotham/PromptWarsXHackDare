import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:"PromptShield — LLM Security Gateway",description:"A layered, measurable security gateway for LLM applications."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
