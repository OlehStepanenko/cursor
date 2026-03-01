"use client";

import { Box, Container, Link, Stack, Typography } from "@mui/material";
import AppHeader from "@/widgets/app-header/ui/app-header";
import UserDirectory from "@/widgets/user-directory/ui/user-directory";

export default function HomePage() {
  return (
    <Box component="main" sx={{ minHeight: "100vh", pb: { xs: 4, md: 6 } }}>
      <AppHeader />
      <Container maxWidth="lg">
        <Stack spacing={4}>
          <Box>
            <Typography variant="h3" gutterBottom>
              Open Users Directory
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              A curated list of user profiles with photos and contact details.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Data source:{" "}
              <Link
                href="https://randomuser.me"
                target="_blank"
                rel="noopener noreferrer"
              >
                Random User API
              </Link>
            </Typography>
          </Box>

          <UserDirectory />
        </Stack>
      </Container>
    </Box>
  );
}
