"use client";

import { useRouter } from "next/navigation";
import { AppBar, Button, Stack, Toolbar, Typography } from "@mui/material";
import { useAuth } from "@/features/auth/model/auth-context";

export default function AppHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <AppBar position="static" color="transparent" elevation={0}>
      <Toolbar sx={{ justifyContent: "space-between" }}>
        <Typography variant="h6">User Directory</Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          {user ? (
            <>
              <Typography variant="body2" color="text.secondary">
                {user.displayName}
              </Typography>
              <Button onClick={() => router.push("/office")}>Office</Button>
              {user.role === "admin" ? (
                <Button onClick={() => router.push("/admin")}>Admin</Button>
              ) : null}
              <Button variant="outlined" onClick={logout}>
                Sign out
              </Button>
            </>
          ) : (
            <Button variant="contained" onClick={() => router.push("/login")}>
              Sign in
            </Button>
          )}
        </Stack>
      </Toolbar>
    </AppBar>
  );
}
