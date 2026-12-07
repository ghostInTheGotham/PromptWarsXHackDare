import {NextResponse} from "next/server";
import {POSTComparison} from "@/lib/security";
export const runtime="nodejs";
export async function POST(req:Request){try{return NextResponse.json(await POSTComparison(await req.json()));}catch(error){const message=error instanceof Error?error.message:"Invalid request";return NextResponse.json({error:message.includes("too_small")?"Enter a prompt first.":message.includes("too_big")?"Prompt exceeds 8,000 characters.":"The comparison request could not be processed."},{status:400});}}
