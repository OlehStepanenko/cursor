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

export async function GET(request: Request) {
  try {
    requireAuth(request);
  } catch {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, firstName, lastName, email, phone, city, state, country, photo FROM users",
    )
    .all() as DbUser[];

  return NextResponse.json({
    results: rows.map((row) => toApiUser(row, [])),
  });
}

export async function POST(request: Request) {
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
  const id = crypto.randomUUID();
  const insert = db.prepare(
    `INSERT INTO users (id, firstName, lastName, email, phone, city, state, country, photo)
     VALUES (@id, @firstName, @lastName, @email, @phone, @city, @state, @country, @photo)`,
  );

  try {
    insert.run({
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
  } catch (error) {
    return NextResponse.json(
      { message: "Unable to create user." },
      { status: 500 },
    );
  }

  const created = db
    .prepare(
      "SELECT id, firstName, lastName, email, phone, city, state, country, photo FROM users WHERE id = ?",
    )
    .get(id) as DbUser;

  return NextResponse.json({ user: toApiUser(created, []) }, { status: 201 });
}
