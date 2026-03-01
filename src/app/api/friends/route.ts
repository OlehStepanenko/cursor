import { NextResponse } from "next/server";
import { getDb, type DbUser } from "@/lib/db";
import { requireAuth } from "@/app/api/_utils/auth";

type FriendRequest = {
  ownerEmail?: string;
  friendId?: string;
};

type ApiUser = {
  id: string;
  name: { first: string; last: string };
  email: string;
  phone: string;
  location: { city: string; state: string; country: string };
  picture: { large: string; medium: string; thumbnail: string };
};

const toApiUser = (user: DbUser): ApiUser => ({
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
});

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

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT u.id, u.firstName, u.lastName, u.email, u.phone, u.city, u.state, u.country, u.photo
       FROM friends f
       JOIN users u ON u.id = f.friendId
       WHERE f.ownerEmail = ?
       ORDER BY f.createdAt DESC`,
    )
    .all(auth.email) as DbUser[];

  return NextResponse.json({ friends: rows.map(toApiUser) });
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

  const body = (await request.json()) as FriendRequest;
  const friendId = body.friendId?.trim();

  if (!friendId) {
    return NextResponse.json(
      { message: "friendId is required." },
      { status: 400 },
    );
  }

  const db = getDb();
  const friend = db
    .prepare("SELECT id FROM users WHERE id = ?")
    .get(friendId) as { id: string } | undefined;

  if (!friend) {
    return NextResponse.json({ message: "User not found." }, { status: 404 });
  }

  try {
    db.prepare(
      "INSERT INTO friends (id, ownerEmail, friendId, createdAt) VALUES (@id, @ownerEmail, @friendId, @createdAt)",
    ).run({
      id: crypto.randomUUID(),
      ownerEmail: auth.email,
      friendId,
      createdAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { message: "Friend already added." },
      { status: 409 },
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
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

  const body = (await request.json()) as FriendRequest;
  const friendId = body.friendId?.trim();

  if (!friendId) {
    return NextResponse.json(
      { message: "friendId is required." },
      { status: 400 },
    );
  }

  const db = getDb();
  db.prepare("DELETE FROM friends WHERE ownerEmail = ? AND friendId = ?").run(
    auth.email,
    friendId,
  );

  return NextResponse.json({ ok: true });
}
