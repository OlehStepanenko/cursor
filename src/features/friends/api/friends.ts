import type { User } from "@/entities/user/model/types";
import { getAuthHeaders } from "@/shared/api/auth-headers";

const FRIENDS_ENDPOINT = "/api/friends";

const ensureOk = async (response: Response) => {
  if (!response.ok) {
    throw new Error("Request failed");
  }
  return response;
};

export const fetchFriends = async () => {
  const response = await ensureOk(
    await fetch(FRIENDS_ENDPOINT, {
      headers: getAuthHeaders(),
    }),
  );
  const data = (await response.json()) as { friends: User[] };
  return data.friends ?? [];
};

export const addFriend = async (friendId: string) => {
  await ensureOk(
    await fetch(FRIENDS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ friendId }),
    }),
  );
};

export const removeFriend = async (friendId: string) => {
  await ensureOk(
    await fetch(FRIENDS_ENDPOINT, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ friendId }),
    }),
  );
};
