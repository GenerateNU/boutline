import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { login } from "@/features/auth/services/auth-actions";

import { LoginForm } from "./login-form";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
// next/jest rewrites the @/ alias in imports but not in jest.mock paths.
jest.mock("../../../features/auth/services/auth-actions", () => ({ login: jest.fn() }));

function submit() {
  fireEvent.change(screen.getByLabelText("Email", { exact: false }), { target: { value: "a@b.co" } });
  fireEvent.change(screen.getByLabelText("Password", { exact: false }), { target: { value: "pw" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginForm", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    {
      name: "shows the server error when login fails",
      result: { ok: false, error: "invalid credentials" },
      alert: "invalid credentials",
      pushed: 0,
    },
    { name: "redirects after a successful login", result: { ok: true, user: { id: "u1" } }, alert: null, pushed: 1 },
  ])("$name", async ({ result, alert, pushed }) => {
    jest.mocked(login).mockResolvedValue(result as never);
    render(<LoginForm redirectTo="/admin" signupHref="/signup" />);

    submit();

    if (alert) {
      expect(await screen.findByRole("alert")).toHaveTextContent(alert);
    }
    await waitFor(() => expect(push).toHaveBeenCalledTimes(pushed));
  });

  it("drops a previous account's draft when someone else signs in", async () => {
    sessionStorage.setItem("account-owner", "u0");
    sessionStorage.setItem("account:tournament-creation-draft", "{}");
    jest.mocked(login).mockResolvedValue({ ok: true, user: { id: "u1" } } as never);
    render(<LoginForm redirectTo="/admin" signupHref="/signup" />);

    submit();

    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(sessionStorage.getItem("account:tournament-creation-draft")).toBeNull();
  });

  it("autofills the next demo account on each tap", async () => {
    render(<LoginForm redirectTo="/admin" signupHref="/signup" />);
    const email = screen.getByLabelText("Email", { exact: false });

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));
    await waitFor(() => expect(email).toHaveValue("alex.morgan@boutline.dev"));
    expect(screen.getByLabelText("Password", { exact: false })).toHaveValue("password123");

    fireEvent.click(screen.getByRole("button", { name: "Autofill" }));
    await waitFor(() => expect(email).toHaveValue("jordan.lee@boutline.dev"));
  });
});
