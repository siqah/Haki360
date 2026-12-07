"use client";

import { MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useCallback, useState } from "react";

import type { Role } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";

import { ActionForm, field, PageControls, Panel, readable, Resource, ROLES, Status, useResource, useStaffApi } from "./workspace";

export function UserAdministration() {
  const { user } = useAuth();
  const api = useStaffApi();
  const [page, setPage] = useState(1);
  const users = useResource(useCallback(() => api.listUsers(page), [api, page]));

  return (
    <Stack spacing={2}>
      <Panel title="User directory">
        <Resource state={users}>{(result) => (
          <>
            {result.items.length === 0 ? <Typography>No users found.</Typography> : (
              <TableContainer>
                <Table size="small" aria-label="User directory">
                  <TableHead><TableRow>
                    {["Name", "Email", "Role", "Unit", "Account status"].map((column) =>
                      <TableCell key={column}>{column}</TableCell>,
                    )}
                  </TableRow></TableHead>
                  <TableBody>
                    {result.items.map((person) => <TableRow key={person.id}>
                      <TableCell component="th" scope="row">{person.full_name}</TableCell>
                      <TableCell>{person.email}</TableCell>
                      <TableCell>{readable(person.role)}</TableCell>
                      <TableCell>{person.unit_code ?? "Unassigned"}</TableCell>
                      <TableCell><Status value={person.is_active ? "active" : "inactive"} /></TableCell>
                    </TableRow>)}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <PageControls page={result} setPage={setPage} />
          </>
        )}</Resource>
      </Panel>
      {user?.role === "admin" && <Panel title="Create user">
        <ActionForm label="Create account" reset run={async (data) => {
          const name = field(data, "full_name");
          if (!name) throw new Error("Enter a full name.");
          const account = await api.createUser({
            full_name: name, email: field(data, "email"), password: String(data.get("password") ?? ""),
            role_name: field(data, "role_name") as Role, unit_code: field(data, "unit_code") || null,
          });
          users.reload();
          return `Created account for ${account.full_name}.`;
        }}>
          <TextField name="full_name" label="Full name" required slotProps={{ htmlInput: { maxLength: 200 } }} />
          <TextField name="email" label="Email" type="email" required />
          <TextField name="password" label="Initial password" type="password" autoComplete="new-password" required
            slotProps={{ htmlInput: { minLength: 8, maxLength: 128 } }} />
          <TextField select name="role_name" label="Role" defaultValue="investigator">
            {ROLES.map((role) => <MenuItem key={role} value={role}>{readable(role)}</MenuItem>)}
          </TextField>
          <TextField name="unit_code" label="Unit code" />
        </ActionForm>
      </Panel>}
    </Stack>
  );
}
