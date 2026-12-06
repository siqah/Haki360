import { describe, expect, it, vi } from "vitest";

import { jsonResponse } from "@/test/utils";

import { API_BASE_URL, ApiError, apiFetch } from "./client";

describe("apiFetch", () => {
  it("sends JSON bodies with the right headers and returns parsed JSON", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ ok: true }));

    const result = await apiFetch<{ ok: boolean }>("/things", {
      method: "POST",
      body: { name: "x" },
      token: "abc",
    });

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/things`);
    expect(init?.body).toBe(JSON.stringify({ name: "x" }));
    const headers = new Headers(init?.headers);
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Authorization")).toBe("Bearer abc");
  });

  it("omits Authorization and Content-Type when there is no token or body", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({}));
    await apiFetch("/health");
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.has("Authorization")).toBe(false);
    expect(headers.has("Content-Type")).toBe(false);
  });

  it("maps backend domain errors to ApiError", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ error: "not_found", message: "Case not found" }, 404),
    );

    const error = await apiFetch("/cases/1").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: "not_found", message: "Case not found" });
  });

  it("uses the first FastAPI validation message for 422 responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ detail: [{ msg: "value is not a valid email address", loc: ["body", "email"] }] }, 422),
    );

    await expect(apiFetch("/auth/login")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
      message: "value is not a valid email address",
    });
  });

  it("raises a friendly network error when fetch rejects", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(apiFetch("/health")).rejects.toMatchObject({
      status: 0,
      code: "network_error",
    });
  });
});
