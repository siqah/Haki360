import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test/utils";

import HomePage from "./page";

describe("HomePage", () => {
  it("renders the main heading and both calls to action", () => {
    renderWithProviders(<HomePage />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/report an injustice/i);
    expect(screen.getByRole("link", { name: /report a case/i })).toHaveAttribute("href", "/submit");
    expect(screen.getByRole("link", { name: /track a case/i })).toHaveAttribute("href", "/track");
  });

  it("explains the three stages and the platform features", () => {
    renderWithProviders(<HomePage />);

    for (const stage of ["Report", "Investigate", "Decide"]) {
      expect(screen.getByRole("heading", { level: 3, name: stage })).toBeInTheDocument();
    }
    for (const feature of ["Justice Pulse", "Evidence DNA", "Integrity Ledger"]) {
      expect(screen.getByRole("heading", { level: 3, name: feature })).toBeInTheDocument();
    }
  });
});
