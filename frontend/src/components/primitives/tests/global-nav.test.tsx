import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import { GlobalNav } from "@/components/primitives/global-nav";

let mockPathname = "/tournaments";

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: jest.fn() }),
}));
// next/jest rewrites the @/ alias in imports but not in jest.mock paths.
jest.mock("../../../features/auth/services/auth-actions", () => ({ logout: jest.fn() }));

describe("GlobalNav", () => {
  beforeEach(() => {
    mockPathname = "/tournaments";
  });

  it.each([
    { pathname: "/", href: "/tournaments" },
    { pathname: "/tournaments/t1/events", href: "/tournaments" },
    { pathname: "/settings", href: "/tournaments" },
    { pathname: "/admin/tournaments/t1", href: "/admin/tournaments" },
  ])("links the wordmark to $href from $pathname", ({ pathname, href }) => {
    mockPathname = pathname;

    render(<GlobalNav />);

    expect(screen.getByRole("link", { name: "BOUTLINE" })).toHaveAttribute("href", href);
  });

  it.each([
    {
      pathname: "/tournaments",
      items: ["Admin Login", "Search Tournaments", "Find Private Tournament", "Settings"],
    },
    {
      pathname: "/admin/tournaments",
      items: ["Create Tournament", "Manage Tournaments", "Admin Settings", "Logout"],
    },
  ])("lists the $pathname sidebar items", ({ pathname, items }) => {
    mockPathname = pathname;

    render(<GlobalNav />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

    const drawer = screen.getByRole("dialog");
    for (const item of items) {
      expect(within(drawer).getByText(item)).toBeInTheDocument();
    }
  });

  it.each([
    { pathname: "/admin/tournaments/t1", shown: true },
    { pathname: "/tournaments", shown: false },
  ])("shows the navbar's logout button on $pathname: $shown", ({ pathname, shown }) => {
    mockPathname = pathname;

    render(<GlobalNav />);

    expect(screen.queryByRole("button", { name: "Log out" }) !== null).toBe(shown);
  });

  it("closes the admin drawer once logout succeeds", async () => {
    mockPathname = "/admin/tournaments";

    render(<GlobalNav />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, log out" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes the drawer from its X button", () => {
    render(<GlobalNav />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("exposes the menu button as the drawer's trigger", () => {
    render(<GlobalNav />);

    const menu = screen.getByRole("button", { name: "Open menu" });
    expect(menu).toHaveAttribute("aria-haspopup", "dialog");
    expect(menu).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(menu);

    expect(menu).toHaveAttribute("aria-expanded", "true");
  });
});
