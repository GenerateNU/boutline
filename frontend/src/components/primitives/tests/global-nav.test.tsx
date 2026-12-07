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
    { signedIn: false, pathname: "/", href: "/tournaments" },
    { signedIn: false, pathname: "/tournaments/t1/events", href: "/tournaments" },
    { signedIn: true, pathname: "/tournaments", href: "/admin/tournaments" },
    { signedIn: true, pathname: "/admin/tournaments/t1", href: "/admin/tournaments" },
  ])("links the wordmark to $href when signedIn is $signedIn on $pathname", ({ signedIn, pathname, href }) => {
    mockPathname = pathname;

    render(<GlobalNav signedIn={signedIn} />);

    expect(screen.getByRole("link", { name: "BOUTLINE" })).toHaveAttribute("href", href);
  });

  it.each([
    {
      signedIn: false,
      pathname: "/tournaments",
      items: ["Admin Login", "Search Tournaments", "Find Private Tournament", "Settings"],
    },
    {
      signedIn: true,
      pathname: "/admin/tournaments",
      items: ["Create Tournament", "Manage Tournaments", "View Tournaments", "Admin Settings", "Logout"],
    },
    {
      signedIn: true,
      pathname: "/tournaments",
      items: ["Create Tournament", "Manage Tournaments", "View Tournaments", "Admin Settings", "Logout"],
    },
  ])("lists the sidebar items when signedIn is $signedIn on $pathname", ({ signedIn, pathname, items }) => {
    mockPathname = pathname;

    render(<GlobalNav signedIn={signedIn} />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

    const drawer = screen.getByRole("dialog");
    for (const item of items) {
      expect(within(drawer).getByText(item)).toBeInTheDocument();
    }
    if (signedIn) {
      expect(within(drawer).queryByText("Find Private Tournament")).not.toBeInTheDocument();
      expect(within(drawer).queryByText("Admin Login")).not.toBeInTheDocument();
    }
  });

  it("marks View Tournaments as the current page on /tournaments while signed in", () => {
    render(<GlobalNav signedIn />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));

    const drawer = screen.getByRole("dialog");
    expect(within(drawer).getByRole("link", { name: "View Tournaments" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it.each([
    { signedIn: true, pathname: "/tournaments" },
    { signedIn: true, pathname: "/admin/tournaments/t1" },
    { signedIn: false, pathname: "/tournaments" },
    { signedIn: false, pathname: "/admin/tournaments/t1" },
  ])("shows the navbar's logout button only when signedIn ($signedIn) on $pathname", ({ signedIn, pathname }) => {
    mockPathname = pathname;

    render(<GlobalNav signedIn={signedIn} />);

    expect(screen.queryByRole("button", { name: "Log out" }) !== null).toBe(signedIn);
  });

  it("closes the admin drawer once logout succeeds", async () => {
    mockPathname = "/admin/tournaments";

    render(<GlobalNav signedIn />);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, log out" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes the drawer from its X button", () => {
    render(<GlobalNav signedIn={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("exposes the menu button as the drawer's trigger", () => {
    render(<GlobalNav signedIn={false} />);

    const menu = screen.getByRole("button", { name: "Open menu" });
    expect(menu).toHaveAttribute("aria-haspopup", "dialog");
    expect(menu).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(menu);

    expect(menu).toHaveAttribute("aria-expanded", "true");
  });
});
