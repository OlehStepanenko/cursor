import { NextResponse } from "next/server";
import { getDb, type DbMessage } from "@/lib/db";
import { requireAuth } from "@/app/api/_utils/auth";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: RouteParams) {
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

  const { id } = await params;
  const body = (await request.json()) as {
    content?: string;
  };
  const content = body.content?.trim();

  if (!content) {
    return NextResponse.json(
      { message: "Message content is required." },
      { status: 400 },
    );
  }

  const db = getDb();
  const user = db
    .prepare("SELECT id FROM users WHERE id = ?")
    .get(id) as { id: string } | undefined;

  if (!user) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  const message: DbMessage = {
    id: crypto.randomUUID(),
    userId: id,
    content,
    createdAt: new Date().toISOString(),
    senderName: auth.name ?? null,
    senderEmail: auth.email ?? null,
  };

  db.prepare(
    "INSERT INTO messages (id, userId, content, createdAt, senderName, senderEmail) VALUES (@id, @userId, @content, @createdAt, @senderName, @senderEmail)",
  ).run(message);

  return NextResponse.json({
    message: {
      id: message.id,
      content: message.content,
      createdAt: message.createdAt,
      senderName: message.senderName,
      senderEmail: message.senderEmail,
    },
  });
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    requireAuth(request);
  } catch {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  const messages = db
    .prepare(
      "SELECT id, content, createdAt, senderName, senderEmail FROM messages WHERE userId = ? ORDER BY createdAt DESC",
    )
    .all(id) as DbMessage[];

  return NextResponse.json({
    messages: messages.map(
      ({ id: messageId, content, createdAt, senderName, senderEmail }) => ({
        id: messageId,
        content,
        createdAt,
        senderName,
        senderEmail,
      }),
    ),
  });
}
