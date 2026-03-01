"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Email, LocationOn, Phone } from "@mui/icons-material";
import { useAuth } from "@/features/auth/model/auth-context";
import type { User } from "@/entities/user/model/types";
import {
  createUser,
  deleteUser as deleteUserApi,
  fetchUsers,
} from "@/entities/user/api/users";
import { addFriend, fetchFriends } from "@/features/friends/api/friends";

export default function UserDirectory() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const isAdmin = user?.role === "admin";
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newUserDraft, setNewUserDraft] = useState<User | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isAuthLoading) {
      return;
    }
    if (!user) {
      setUsers([]);
      setLoading(false);
      return;
    }
    let isActive = true;

    const loadUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        const [data, friends] = await Promise.all([
          fetchUsers(),
          user?.email ? fetchFriends() : Promise.resolve([]),
        ]);
        if (isActive) {
          setUsers(data);
          setFriendIds(new Set(friends.map((friend) => friend.id)));
        }
      } catch {
        if (isActive) {
          setError("Unable to load users. Please try again later.");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      isActive = false;
    };
  }, [user, isAuthLoading]);


  const openCreateDialog = () => {
    setNewUserDraft({
      id: `manual-${Date.now()}`,
      name: { first: "", last: "" },
      email: "",
      phone: "",
      location: { city: "", state: "", country: "" },
      picture: { large: "", medium: "", thumbnail: "" },
    });
    setIsCreating(true);
  };

  const closeCreateDialog = () => {
    setIsCreating(false);
    setNewUserDraft(null);
  };

  const handleNewUserChange = (
    field: keyof User["name"] | keyof User["location"] | "email" | "phone",
    value: string,
  ) => {
    if (!newUserDraft) {
      return;
    }

    if (field === "first" || field === "last") {
      setNewUserDraft({
        ...newUserDraft,
        name: {
          ...newUserDraft.name,
          [field]: value,
        },
      });
      return;
    }

    if (field === "city" || field === "state" || field === "country") {
      setNewUserDraft({
        ...newUserDraft,
        location: {
          ...newUserDraft.location,
          [field]: value,
        },
      });
      return;
    }

    setNewUserDraft({
      ...newUserDraft,
      [field]: value,
    });
  };

  const saveNewUser = async () => {
    if (!newUserDraft) {
      return;
    }
    try {
      setIsSaving(true);
      setError(null);
      const created = await createUser(newUserDraft);
      setUsers((prev) => [created, ...prev]);
      closeCreateDialog();
    } catch {
      setError("Unable to create user. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpload = (file: File | null) => {
    if (!file || !newUserDraft) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setNewUserDraft((prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          picture: {
            large: result,
            medium: result,
            thumbnail: result,
          },
        };
      });
    };
    reader.readAsDataURL(file);
  };

  const deleteUser = async (userId: string) => {
    try {
      setIsSaving(true);
      setError(null);
      await deleteUserApi(userId);
      setUsers((prev) => prev.filter((item) => item.id !== userId));
    } catch {
      setError("Unable to delete user. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddFriend = async (friendId: string) => {
    if (!user?.email) {
      return;
    }
    try {
      setIsSaving(true);
      setError(null);
      await addFriend(friendId);
      setFriendIds((prev) => new Set(prev).add(friendId));
    } catch {
      setError("Unable to add friend. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };


  if (isAuthLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return (
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h6">Sign in to view user profiles</Typography>
            <Typography variant="body2" color="text.secondary">
              Access to the directory is protected. Sign in to continue.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  return (
    <Stack spacing={2}>
      <Box>
        <Button
          variant="contained"
          onClick={openCreateDialog}
          disabled={isSaving || !isAdmin}
        >
          Add user manually
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(3, 1fr)",
            },
            gap: 3,
          }}
        >
          {users.map((item) => (
            <Box key={item.id}>
              <Card
                sx={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar
                      src={item.picture.large}
                      alt={`${item.name.first} ${item.name.last}`}
                      sx={{ width: 64, height: 64 }}
                    />
                    <Box>
                      <Typography variant="h6">
                        {item.name.first} {item.name.last}
                      </Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Email fontSize="small" color="action" />
                        <Typography variant="body2" color="text.secondary">
                          {item.email}
                        </Typography>
                      </Stack>
                    </Box>
                  </Stack>

                  <Stack spacing={1.2} sx={{ mt: 2 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <LocationOn fontSize="small" color="action" />
                      <Typography variant="body2">
                        {item.location.city}, {item.location.state}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Phone fontSize="small" color="action" />
                      <Typography variant="body2">{item.phone}</Typography>
                    </Stack>
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    <Chip
                      label={item.location.country}
                      color="secondary"
                      size="small"
                    />
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      component={Link}
                      href={`/users/${item.id}`}
                    >
                      Open
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => handleAddFriend(item.id)}
                      disabled={isSaving || friendIds.has(item.id)}
                    >
                      {friendIds.has(item.id) ? "Friend" : "Add friend"}
                    </Button>
                    <Button
                      variant="text"
                      size="small"
                      color="error"
                      onClick={() => deleteUser(item.id)}
                      disabled={isSaving || !isAdmin}
                    >
                      Delete
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Box>
          ))}
        </Box>
      )}

      <Dialog open={isCreating} onClose={closeCreateDialog} fullWidth>
        <DialogTitle>Add user manually</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="First name"
              value={newUserDraft?.name.first ?? ""}
              onChange={(event) =>
                handleNewUserChange("first", event.target.value)
              }
              fullWidth
              required
            />
            <TextField
              label="Last name"
              value={newUserDraft?.name.last ?? ""}
              onChange={(event) =>
                handleNewUserChange("last", event.target.value)
              }
              fullWidth
              required
            />
            <TextField
              label="Email"
              value={newUserDraft?.email ?? ""}
              onChange={(event) =>
                handleNewUserChange("email", event.target.value)
              }
              fullWidth
              required
            />
            <TextField
              label="Phone"
              value={newUserDraft?.phone ?? ""}
              onChange={(event) =>
                handleNewUserChange("phone", event.target.value)
              }
              fullWidth
              required
            />
            <TextField
              label="City"
              value={newUserDraft?.location.city ?? ""}
              onChange={(event) =>
                handleNewUserChange("city", event.target.value)
              }
              fullWidth
              required
            />
            <TextField
              label="State"
              value={newUserDraft?.location.state ?? ""}
              onChange={(event) =>
                handleNewUserChange("state", event.target.value)
              }
              fullWidth
              required
            />
            <TextField
              label="Country"
              value={newUserDraft?.location.country ?? ""}
              onChange={(event) =>
                handleNewUserChange("country", event.target.value)
              }
              fullWidth
              required
            />
            <Stack spacing={1}>
              <Typography variant="body2" color="text.secondary">
                Upload photo
              </Typography>
              <Button variant="outlined" component="label">
                Choose file
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(event) =>
                    handlePhotoUpload(event.target.files?.[0] ?? null)
                  }
                />
              </Button>
              {newUserDraft?.picture.large ? (
                <Avatar
                  src={newUserDraft.picture.large}
                  alt="Uploaded user avatar"
                  sx={{ width: 72, height: 72 }}
                />
              ) : null}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeCreateDialog} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={saveNewUser}
            disabled={!newUserDraft || isSaving}
          >
            {isSaving ? "Adding..." : "Add user"}
          </Button>
        </DialogActions>
      </Dialog>

    </Stack>
  );
}
