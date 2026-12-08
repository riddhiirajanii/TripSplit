export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { getDb, mongoUpdate } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { apiError } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const { code } = await req.json();
    const normalizedCode = String(code || "").trim().toUpperCase();
    if (!normalizedCode) {
      return NextResponse.json({ error: "Trip code is required" }, { status: 400 });
    }

    const db = await getDb();
    const trips = db.collection("trips");

    const trip = await trips.findOne({ joinCode: normalizedCode });
    if (!trip) {
      return NextResponse.json({ error: "Invalid trip code" }, { status: 404 });
    }

    const existingMember = trip.members.find((member: any) => member.userId === user.id);
    if (existingMember) {
      if (existingMember.status !== "active") {
        await trips.updateOne(
          { _id: trip._id, "members.userId": user.id },
          mongoUpdate({
            $set: {
              "members.$.status": "active",
              "members.$.leftAt": null,
              updatedAt: new Date(),
            },
          })
        );
      }
      return NextResponse.json({ tripId: trip._id.toString() });
    }

    await trips.updateOne(
      { _id: trip._id },
      mongoUpdate({
        $push: {
          members: {
            userId: user.id,
            name: user.name,
            email: user.email,
            role: "member",
            status: "active",
            joinedAt: new Date(),
          },
        },
        $set: { updatedAt: new Date() },
      })
    );

    return NextResponse.json({ tripId: trip._id.toString() });
  } catch (error) {
    return apiError(error);
  }
}
