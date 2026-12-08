import {NextRequest,NextResponse} from "next/server";
import {simplifyDebts} from "@/lib/money";
export async function POST(req:NextRequest){
 try{const body=await req.json();if(!Array.isArray(body.balances))return NextResponse.json({error:"balances must be an array"},{status:400});
 const balances=body.balances.map((x:any)=>({userId:String(x.userId),name:String(x.name),balance:Number(x.balance)}));
 if(balances.some((x:any)=>!Number.isFinite(x.balance)))return NextResponse.json({error:"Invalid balance"},{status:400});
 return NextResponse.json({settlements:simplifyDebts(balances)});
 }catch{return NextResponse.json({error:"Invalid request body"},{status:400})}
}
