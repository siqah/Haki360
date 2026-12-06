import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { navigationState, routerMock } from "@/test/navigation";
import { jsonResponse, renderWithProviders } from "@/test/utils";

import { LoginForm } from "./LoginForm";

const tokens = { access_token: "access-1", refresh_token: "refresh-1", token_type: "bearer" };
const me = {
  user: {
    id: "u1",
    email: "sam.supervisor@haki360.co.ke",
    full_name: "Sam Supervisor",
    role: "supervisor",
    unit_code: "HQ",
    is_active: true,
  },
};

function mockBackend() {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith("/auth/login")) return jsonResponse(tokens);
    if (url.endsWith("/auth/me")) return jsonResponse(me);
    throw new Error(`Unexpected request: ${url}`);
  });
}

describe("LoginForm", () => {
  it("validates fields before calling the API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { user } = renderWithProviders(<LoginForm />);

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in, stores the session and redirects to a safe next path", async () => {
    mockBackend();
    navigationState.searchParams = new URLSearchParams({ next: "/cases/abc" });
    const { user } = renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/email address/i), "sam.supervisor@haki360.co.ke");
    await user.type(screen.getByLabelText(/^password/i), "Demo1234!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await vi.waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/cases/abc"));
    expect(JSON.parse(window.sessionStorage.getItem("haki360.session") ?? "{}")).toEqual(tokens);
  });

  it("ignores an off-site next parameter", async () => {
    mockBackend();
    navigationState.searchParams = new URLSearchParams({ next: "https://evil.example" });
    const { user } = renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/email address/i), "sam.supervisor@haki360.co.ke");
    await user.type(screen.getByLabelText(/^password/i), "Demo1234!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await vi.waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/cases"));
  });

  it("shows a generic error for wrong credentials", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ error: "unauthorized", message: "Incorrect email or password" }, 401),
    );
    const { user } = renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/email address/i), "sam.supervisor@haki360.co.ke");
    await user.type(screen.getByLabelText(/^password/i), "wrong");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/email or password is incorrect/i);
    expect(routerMock.replace).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem("haki360.session")).toBeNull();
  });

  it("toggles password visibility", async () => {
    const { user } = renderWithProviders(<LoginForm />);
    const password = screen.getByLabelText(/^password/i);

    expect(password).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(password).toHaveAttribute("type", "text");
  });
});
