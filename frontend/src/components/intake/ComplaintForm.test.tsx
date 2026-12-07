import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { jsonResponse, renderWithProviders } from "@/test/utils";

import { ComplaintForm } from "./ComplaintForm";

type User = ReturnType<typeof renderWithProviders>["user"];

/** Focus a field and paste text: much faster than typing long strings key by key. */
async function enter(user: User, label: RegExp, text: string) {
  await user.click(screen.getByLabelText(label));
  await user.paste(text);
}

async function fillValidForm(user: User) {
  await enter(user, /short title/i, "Unpaid wages at a depot");
  await enter(
    user,
    /describe what happened/i,
    "Workers say wages stopped in October and nobody responds.",
  );
  await user.selectOptions(screen.getByLabelText(/county/i), "Kisumu");
  await user.selectOptions(screen.getByLabelText(/type of complaint/i), "labour");
  await enter(user, /full name/i, "Peter Otieno");
  await enter(user, /phone number or email/i, "0712345678");
  await user.click(screen.getByRole("checkbox", { name: /i consent/i }));
}

describe("ComplaintForm", () => {
  it("shows validation errors and does not call the API when empty", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const { user } = renderWithProviders(<ComplaintForm />);

    await user.click(screen.getByRole("button", { name: /submit complaint/i }));

    expect(screen.getByText(/give your complaint a short title/i)).toBeInTheDocument();
    expect(screen.getByText(/you must give consent/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/short title/i)).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits a valid complaint and shows the case reference", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          case: { id: "c1", reference: "HAKI-2026-000022", status: "submitted" },
          possible_duplicates: [],
        },
        201,
      ),
    );
    const { user } = renderWithProviders(<ComplaintForm />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /submit complaint/i }));

    expect(await screen.findByTestId("case-reference")).toHaveTextContent("HAKI-2026-000022");
    expect(screen.getByRole("link", { name: /track this case/i })).toHaveAttribute(
      "href",
      "/track/HAKI-2026-000022",
    );

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/intake\/public$/);
    expect(JSON.parse(String(init?.body))).toEqual({
      title: "Unpaid wages at a depot",
      summary: "Workers say wages stopped in October and nobody responds.",
      county: "Kisumu",
      category: "labour",
      complainant_name: "Peter Otieno",
      complainant_contact: "0712345678",
      consent_given: true,
    });
  });

  it("shows the backend message when submission fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ error: "domain_error", message: "Consent is required" }, 400),
    );
    const { user } = renderWithProviders(<ComplaintForm />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: /submit complaint/i }));

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Consent is required")).toBeInTheDocument();
    // The user's input is kept so they can retry.
    expect(screen.getByLabelText(/short title/i)).toHaveValue("Unpaid wages at a depot");
  });
});
