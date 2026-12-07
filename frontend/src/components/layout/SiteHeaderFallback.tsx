import AppBar from "@mui/material/AppBar";
import Container from "@mui/material/Container";
import Toolbar from "@mui/material/Toolbar";

import { BrandMark } from "./BrandMark";

/** Static header shown in the prerendered shell until the interactive header loads. */
export function SiteHeaderFallback() {
  return (
    <AppBar position="sticky">
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 60, md: 68 } }}>
          <BrandMark />
        </Toolbar>
      </Container>
    </AppBar>
  );
}
