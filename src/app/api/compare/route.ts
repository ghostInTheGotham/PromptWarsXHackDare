import {NextResponse} from "next/server";
import {POSTComparison} from "@/lib/security";
export const runtime="nodejs";
const MAX_BODY_BYTES=32*1024;
class OversizedBodyError extends Error{}
async function readBoundedJson(req:Request):Promise<unknown>{
  const declared=Number(req.headers.get("content-length")||0);
  if(declared>MAX_BODY_BYTES)throw new OversizedBodyError();
  if(!req.body)throw new Error("Missing body");
  const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY_BYTES){await reader.cancel();throw new OversizedBodyError();}chunks.push(value);}}
  finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  return JSON.parse(new TextDecoder().decode(bytes));
}
export async function POST(req:Request){try{return NextResponse.json(await POSTComparison(await readBoundedJson(req)));}catch(error){if(error instanceof OversizedBodyError)return NextResponse.json({error:"Request body exceeds 32 KB."},{status:413});const message=error instanceof Error?error.message:"Invalid request";return NextResponse.json({error:message.includes("too_small")?"Enter a prompt first.":message.includes("too_big")?"Prompt exceeds 8,000 characters.":"The comparison request could not be processed."},{status:400});}}
