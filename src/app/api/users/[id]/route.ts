import { NextResponse } from "next/server";
import { getDb, type DbMessage, type DbUser } from "@/lib/db";
import { isAdmin, requireAuth } from "@/app/api/_utils/auth";

type ApiUser = {
  id: string;
  name: { first: string; last: string };
  email: string;
  phone: string;
  location: { city: string; state: string; country: string };
  picture: { large: string; medium: string; thumbnail: string };
  messages?: {
    id: string;
    content: string;
    createdAt: string;
    senderName?: string | null;
    senderEmail?: string | null;
  }[];
};

const toApiUser = (
  user: DbUser,
  messages: { id: string; content: string; createdAt: string }[] = [],
): ApiUser => ({
  id: user.id,
  name: { first: user.firstName, last: user.lastName },
  email: user.email,
  phone: user.phone,
  location: {
    city: user.city,
    state: user.state,
    country: user.country,
  },
  picture: {
    large: user.photo ?? "",
    medium: user.photo ?? "",
    thumbnail: user.photo ?? "",
  },
  messages,
});

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: RouteParams) {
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

  const { id } = await params;
  const body = (await request.json()) as Partial<ApiUser>;
  if (
    !body.name?.first ||
    !body.name?.last ||
    !body.email ||
    !body.phone ||
    !body.location?.city ||
    !body.location?.state ||
    !body.location?.country
  ) {
    return NextResponse.json(
      { message: "Missing required fields." },
      { status: 400 },
    );
  }

  const db = getDb();
  const update = db.prepare(
    `UPDATE users
     SET firstName = @firstName,
         lastName = @lastName,
         email = @email,
         phone = @phone,
         city = @city,
         state = @state,
         country = @country,
         photo = @photo
     WHERE id = @id`,
  );

  update.run({
    id,
    firstName: body.name.first,
    lastName: body.name.last,
    email: body.email,
    phone: body.phone,
    city: body.location.city,
    state: body.location.state,
    country: body.location.country,
    photo: body.picture?.large ?? null,
  });

  const updated = db
    .prepare(
      "SELECT id, firstName, lastName, email, phone, city, state, country, photo FROM users WHERE id = ?",
    )
    .get(id) as DbUser | undefined;

  if (!updated) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  const messages = db
    .prepare(
      "SELECT id, content, createdAt, senderName, senderEmail FROM messages WHERE userId = ? ORDER BY createdAt DESC",
    )
    .all(id) as DbMessage[];

  return NextResponse.json({
    user: toApiUser(
      updated,
      messages.map(({ id, content, createdAt }) => ({
        id,
        content,
        createdAt,
      })),
    ),
  });
}

export async function DELETE(request: Request, { params }: RouteParams) {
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

  const { id } = await params;
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM users WHERE id = ?")
    .get(id) as { id: string } | undefined;

  if (!existing) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  db.prepare("DELETE FROM users WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    requireAuth(request);
  } catch {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  const user = db
    .prepare(
      "SELECT id, firstName, lastName, email, phone, city, state, country, photo FROM users WHERE id = ?",
    )
    .get(id) as DbUser | undefined;

  if (!user) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  const messages = db
    .prepare(
      "SELECT id, content, createdAt, senderName, senderEmail FROM messages WHERE userId = ? ORDER BY createdAt DESC",
    )
    .all(id) as DbMessage[];

  return NextResponse.json({
    user: toApiUser(
      user,
      messages.map(
        ({ id: messageId, content, createdAt, senderName, senderEmail }) => ({
          id: messageId,
          content,
          createdAt,
          senderName,
          senderEmail,
        }),
      ),
    ),
  });
}
