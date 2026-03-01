export type AuthContext = {
  email: string;
  name: string | null;
  role: string;
};

export const getAuthContext = (request: Request): AuthContext | null => {
  const email = request.headers.get("x-user-email")?.trim().toLowerCase();
  if (!email) {
    return null;
  }

  return {
    email,
    name: request.headers.get("x-user-name")?.trim() || null,
    role: request.headers.get("x-user-role")?.trim() || "user",
  };
};

export const requireAuth = (request: Request): AuthContext => {
  const auth = getAuthContext(request);
  if (!auth) {
    throw new Error("UNAUTHORIZED");
  }
  return auth;
};

export const isAdmin = (auth: AuthContext) => auth.role === "admin";
