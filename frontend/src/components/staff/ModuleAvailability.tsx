"use client";

import { Alert, Stack } from "@mui/material";
import { useCallback } from "react";

import { Panel, Resource, useResource, useStaffApi } from "./workspace";

export function ModuleAvailability() {
  return (
    <Stack spacing={2}>
      <ModuleCard name="bhadr" title="BHADR" />
      <ModuleCard name="prosecution" title="Prosecution" />
    </Stack>
  );
}

function ModuleCard({ name, title }: { name: "bhadr" | "prosecution"; title: string }) {
  const api = useStaffApi();
  const availability = useResource(useCallback(() => api.moduleStatus(name), [api, name]));
  return <Panel title={title}>
    <Resource state={availability}>{(module) => (
      <Alert severity={module.ready ? "success" : "info"}>{module.detail}</Alert>
    )}</Resource>
  </Panel>;
}
