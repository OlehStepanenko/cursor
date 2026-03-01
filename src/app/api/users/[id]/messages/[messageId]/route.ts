import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/app/api/_utils/auth";

type RouteParams = {
  params: Promise<{ id: string; messageId: string }>;
};

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    requireAuth(request);
  } catch {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id, messageId } = await params;
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM messages WHERE id = ? AND userId = ?")
    .get(messageId, id) as { id: string } | undefined;

  if (!existing) {
    return NextResponse.json({ message: "Message not found." }, { status: 404 });
  }

  db.prepare("DELETE FROM messages WHERE id = ?").run(messageId);
  return NextResponse.json({ ok: true });
}
