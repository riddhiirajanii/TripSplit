export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getDb, mongoUpdate } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { apiError } from "@/lib/http";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const { token } = await req.json();

    if (!token || typeof token !== "string") {
      return NextResponse.json({ error: "Invitation token is required" }, { status: 400 });
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const db = await getDb();
    const invites = db.collection("invites");
    const trips = db.collection("trips");

    const invitation = await invites.findOne({
      tokenHash,
      redeemedAt: null,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: "Invitation is invalid, expired or already used" },
        { status: 400 }
      );
    }

    const trip = await trips.findOne({ _id: invitation.tripId });
    if (!trip) {
      return NextResponse.json({ error: "Trip no longer exists" }, { status: 404 });
    }

    const existingMember = trip.members.find((m: any) => m.userId === user.id);
    if (existingMember && existingMember.status === "active") {
      return NextResponse.json({
        success: true,
        tripId: trip._id.toString(),
      });
    }

    // Claim the one-time invitation atomically. Only one request can win.
    const claimed = await invites.findOneAndUpdate(
      {
        _id: invitation._id,
        tokenHash,
        redeemedAt: null,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      },
      mongoUpdate({
        $set: {
          redeemedAt: new Date(),
          redeemedBy: user.id,
        },
      }),
      { returnDocument: "before" }
    );

    if (!claimed) {
      return NextResponse.json({ error: "Invitation was already used" }, { status: 409 });
    }

    if (existingMember) {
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
    } else {
      const member = {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: "member",
        status: "active",
        joinedAt: new Date(),
      };

      await trips.updateOne(
        { _id: trip._id, "members.userId": { $ne: user.id } },
        mongoUpdate({
          $push: { members: member },
          $set: { updatedAt: new Date() },
        })
      );
    }

    return NextResponse.json({
      success: true,
      tripId: trip._id.toString(),
    });
  } catch (error) {
    return apiError(error);
  }
}
