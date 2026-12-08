export const runtime = "nodejs";
import {NextRequest,NextResponse} from "next/server";import {ObjectId} from "mongodb";import {getDb} from "@/lib/mongodb";import {requireUser} from "@/lib/auth";import {apiError} from "@/lib/http";export async function GET(_r:NextRequest,{params}:{params:{id:string}}){try{const u=await requireUser();if(!ObjectId.isValid(params.id))return NextResponse.json({error:"Invalid trip id"},{status:400});const t=await (await getDb()).collection("trips").findOne({_id:new ObjectId(params.id),"members.userId":u.id});if(!t)return NextResponse.json({error:"Trip not found or access denied"},{status:404});return NextResponse.json({trip:{...t,_id:t._id.toString()}})}catch(e){return apiError(e)}}
export async function DELETE(_r:NextRequest,{params}:{params:{id:string}}){
  try{
    const u=await requireUser();
    if(!ObjectId.isValid(params.id))return NextResponse.json({error:"Invalid trip id"},{status:400});
    const db=await getDb();
    const trips=db.collection("trips");
    const trip=await trips.findOne({_id:new ObjectId(params.id),"members.userId":u.id});
    if(!trip)return NextResponse.json({error:"Trip not found or access denied"},{status:404});
    const isAdmin=trip.members.some((m:any)=>m.userId===u.id&&m.role==="admin");
    if(!isAdmin)return NextResponse.json({error:"Only trip admins can delete a trip"},{status:403});
    await trips.deleteOne({_id:trip._id});
    await db.collection("invites").deleteMany({tripId:trip._id});
    return NextResponse.json({success:true});
  }catch(e){return apiError(e)}
}
