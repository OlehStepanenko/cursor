"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Container,
  Stack,
  Typography,
  Button,
  CircularProgress,
  Alert,
} from "@mui/material";
import Link from "next/link";
import { useAuth } from "@/features/auth/model/auth-context";
import { fetchFriends, removeFriend } from "@/features/friends/api/friends";
import type { User } from "@/entities/user/model/types";

export default function OfficePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [friends, setFriends] = useState<User[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!user?.email) {
      setLoadingFriends(false);
      return;
    }
    let isActive = true;

    const loadFriends = async () => {
      try {
        setLoadingFriends(true);
        setError(null);
        const data = await fetchFriends();
        if (isActive) {
          setFriends(data);
        }
      } catch {
        if (isActive) {
          setError("Unable to load friends.");
        }
      } finally {
        if (isActive) {
          setLoadingFriends(false);
        }
      }
    };

    loadFriends();

    return () => {
      isActive = false;
    };
  }, [user?.email]);

  const handleRemoveFriend = async (friendId: string) => {
    if (!user?.email) {
      return;
    }
    try {
      setError(null);
      await removeFriend(friendId);
      setFriends((prev) => prev.filter((friend) => friend.id !== friendId));
    } catch {
      setError("Unable to remove friend.");
    }
  };

  if (!user) {
    return null;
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
          <Typography variant="h4">Office dashboard</Typography>
          <Card>
            <CardContent>
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar sx={{ bgcolor: "primary.main" }}>
                  {user.displayName.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h6">{user.displayName}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {user.email}
                  </Typography>
                  <Typography variant="body2">Role: {user.role}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
          <Typography variant="body1" color="text.secondary">
            This office area is protected by the sign-in flow. Add internal
            tools or private data here.
          </Typography>

          <Card>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6">Friends</Typography>
                {error ? <Alert severity="error">{error}</Alert> : null}
                {loadingFriends ? (
                  <Box sx={{ display: "flex", justifyContent: "center" }}>
                    <CircularProgress size={24} />
                  </Box>
                ) : friends.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No friends yet. Add friends from the directory.
                  </Typography>
                ) : (
                  friends.map((friend) => (
                    <Card key={friend.id} variant="outlined">
                      <CardContent>
                        <Stack
                          direction={{ xs: "column", sm: "row" }}
                          spacing={2}
                          alignItems={{ xs: "flex-start", sm: "center" }}
                          justifyContent="space-between"
                        >
                          <Stack direction="row" spacing={2} alignItems="center">
                            <Avatar src={friend.picture.large} />
                            <Box>
                              <Typography variant="subtitle1">
                                {friend.name.first} {friend.name.last}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {friend.email}
                              </Typography>
                            </Box>
                          </Stack>
                          <Button
                            color="error"
                            size="small"
                            onClick={() => handleRemoveFriend(friend.id)}
                          >
                            Remove
                          </Button>
                        </Stack>
                      </CardContent>
                    </Card>
                  ))
                )}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
