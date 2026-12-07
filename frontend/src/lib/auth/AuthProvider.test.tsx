import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { RequireAuth } from "@/components/auth/RequireAuth";
import { navigationState, routerMock } from "@/test/navigation";
import { jsonResponse, renderWithProviders } from "@/test/utils";

import { useAuth } from "./AuthProvider";

const expired = { access_token: "old-access", refresh_token: "old-refresh", token_type: "bearer" };
const renewed = { access_token: "new-access", refresh_token: "new-refresh", token_type: "bearer" };
const profile = {
  user: {
    id: "officer-id", full_name: "Test Officer", email: "officer@example.com",
    role: "supervisor", unit_code: "HQ", is_active: true,
  },
};

function ProtectedRequests() {
  const { request } = useAuth();
  return <button onClick={() => {
    void Promise.allSettled([request("/cases"), request("/users")]);
  }}>Load records</button>;
}

it("shares one refresh across concurrent 401s and retries both protected requests", async () => {
  window.sessionStorage.setItem("haki360.session", JSON.stringify(expired));
  const requests: string[] = [];
  const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, options) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/me")) return jsonResponse(profile);
    if (url.pathname.endsWith("/auth/refresh")) {
      expect(JSON.parse(String(options?.body))).toEqual({ refresh_token: expired.refresh_token });
      return jsonResponse(renewed);
    }
    const token = new Headers(options?.headers).get("authorization");
    requests.push(`${url.pathname} ${token}`);
    return token === "Bearer new-access"
      ? jsonResponse([])
      : jsonResponse({ message: "Expired token" }, 401);
  });
  const { user } = renderWithProviders(<RequireAuth><ProtectedRequests /></RequireAuth>);
  await user.click(await screen.findByRole("button", { name: "Load records" }));

  await vi.waitFor(() => expect(requests).toEqual([
    "/api/v1/cases Bearer old-access",
    "/api/v1/users Bearer old-access",
    "/api/v1/cases Bearer new-access",
    "/api/v1/users Bearer new-access",
  ]));
  expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/auth/refresh"))).toHaveLength(1);
  expect(JSON.parse(window.sessionStorage.getItem("haki360.session") ?? "{}")).toEqual(renewed);
});

it("clears the expired session and redirects to sign-in when refresh is denied", async () => {
  window.sessionStorage.setItem("haki360.session", JSON.stringify(expired));
  navigationState.pathname = "/cases/example/risk";
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
    String(input).endsWith("/auth/me") ? jsonResponse(profile) : jsonResponse({ message: "Expired token" }, 401),
  );

  const { user } = renderWithProviders(<RequireAuth><ProtectedRequests /></RequireAuth>);
  await user.click(await screen.findByRole("button", { name: "Load records" }));

  await vi.waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/login?next=%2Fcases%2Fexample%2Frisk"));
  expect(window.sessionStorage.getItem("haki360.session")).toBeNull();
});
