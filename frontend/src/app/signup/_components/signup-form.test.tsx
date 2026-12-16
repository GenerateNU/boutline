import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { signup } from "@/features/auth/services/auth-actions";

import { SignupForm } from "./signup-form";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
// next/jest rewrites the @/ alias in imports but not in jest.mock paths.
jest.mock("../../../features/auth/services/auth-actions", () => ({ signup: jest.fn() }));

function fillAndSubmit(confirm: string, password = "secret12") {
  const values = {
    "First Name": "Ada",
    "Last Name": "Lovelace",
    Email: "ada@example.com",
    "New Password": password,
    "Confirm Password": confirm,
  };
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label, { exact: false }), { target: { value } });
  }
  fireEvent.click(screen.getByRole("button", { name: "Register" }));
}

describe("SignupForm", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    {
      name: "rejects a password over 72 bytes even when it is under 72 characters",
      password: `${"é".repeat(40)}1`,
      confirm: `${"é".repeat(40)}1`,
      result: { ok: true, user: { id: "u1" } },
      alert: "at most 72 bytes",
      redirected: false,
      calls: 0,
    },
    {
      name: "rejects a password without a number without calling the server",
      password: "abcdefgh",
      confirm: "abcdefgh",
      result: { ok: true, user: { id: "u1" } },
      alert: "at least 8 characters and include a letter and a number",
      redirected: false,
      calls: 0,
    },
    {
      name: "rejects a password under 8 characters without calling the server",
      password: "abc1234",
      confirm: "abc1234",
      result: { ok: true, user: { id: "u1" } },
      alert: "at least 8 characters and include a letter and a number",
      redirected: false,
      calls: 0,
    },
    {
      name: "rejects mismatched passwords without calling the server",
      confirm: "other",
      result: { ok: true, user: { id: "u1" } },
      alert: "Passwords don't match.",
      redirected: false,
      calls: 0,
    },
    {
      name: "shows the server error when signup fails",
      confirm: "secret12",
      result: { ok: false, error: "email already in use" },
      alert: "email already in use",
      redirected: false,
      calls: 1,
    },
    {
      name: "redirects after a successful signup",
      confirm: "secret12",
      result: { ok: true, user: { id: "u1" } },
      alert: null,
      redirected: true,
      calls: 1,
    },
  ])("$name", async ({ password, confirm, result, alert, redirected, calls }) => {
    jest.mocked(signup).mockResolvedValue(result as never);
    render(<SignupForm redirectTo="/admin" loginHref="/login" />);

    fillAndSubmit(confirm, password);

    if (alert) {
      expect(await screen.findByRole("alert")).toHaveTextContent(alert);
    }
    await waitFor(() => expect(push).toHaveBeenCalledTimes(redirected ? 1 : 0));
    expect(signup).toHaveBeenCalledTimes(calls);
    if (redirected) {
      expect(push).toHaveBeenCalledWith("/admin");
    }
  });

  it("shows the password requirements under the field", () => {
    render(<SignupForm redirectTo="/admin" loginHref="/login" />);

    expect(screen.getByLabelText("New Password", { exact: false })).toHaveAccessibleDescription(
      "At least 8 characters, with a letter and a number.",
    );
  });

  it("autofills the demo presenter with matching passwords", async () => {
    render(<SignupForm redirectTo="/admin" loginHref="/login" />);
    const password = screen.getByLabelText("New Password", { exact: false });

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));

    await waitFor(() => expect(screen.getByLabelText("First Name", { exact: false })).toHaveValue("Demo"));
    expect(screen.getByLabelText("Last Name", { exact: false })).toHaveValue("Presenter");
    expect((screen.getByLabelText("Email", { exact: false }) as HTMLInputElement).value).toMatch(
      /^demo\..+@boutline\.dev$/,
    );
    expect(password).toHaveValue("password123");
    expect(screen.getByLabelText("Confirm Password", { exact: false })).toHaveValue("password123");
  });
});
