import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomePage from "@/pages/home/ui/home-page";
import { AuthProvider, type AuthUser } from "@/features/auth/model/auth-context";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

const mockAuthUser: AuthUser = {
  email: "demo@office.com",
  role: "user",
  displayName: "Demo User",
};

const mockAdminUser: AuthUser = {
  email: "admin@office.com",
  role: "admin",
  displayName: "Office Admin",
};

const mockUsersResponse = {
  results: [
    {
      id: "seed-1",
      name: { first: "Ava", last: "Stone" },
      email: "ava.stone@example.com",
      phone: "555-0101",
      location: { city: "Denver", state: "CO", country: "USA" },
      picture: {
        large: "https://example.com/ava.jpg",
        medium: "https://example.com/ava-medium.jpg",
        thumbnail: "https://example.com/ava-thumb.jpg",
      },
    },
    {
      id: "seed-2",
      name: { first: "Liam", last: "Rivera" },
      email: "liam.rivera@example.com",
      phone: "555-0102",
      location: { city: "Austin", state: "TX", country: "USA" },
      picture: {
        large: "https://example.com/liam.jpg",
        medium: "https://example.com/liam-medium.jpg",
        thumbnail: "https://example.com/liam-thumb.jpg",
      },
    },
  ],
};

const mockFetch = (
  handler: (input: string | Request | URL, init?: RequestInit) => unknown,
) =>
  jest
    .spyOn(global, "fetch")
    .mockImplementation(
      async (input: string | Request | URL, init?: RequestInit) => {
        const data = handler(input, init);
        const ok =
          typeof data === "object" && data !== null && "ok" in data
            ? Boolean((data as { ok?: boolean }).ok)
            : true;

        return {
          ok,
          json: async () =>
            typeof data === "object" && data !== null && "ok" in data
              ? (data as { body?: unknown }).body
              : data,
        } as Response;
      },
    );

const setAuthStorage = (authUser: AuthUser | null) => {
  if (!authUser) {
    window.localStorage.removeItem("user-directory-auth");
    return;
  }
  window.localStorage.setItem(
    "user-directory-auth",
    JSON.stringify(authUser),
  );
};

const renderWithAuth = (node: ReactNode, authUser: AuthUser | null) => {
  setAuthStorage(authUser);
  return render(<AuthProvider initialUser={authUser}>{node}</AuthProvider>);
};

describe("Home page", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows sign-in prompt when not authenticated", async () => {
    const fetchSpy = jest.spyOn(global, "fetch");

    renderWithAuth(<HomePage />, null);

    expect(
      await screen.findByText("Sign in to view user profiles"),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("renders users after loading", async () => {
    mockFetch((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/friends")) {
        return { friends: [] };
      }
      return mockUsersResponse;
    });

    renderWithAuth(<HomePage />, mockAuthUser);

    expect(screen.getByRole("progressbar")).toBeInTheDocument();

    expect(
      await screen.findByText("Ava Stone", { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Liam Rivera", { exact: false }),
    ).toBeInTheDocument();
  });

  it("shows an error when the API fails", async () => {
    mockFetch((input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/friends")) {
        return { friends: [] };
      }
      return {
        ok: false,
        body: {},
      };
    });

    renderWithAuth(<HomePage />, mockAuthUser);

    expect(
      await screen.findByText("Unable to load users. Please try again later."),
    ).toBeInTheDocument();
  });

  it("disables admin actions for non-admin users", async () => {
    mockFetch((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/friends")) {
        return { friends: [] };
      }
      if (url.includes("/api/users") && (!init || init.method === "GET")) {
        return mockUsersResponse;
      }
      return {};
    });

    renderWithAuth(<HomePage />, mockAuthUser);

    await screen.findByText("Ava Stone", { exact: false });

    expect(
      screen.getByRole("button", { name: /add user manually/i }),
    ).toBeDisabled();

    const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
    deleteButtons.forEach((button) => {
      expect(button).toBeDisabled();
    });
  });

  it("adds a user manually and shows it in the list for admin", async () => {
    mockFetch((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/friends")) {
        return { friends: [] };
      }
      if (url.includes("/api/users") && (!init || init.method === "GET")) {
        return mockUsersResponse;
      }
      if (url.endsWith("/api/users") && init?.method === "POST") {
        return {
          user: {
            id: "manual-1",
            name: { first: "Nora", last: "Lopez" },
            email: "nora.lopez@example.com",
            phone: "555-0199",
            location: { city: "Madrid", state: "MD", country: "Spain" },
            picture: { large: "", medium: "", thumbnail: "" },
          },
        };
      }
      return {};
    });

    const user = userEvent.setup();
    renderWithAuth(<HomePage />, mockAdminUser);

    await screen.findByText("Ava Stone", { exact: false });

    await user.click(screen.getByRole("button", { name: /add user manually/i }));
    await user.type(screen.getByLabelText("First name"), "Nora");
    await user.type(screen.getByLabelText("Last name"), "Lopez");
    await user.type(screen.getByLabelText("Email"), "nora.lopez@example.com");
    await user.type(screen.getByLabelText("Phone"), "555-0199");
    await user.type(screen.getByLabelText("City"), "Madrid");
    await user.type(screen.getByLabelText("State"), "MD");
    await user.type(screen.getByLabelText("Country"), "Spain");

    await user.click(screen.getByRole("button", { name: /add user/i }));

    expect(
      await screen.findByText("Nora Lopez", { exact: false }),
    ).toBeInTheDocument();
  });

  it("deletes a user from the list for admin", async () => {
    mockFetch((input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/friends")) {
        return { friends: [] };
      }
      if (url.includes("/api/users") && (!init || init.method === "GET")) {
        return mockUsersResponse;
      }
      if (url.includes("/api/users/seed-1") && init?.method === "DELETE") {
        return { ok: true, body: { ok: true } };
      }
      return {};
    });

    const user = userEvent.setup();
    renderWithAuth(<HomePage />, mockAdminUser);

    await screen.findByText("Ava Stone", { exact: false });

    await user.click(screen.getAllByRole("button", { name: /delete/i })[0]);

    await waitFor(() =>
      expect(
        screen.queryByText("Ava Stone", { exact: false }),
      ).not.toBeInTheDocument(),
    );
  });
});
