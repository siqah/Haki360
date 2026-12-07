import { apiFetch } from "./client";
import type {
  IntakeResult,
  MeResponse,
  PublicIntake,
  PublicJourney,
  TokenPair,
} from "./types";

export function submitPublicComplaint(payload: PublicIntake) {
  return apiFetch<IntakeResult>("/intake/public", {
    method: "POST",
    body: payload,
  });
}

export function getJourney(reference: string) {
  return apiFetch<PublicJourney>(
    `/journey/${encodeURIComponent(reference)}`,
  );
}

export function login(email: string, password: string) {
  return apiFetch<TokenPair>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function getCurrentUser(token: string) {
  return apiFetch<MeResponse>("/auth/me", { token });
}

export function refreshSession(refreshToken: string) {
  return apiFetch<TokenPair>("/auth/refresh", {
    method: "POST",
    body: { refresh_token: refreshToken },
  });
}
