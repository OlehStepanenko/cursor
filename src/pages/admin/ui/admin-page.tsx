"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { useAuth } from "@/features/auth/model/auth-context";
import { getAuthHeaders } from "@/shared/api/auth-headers";

type AdminRecordResponse = {
  users: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    city: string;
    state: string;
    country: string;
  }>;
  messages: Array<{
    id: string;
    userId: string;
    content: string;
    createdAt: string;
    senderName: string | null;
    senderEmail: string | null;
  }>;
  friends: Array<{
    id: string;
    ownerEmail: string;
    friendId: string;
    createdAt: string;
  }>;
};

export default function AdminPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState<AdminRecordResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const totalUsers = records?.users.length ?? 0;
  const totalMessages = records?.messages.length ?? 0;
  const totalFriends = records?.friends.length ?? 0;
  const maxValue = Math.max(totalUsers, totalMessages, totalFriends, 1);

  useEffect(() => {
    let isActive = true;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch("/api/admin/records", {
          headers: getAuthHeaders(),
        });

        if (response.status === 401) {
          throw new Error("Unauthorized");
        }
        if (response.status === 403) {
          throw new Error("Forbidden");
        }
        if (!response.ok) {
          throw new Error("Failed");
        }

        const data = (await response.json()) as AdminRecordResponse;
        if (isActive) {
          setRecords(data);
        }
      } catch (err) {
        if (!isActive) {
          return;
        }
        if (err instanceof Error && err.message === "Forbidden") {
          setError("Admin access required.");
          return;
        }
        if (err instanceof Error && err.message === "Unauthorized") {
          setError("Please sign in.");
          return;
        }
        setError("Unable to load records.");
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
  }, [user?.email]);

  return (
    <Box component="main" sx={{ minHeight: "100vh", py: { xs: 4, md: 6 } }}>
      <Container maxWidth="md">
        <Stack spacing={3}>
          <Box>
            <Button component={Link} href="/" variant="outlined">
              Main
            </Button>
          </Box>
          <Typography variant="h4">Admin records</Typography>

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error">{error}</Alert>
          ) : records ? (
            <Stack spacing={3}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Quick actions
                  </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <Button component={Link} href="/" variant="outlined">
                      Open directory
                    </Button>
                    <Button component={Link} href="/office" variant="outlined">
                      Office dashboard
                    </Button>
                  </Stack>
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Records overview
                  </Typography>
                  <Stack spacing={2}>
                    {[
                      { label: "Users", value: totalUsers },
                      { label: "Messages", value: totalMessages },
                      { label: "Friends", value: totalFriends },
                    ].map((item) => (
                      <Box key={item.label}>
                        <Stack
                          direction="row"
                          spacing={2}
                          alignItems="center"
                          sx={{ mb: 0.5 }}
                        >
                          <Typography variant="body2" sx={{ minWidth: 80 }}>
                            {item.label}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {item.value}
                          </Typography>
                        </Stack>
                        <Box
                          sx={{
                            height: 10,
                            borderRadius: 999,
                            backgroundColor: "grey.200",
                            overflow: "hidden",
                          }}
                        >
                          <Box
                            sx={{
                              height: "100%",
                              width: `${(item.value / maxValue) * 100}%`,
                              backgroundColor: "primary.main",
                            }}
                          />
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Users
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total: {totalUsers}
                  </Typography>
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Messages
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total: {totalMessages}
                  </Typography>
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Friends
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total: {totalFriends}
                  </Typography>
                </CardContent>
              </Card>
            </Stack>
          ) : null}
        </Stack>
      </Container>
    </Box>
  );
}
