export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb, mongoUpdate } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { apiError } from "@/lib/http";

function toDateKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const u = await requireUser();
    if (!ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: "Invalid trip id" }, { status: 400 });
    }

    const db = await getDb();
    const col = db.collection("trips");
    const trip = await col.findOne({ _id: new ObjectId(params.id), "members.userId": u.id });
    if (!trip) {
      return NextResponse.json({ error: "Trip not found or access denied" }, { status: 403 });
    }

    const b = await req.json();
    const amount = Math.round(Number(b.amount) * 100) / 100;
    if (!b.title || !Number.isFinite(amount) || amount <= 0 || !Array.isArray(b.participants) || !b.participants.length) {
      return NextResponse.json({ error: "Invalid expense details" }, { status: 400 });
    }

    const memberById = new Map(trip.members.map((m: any) => [m.userId, m]));
    if (!memberById.has(b.paidBy) || b.participants.some((id: string) => !memberById.has(id))) {
      return NextResponse.json({ error: "Payer and participants must belong to this trip" }, { status: 400 });
    }

    const expenseDate = toDateKey(String(b.date || new Date().toISOString().slice(0, 10)));
    if (!expenseDate) {
      return NextResponse.json({ error: "Invalid expense date" }, { status: 400 });
    }

    const isAdmin = trip.members.some((m: any) => m.userId === u.id && m.role === "admin");
    for (const id of b.participants) {
      const m: any = memberById.get(id);
      const joinedDate = toDateKey(m.joinedAt);
      const leftDate = m.leftAt ? toDateKey(m.leftAt) : null;
      const outsideMembershipWindow =
        (joinedDate && expenseDate < joinedDate) || (leftDate !== null && expenseDate > leftDate);
      if (outsideMembershipWindow && !(b.allowEarlierMembers && isAdmin)) {
        return NextResponse.json(
          {
            error: `${m.name} was not a trip member on this expense date. An admin can explicitly include earlier members.`,
          },
          { status: 400 }
        );
      }
    }

    let shares = b.shares;
    if (!Array.isArray(shares)) {
      const cents = Math.round(amount * 100);
      const base = Math.floor(cents / b.participants.length);
      const rem = cents % b.participants.length;
      shares = b.participants.map((id: string, i: number) => ({
        userId: id,
        amount: (base + (i < rem ? 1 : 0)) / 100,
      }));
    }

    if (
      shares.reduce((s: number, x: any) => s + Math.round(Number(x.amount) * 100), 0) !== Math.round(amount * 100) ||
      shares.some((x: any) => !b.participants.includes(x.userId) || Number(x.amount) < 0)
    ) {
      return NextResponse.json({ error: "Shares must match the total and selected participants" }, { status: 400 });
    }

    const expense = {
      _id: new ObjectId(),
      title: String(b.title).trim(),
      amount,
      category: b.category || "Other",
      date: expenseDate,
      paidBy: b.paidBy,
      shares,
      isFixed: !!b.isFixed,
      createdBy: u.id,
      createdAt: new Date(),
    };

    await col.updateOne(
      { _id: trip._id, "members.userId": u.id },
      mongoUpdate({ $push: { expenses: expense }, $set: { updatedAt: new Date() } })
    );

    return NextResponse.json({ expense: { ...expense, _id: expense._id.toString() } }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
