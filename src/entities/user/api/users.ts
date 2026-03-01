import { getAuthHeaders } from "@/shared/api/auth-headers";
import type { User, UserMessage, UsersResponse } from "../model/types";

const USERS_ENDPOINT = "/api/users";

const ensureOk = async (response: Response) => {
  if (!response.ok) {
    throw new Error("Request failed");
  }
  return response;
};

export const fetchUsers = async () => {
  const response = await ensureOk(
    await fetch(USERS_ENDPOINT, {
      headers: getAuthHeaders(),
    }),
  );
  const data = (await response.json()) as UsersResponse;
  return data.results ?? [];
};

export const createUser = async (user: User) => {
  const response = await ensureOk(
    await fetch(USERS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(user),
    }),
  );
  const data = (await response.json()) as { user: User };
  return data.user;
};

export const updateUser = async (user: User) => {
  const response = await ensureOk(
    await fetch(`${USERS_ENDPOINT}/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(user),
    }),
  );
  const data = (await response.json()) as { user: User };
  return data.user;
};

export const deleteUser = async (userId: string) => {
  await ensureOk(
    await fetch(`${USERS_ENDPOINT}/${userId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    }),
  );
};

export const fetchUserById = async (userId: string) => {
  const response = await ensureOk(
    await fetch(`${USERS_ENDPOINT}/${userId}`, {
      headers: getAuthHeaders(),
    }),
  );
  const data = (await response.json()) as { user: User };
  return data.user;
};

export const fetchUserMessages = async (userId: string) => {
  const response = await ensureOk(
    await fetch(`${USERS_ENDPOINT}/${userId}/messages`, {
      headers: getAuthHeaders(),
    }),
  );
  const data = (await response.json()) as { messages: UserMessage[] };
  return data.messages ?? [];
};

export const sendMessage = async (userId: string, content: string) => {
  const response = await ensureOk(
    await fetch(`${USERS_ENDPOINT}/${userId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ content }),
    }),
  );
  const data = (await response.json()) as { message: UserMessage };
  return data.message;
};

export const sendMessageWithSender = async (
  userId: string,
  content: string,
  sender: { name?: string | null; email?: string | null },
) => {
  const response = await ensureOk(
    await fetch(`${USERS_ENDPOINT}/${userId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({
        content,
        senderName: sender.name ?? null,
        senderEmail: sender.email ?? null,
      }),
    }),
  );
  const data = (await response.json()) as { message: UserMessage };
  return data.message;
};

export const deleteMessage = async (userId: string, messageId: string) => {
  await ensureOk(
    await fetch(`${USERS_ENDPOINT}/${userId}/messages/${messageId}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    }),
  );
};
