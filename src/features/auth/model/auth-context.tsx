"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type AuthRole = "user" | "admin";

export type AuthUser = {
  email: string;
  role: AuthRole;
  displayName: string;
};

type LoginResult = {
  ok: boolean;
  message?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (
    displayName: string,
    email: string,
    password: string,
  ) => Promise<LoginResult>;
  logout: () => void;
  isLoading: boolean;
};

const AUTH_STORAGE_KEY = "user-directory-auth";
const ACCOUNTS_STORAGE_KEY = "user-directory-accounts";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const demoUsers = [
  {
    email: "demo@office.com",
    password: "demo123",
    role: "user" as const,
    displayName: "Demo User",
  },
  {
    email: "admin@office.com",
    password: "admin123",
    role: "admin" as const,
    displayName: "Office Admin",
  },
];

type StoredAccount = {
  email: string;
  password: string;
  role: AuthRole;
  displayName: string;
};

type AuthProviderProps = {
  children: React.ReactNode;
  initialUser?: AuthUser | null;
};

const loadStoredAccounts = (): StoredAccount[] => {
  if (typeof window === "undefined") {
    return [];
  }
  const stored = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
  if (!stored) {
    return [];
  }
  try {
    return JSON.parse(stored) as StoredAccount[];
  } catch {
    window.localStorage.removeItem(ACCOUNTS_STORAGE_KEY);
    return [];
  }
};

const persistStoredAccounts = (accounts: StoredAccount[]) => {
  window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
};

export function AuthProvider({ children, initialUser = null }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [isLoading, setIsLoading] = useState(true);
  const [accounts, setAccounts] = useState<StoredAccount[]>([]);

  useEffect(() => {
    if (initialUser) {
      setIsLoading(false);
      return;
    }

    setAccounts(loadStoredAccounts());
    const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as AuthUser;
        setUser(parsed);
      } catch {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, [initialUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedPassword = password.trim();

      if (!normalizedEmail || !normalizedPassword) {
        return { ok: false, message: "Email and password are required." };
      }

      const match = [...demoUsers, ...accounts].find(
        (account) =>
          account.email === normalizedEmail &&
          account.password === normalizedPassword,
      );

      if (!match) {
        return {
          ok: false,
          message: "Invalid credentials. Try demo@office.com / demo123.",
        };
      }

      const authUser: AuthUser = {
        email: match.email,
        role: match.role,
        displayName: match.displayName,
      };
      setUser(authUser);
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));
      return { ok: true };
    },
    [accounts],
  );

  const register = useCallback(
    async (displayName: string, email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedName = displayName.trim();
      const normalizedPassword = password.trim();

      if (!normalizedName || !normalizedEmail || !normalizedPassword) {
        return { ok: false, message: "All fields are required." };
      }

      const existing = [...demoUsers, ...accounts].some(
        (account) => account.email === normalizedEmail,
      );

      if (existing) {
        return { ok: false, message: "Email already registered." };
      }

      const newAccount: StoredAccount = {
        email: normalizedEmail,
        password: normalizedPassword,
        role: "user",
        displayName: normalizedName,
      };

      const updatedAccounts = [...accounts, newAccount];
      setAccounts(updatedAccounts);
      persistStoredAccounts(updatedAccounts);

      const authUser: AuthUser = {
        email: normalizedEmail,
        role: "user",
        displayName: normalizedName,
      };
      setUser(authUser);
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authUser));
      return { ok: true };
    },
    [accounts],
  );

  const logout = useCallback(() => {
    setUser(null);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({
      user,
      login,
      register,
      logout,
      isLoading,
    }),
    [user, login, register, logout, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
