import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAdmin, requireAuth } from "@/app/api/_utils/auth";

export async function GET(request: Request) {
  const auth = (() => {
    try {
      return requireAuth(request);
    } catch {
      return null;
    }
  })();

  if (!auth) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  if (!isAdmin(auth)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const users = db
    .prepare(
      "SELECT id, firstName, lastName, email, phone, city, state, country FROM users",
    )
    .all();
  const messages = db
    .prepare(
      "SELECT id, userId, content, createdAt, senderName, senderEmail FROM messages ORDER BY createdAt DESC",
    )
    .all();
  const friends = db
    .prepare(
      "SELECT id, ownerEmail, friendId, createdAt FROM friends ORDER BY createdAt DESC",
    )
    .all();

  return NextResponse.json({ users, messages, friends });
}
