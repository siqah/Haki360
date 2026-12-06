import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { routerMock } from "@/test/navigation";
import { jsonResponse, renderWithProviders } from "@/test/utils";

import { JourneyView } from "./JourneyView";
import { TrackSearchForm } from "./TrackSearchForm";

describe("TrackSearchForm", () => {
  it("normalizes the reference and navigates to the tracker", async () => {
    const { user } = renderWithProviders(<TrackSearchForm />);

    await user.type(screen.getByLabelText(/case reference/i), " haki-2026-000021 ");
    await user.click(screen.getByRole("button", { name: /track case/i }));

    expect(routerMock.push).toHaveBeenCalledWith("/track/HAKI-2026-000021");
  });

  it("rejects a malformed reference without navigating", async () => {
    const { user } = renderWithProviders(<TrackSearchForm />);

    await user.type(screen.getByLabelText(/case reference/i), "12345");
    await user.click(screen.getByRole("button", { name: /track case/i }));

    expect(screen.getByText(/format HAKI-2026-000021/i)).toBeInTheDocument();
    expect(routerMock.push).not.toHaveBeenCalled();
  });
});

describe("JourneyView", () => {
  it("renders only the public journey fields and marks the current stage", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        reference: "HAKI-2026-000021",
        milestone: "in_progress",
        milestone_label: "In progress",
        public_summary: "Boundary dispute under investigation.",
        county: "Nairobi",
        updated_at: "2026-11-15T10:00:00Z",
      }),
    );

    renderWithProviders(<JourneyView reference="HAKI-2026-000021" />);

    expect(
      await screen.findByRole("heading", { name: "HAKI-2026-000021" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Boundary dispute under investigation.")).toBeInTheDocument();
    expect(screen.getByText(/Nairobi County/)).toBeInTheDocument();

    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(4);
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(steps[1]).toHaveTextContent(/in progress \(current stage\)/i);
    expect(steps[0]).toHaveTextContent(/received \(completed\)/i);
  });

  it("shows a not-found message for an unknown reference", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ error: "not_found", message: "No public record matches that reference" }, 404),
    );

    renderWithProviders(<JourneyView reference="HAKI-2026-999999" />);

    expect(await screen.findByText(/no case found/i)).toBeInTheDocument();
  });

  it("lets the user retry after a network error", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(
        jsonResponse({
          reference: "HAKI-2026-000021",
          milestone: "received",
          milestone_label: "Received",
          public_summary: "",
          county: "Nairobi",
          updated_at: "2026-11-15T10:00:00Z",
        }),
      );

    const { user } = renderWithProviders(<JourneyView reference="HAKI-2026-000021" />);

    await user.click(await screen.findByRole("button", { name: /retry/i }));

    expect(
      await screen.findByRole("heading", { name: "HAKI-2026-000021" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
