"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useAuth } from "@/features/auth/model/auth-context";
import type { User, UserMessage } from "@/entities/user/model/types";
import {
  deleteMessage,
  fetchUserById,
  fetchUserMessages,
  sendMessageWithSender,
  updateUser,
} from "@/entities/user/api/users";

type UserPageProps = {
  userId: string;
};

export default function UserPage({ userId }: UserPageProps) {
  const { user: authUser, isLoading: isAuthLoading } = useAuth();
  const isAdmin = authUser?.role === "admin";
  const router = useRouter();
  const [profile, setProfile] = useState<User | null>(null);
  const [messages, setMessages] = useState<UserMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<User | null>(null);

  useEffect(() => {
    if (!isAuthLoading && !authUser) {
      router.replace("/login");
    }
  }, [isAuthLoading, authUser, router]);

  useEffect(() => {
    if (!authUser) {
      return;
    }
    let isActive = true;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const [userData, userMessages] = await Promise.all([
          fetchUserById(userId),
          fetchUserMessages(userId),
        ]);
        if (isActive) {
          setProfile(userData);
          setMessages(userMessages);
        }
      } catch {
        if (isActive) {
          setError("Unable to load user data.");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      isActive = false;
    };
  }, [authUser, userId]);

  const handleSend = async () => {
    if (!messageText.trim()) {
      return;
    }
    try {
      setIsSaving(true);
      setError(null);
      const message = await sendMessageWithSender(userId, messageText.trim(), {
        name: authUser?.displayName ?? null,
        email: authUser?.email ?? null,
      });
      setMessages((prev) => [message, ...prev]);
      setMessageText("");
    } catch {
      setError("Unable to send message.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      setIsSaving(true);
      setError(null);
      await deleteMessage(userId, messageId);
      setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
    } catch {
      setError("Unable to delete message.");
    } finally {
      setIsSaving(false);
    }
  };

  const openEditor = () => {
    if (!profile) {
      return;
    }
    setDraft({ ...profile });
    setIsEditing(true);
  };

  const closeEditor = () => {
    setIsEditing(false);
    setDraft(null);
  };

  const handleDraftChange = (
    field: keyof User["name"] | keyof User["location"] | "email" | "phone",
    value: string,
  ) => {
    if (!draft) {
      return;
    }

    if (field === "first" || field === "last") {
      setDraft({
        ...draft,
        name: {
          ...draft.name,
          [field]: value,
        },
      });
      return;
    }

    if (field === "city" || field === "state" || field === "country") {
      setDraft({
        ...draft,
        location: {
          ...draft.location,
          [field]: value,
        },
      });
      return;
    }

    setDraft({
      ...draft,
      [field]: value,
    });
  };

  const saveDraft = async () => {
    if (!draft) {
      return;
    }
    try {
      setIsSaving(true);
      setError(null);
      const updated = await updateUser(draft);
      setProfile(updated);
      closeEditor();
    } catch {
      setError("Unable to update user.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isAuthLoading || loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!profile) {
    return (
      <Container maxWidth="sm">
        <Alert severity="error">User not found.</Alert>
      </Container>
    );
  }

  return (
    <Box component="main" sx={{ minHeight: "100vh", py: { xs: 4, md: 6 } }}>
      <Container maxWidth="md">
        <Stack spacing={3}>
          <Box>
            <Button component={Link} href="/" variant="outlined">
              Main
            </Button>
          </Box>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar
                  src={profile.picture.large}
                  alt={`${profile.name.first} ${profile.name.last}`}
                  sx={{ width: 72, height: 72 }}
                />
                <Box>
                  <Typography variant="h5">
                    {profile.name.first} {profile.name.last}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {profile.email}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {profile.location.city}, {profile.location.state},{" "}
                    {profile.location.country}
                  </Typography>
                </Box>
                <Box sx={{ ml: "auto" }}>
                  <Button
                    variant="outlined"
                    onClick={openEditor}
                    disabled={!isAdmin}
                  >
                    Edit user
                  </Button>
                </Box>
              </Stack>
            </CardContent>
          </Card>

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Card>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6">Send a message</Typography>
                <Stack direction="row" spacing={1}>
                  {["😀", "😊", "👍", "🎉", "❤️"].map((emoji) => (
                    <Button
                      key={emoji}
                      variant="outlined"
                      size="small"
                      onClick={() => setMessageText((prev) => `${prev}${emoji}`)}
                    >
                      {emoji}
                    </Button>
                  ))}
                </Stack>
                <TextField
                  label="Message"
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  multiline
                  minRows={3}
                  fullWidth
                />
                <Button
                  variant="contained"
                  onClick={handleSend}
                  disabled={isSaving || !messageText.trim()}
                >
                  {isSaving ? "Sending..." : "Send"}
                </Button>
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6">Messages</Typography>
                {messages.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No messages yet.
                  </Typography>
                ) : (
                  messages.map((message) => (
                    <Box key={message.id}>
                      <Typography variant="body1">
                        {message.content}
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={2}
                        alignItems="center"
                        sx={{ mt: 0.5 }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          From: {message.senderName ?? "Unknown"}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(message.createdAt).toLocaleString()}
                        </Typography>
                        <Button
                          size="small"
                          color="error"
                          onClick={() => handleDeleteMessage(message.id)}
                          disabled={isSaving}
                        >
                          Delete
                        </Button>
                      </Stack>
                    </Box>
                  ))
                )}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>

      <Dialog open={isEditing} onClose={closeEditor} fullWidth>
        <DialogTitle>Edit user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="First name"
              value={draft?.name.first ?? ""}
              onChange={(event) =>
                handleDraftChange("first", event.target.value)
              }
              fullWidth
            />
            <TextField
              label="Last name"
              value={draft?.name.last ?? ""}
              onChange={(event) =>
                handleDraftChange("last", event.target.value)
              }
              fullWidth
            />
            <TextField
              label="Email"
              value={draft?.email ?? ""}
              onChange={(event) =>
                handleDraftChange("email", event.target.value)
              }
              fullWidth
            />
            <TextField
              label="Phone"
              value={draft?.phone ?? ""}
              onChange={(event) =>
                handleDraftChange("phone", event.target.value)
              }
              fullWidth
            />
            <TextField
              label="City"
              value={draft?.location.city ?? ""}
              onChange={(event) =>
                handleDraftChange("city", event.target.value)
              }
              fullWidth
            />
            <TextField
              label="State"
              value={draft?.location.state ?? ""}
              onChange={(event) =>
                handleDraftChange("state", event.target.value)
              }
              fullWidth
            />
            <TextField
              label="Country"
              value={draft?.location.country ?? ""}
              onChange={(event) =>
                handleDraftChange("country", event.target.value)
              }
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEditor} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={saveDraft}
            disabled={!draft || isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
