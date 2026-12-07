import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import SearchOffOutlinedIcon from "@mui/icons-material/SearchOffOutlined";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export default function NotFound() {
  return (
    <Container maxWidth="sm" sx={{ py: 12 }}>
      <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
        <SearchOffOutlinedIcon aria-hidden sx={{ fontSize: 56, color: "secondary.dark" }} />
        <Typography variant="h4" component="h1">
          Page not found
        </Typography>
        <Typography color="text.secondary">
          The page you are looking for does not exist or has moved.
        </Typography>
        <Button href="/" variant="contained" startIcon={<HomeOutlinedIcon />}>
          Back to home
        </Button>
      </Stack>
    </Container>
  );
}
