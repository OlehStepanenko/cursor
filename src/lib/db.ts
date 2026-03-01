import Database from "better-sqlite3";
import path from "path";

export type DbUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  country: string;
  photo: string | null;
};

export type DbMessage = {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
  senderName: string | null;
  senderEmail: string | null;
};

export type DbFriend = {
  id: string;
  ownerEmail: string;
  friendId: string;
  createdAt: string;
};

const dbPath = path.join(process.cwd(), "data", "users.db");
let db: Database.Database | null = null;

const seedUsers: DbUser[] = [
  {
    id: "seed-1",
    firstName: "Sophia",
    lastName: "Grant",
    email: "sophia.grant@example.com",
    phone: "555-0111",
    city: "Seattle",
    state: "WA",
    country: "USA",
    photo:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=facearea&w=256&h=256&q=80",
  },
  {
    id: "seed-2",
    firstName: "Oliver",
    lastName: "Banks",
    email: "oliver.banks@example.com",
    phone: "555-0112",
    city: "Toronto",
    state: "ON",
    country: "Canada",
    photo:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&w=256&h=256&q=80",
  },
  {
    id: "seed-3",
    firstName: "Maya",
    lastName: "Ibrahim",
    email: "maya.ibrahim@example.com",
    phone: "555-0113",
    city: "London",
    state: "LDN",
    country: "United Kingdom",
    photo:
      "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=facearea&w=256&h=256&q=80",
  },
];

const seedMessages: DbMessage[] = [
  {
    id: "msg-1",
    userId: "seed-1",
    content: "Welcome to the directory!",
    createdAt: new Date().toISOString(),
    senderName: "Office Admin",
    senderEmail: "admin@office.com",
  },
  {
    id: "msg-2",
    userId: "seed-2",
    content: "Your profile looks great.",
    createdAt: new Date().toISOString(),
    senderName: "Office Admin",
    senderEmail: "admin@office.com",
  },
];

const initDb = (database: Database.Database) => {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      country TEXT NOT NULL,
      photo TEXT
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      content TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      senderName TEXT,
      senderEmail TEXT,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS friends (
      id TEXT PRIMARY KEY,
      ownerEmail TEXT NOT NULL,
      friendId TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (friendId) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(ownerEmail, friendId)
    );
  `);

  const messageColumns = database
    .prepare("PRAGMA table_info(messages)")
    .all() as { name: string }[];
  const columnNames = new Set(messageColumns.map((column) => column.name));
  if (!columnNames.has("senderName")) {
    database.exec("ALTER TABLE messages ADD COLUMN senderName TEXT");
  }
  if (!columnNames.has("senderEmail")) {
    database.exec("ALTER TABLE messages ADD COLUMN senderEmail TEXT");
  }

  const count = database.prepare("SELECT COUNT(*) as count FROM users").get() as {
    count: number;
  };
  if (count.count === 0) {
    const insert = database.prepare(`
      INSERT INTO users (id, firstName, lastName, email, phone, city, state, country, photo)
      VALUES (@id, @firstName, @lastName, @email, @phone, @city, @state, @country, @photo)
    `);
    const insertMany = database.transaction((rows: DbUser[]) => {
      rows.forEach((row) => insert.run(row));
    });
    insertMany(seedUsers);
  }

  const messageCount = database
    .prepare("SELECT COUNT(*) as count FROM messages")
    .get() as { count: number };
  if (messageCount.count === 0) {
    const insert = database.prepare(`
      INSERT INTO messages (id, userId, content, createdAt, senderName, senderEmail)
      VALUES (@id, @userId, @content, @createdAt, @senderName, @senderEmail)
    `);
    const insertMany = database.transaction((rows: DbMessage[]) => {
      rows.forEach((row) => insert.run(row));
    });
    insertMany(seedMessages);
  }
};

export const getDb = () => {
  if (!db) {
    db = new Database(dbPath);
    db.pragma("foreign_keys = ON");
    initDb(db);
  }
  return db;
};
