import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { GlobalNav } from "@/components/primitives/global-nav";

let mockPathname = "/tournaments";

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: jest.fn() }),
}));
// next/jest rewrites the @/ alias in imports but not in jest.mock paths.
jest.mock("../../../features/auth/services/auth-actions", () => ({
  logout: jest.fn(),
}));

describe("GlobalNav", () => {
  beforeEach(() => {
    mockPathname = "/tournaments";
  });

  it.each([
    { signedIn: false, pathname: "/tournaments", href: "/tournaments" },
    { signedIn: true, pathname: "/tournaments", href: "/tournaments" },
    {
      signedIn: true,
      pathname: "/admin/tournaments/1",
      href: "/admin/tournaments",
    },
  ])(
    "links the wordmark to $href on $pathname when signed in: $signedIn",
    ({ signedIn, pathname, href }) => {
      mockPathname = pathname;
      render(<GlobalNav signedIn={signedIn} />);

      expect(screen.getByRole("link", { name: "BOUTLINE" })).toHaveAttribute(
        "href",
        href,
      );
    },
  );

  it.each([
    {
      signedIn: false,
      items: [
        "Admin Login",
        "Search Tournaments",
        "Find Private Tournament",
        "Settings",
      ],
    },
    {
      signedIn: true,
      items: [
        "Create Tournament",
        "Manage Tournaments",
        "Search Tournaments",
        "Find Private Tournament",
        "Admin Settings",
        "Demo Scenarios",
        "Logout",
      ],
    },
  ])(
    "lists the sidebar items in order when signed in: $signedIn",
    ({ signedIn, items }) => {
      render(<GlobalNav signedIn={signedIn} />);
      fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

      const drawer = screen.getByRole("dialog");
      const labels = Array.from(
        drawer.querySelectorAll("a, button"),
        (item) => item.textContent,
      ).filter((label) => label && items.includes(label));
      expect(labels).toEqual(items);
    },
  );

  it.each([true, false])(
    "shows the navbar's logout button when signed in: %s",
    (signedIn) => {
      mockPathname = "/tournaments";

      render(<GlobalNav signedIn={signedIn} />);

      expect(screen.queryByRole("button", { name: "Log out" }) !== null).toBe(
        signedIn,
      );
    },
  );

  it("marks Search Tournaments as the current item on /tournaments while signed in", () => {
    render(<GlobalNav signedIn />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

    expect(
      within(screen.getByRole("dialog")).getByRole("link", {
        name: "Search Tournaments",
      }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("opens the private tournament dialog from the signed-in menu", async () => {
    render(<GlobalNav signedIn />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Find Private Tournament" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Private tournament" }),
    ).toBeInTheDocument();
  });

  it("closes the admin drawer once logout succeeds", async () => {
    mockPathname = "/admin/tournaments";

    render(<GlobalNav signedIn />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, log out" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });
});
