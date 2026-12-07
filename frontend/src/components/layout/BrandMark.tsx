import BalanceIcon from "@mui/icons-material/Balance";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

interface BrandMarkProps {
  /** Text colour; defaults to inheriting from the parent. */
  color?: string;
}

export function BrandMark({ color = "inherit" }: BrandMarkProps) {
  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1, color }}>
      <Box
        aria-hidden
        sx={{
          display: "grid",
          placeItems: "center",
          width: 34,
          height: 34,
          borderRadius: "8px",
          bgcolor: "secondary.main",
          color: "primary.main",
        }}
      >
        <BalanceIcon fontSize="small" />
      </Box>
      <Typography component="span" sx={{ fontWeight: 700, fontSize: "1.15rem", letterSpacing: "0.02em" }}>
        HAKI 360
      </Typography>
    </Box>
  );
}
