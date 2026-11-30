import { render, screen } from "@testing-library/react";

import { IconSwap } from "@/components/primitives/icon-swap";

describe("IconSwap", () => {
  const cases = [
    { name: "inactive", active: false, shown: "Search", hidden: "Clear search" },
    { name: "active", active: true, shown: "Clear search", hidden: "Search" },
  ];

  it.each(cases)("exposes only the $name side", ({ active, shown, hidden }) => {
    render(
      <IconSwap
        active={active}
        icon={<button type="button">Search</button>}
        activeIcon={<button type="button">Clear search</button>}
      />,
    );

    expect(screen.getByRole("button", { name: shown })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: hidden })).not.toBeInTheDocument();
    expect(screen.getByText(hidden).closest("[inert]")).not.toBeNull();
  });
});
