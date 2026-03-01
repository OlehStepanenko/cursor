type StoredAuthUser = {
  email: string;
  displayName: string;
  role: string;
};

export const getAuthHeaders = (): Record<string, string> => {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const stored = window.localStorage.getItem("user-directory-auth");
    if (!stored) {
      return {};
    }
    const parsed = JSON.parse(stored) as StoredAuthUser;
    if (!parsed?.email) {
      return {};
    }

    return {
      "x-user-email": parsed.email,
      "x-user-name": parsed.displayName ?? "",
      "x-user-role": parsed.role ?? "user",
    };
  } catch {
    return {};
  }
};
