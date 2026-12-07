"use client";

import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import SearchIcon from "@mui/icons-material/Search";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useEffect, useRef, useState } from "react";

interface ComplaintSuccessProps {
  reference: string;
  onReset: () => void;
}

export function ComplaintSuccess({ reference, onReset }: ComplaintSuccessProps) {
  const [copied, setCopied] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the confirmation so screen readers announce it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 3, md: 5 }, textAlign: "center" }}>
      <Stack spacing={3} sx={{ alignItems: "center" }}>
        <CheckCircleOutlineIcon aria-hidden sx={{ fontSize: 56, color: "success.main" }} />
        <Typography
          variant="h4"
          component="h2"
          ref={headingRef}
          tabIndex={-1}
          sx={{ outline: "none" }}
        >
          Your complaint has been received
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 520 }}>
          Keep this reference number safe. You will need it to track your case.
        </Typography>

        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            px: 3,
            py: 1.5,
            borderRadius: 2,
            border: 2,
            borderColor: "secondary.main",
            bgcolor: "background.default",
          }}
        >
          <Typography
            data-testid="case-reference"
            sx={{ fontFamily: "monospace", fontSize: "1.5rem", fontWeight: 700 }}
          >
            {reference}
          </Typography>
          <Tooltip title={copied ? "Copied" : "Copy reference"}>
            <IconButton aria-label="Copy reference" onClick={copy}>
              <ContentCopyIcon />
            </IconButton>
          </Tooltip>
        </Box>
        <Typography role="status" variant="body2" color="text.secondary" sx={{ minHeight: 20 }}>
          {copied ? "Reference copied to clipboard." : ""}
        </Typography>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button
            href={`/track/${encodeURIComponent(reference)}`}
            variant="contained"
            startIcon={<SearchIcon />}
          >
            Track this case
          </Button>
          <Button variant="outlined" onClick={onReset}>
            Report another case
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
