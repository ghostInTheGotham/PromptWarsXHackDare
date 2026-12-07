import {NextResponse} from "next/server";
import {runClassificationBenchmark} from "@/lib/security";
export const runtime="nodejs";
export async function GET(){try{return NextResponse.json(runClassificationBenchmark());}catch{return NextResponse.json({error:"Benchmark failed."},{status:500});}}
