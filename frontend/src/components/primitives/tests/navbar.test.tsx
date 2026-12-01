import { fireEvent, render, screen } from "@testing-library/react";

import { Navbar } from "@/components/primitives/navigation/navbar";

describe("Navbar", () => {
  it("links the wordmark to homeHref", () => {
    render(<Navbar homeHref="/tournaments" />);

    expect(screen.getByRole("link", { name: "BOUTLINE" })).toHaveAttribute("href", "/tournaments");
  });

  it("calls onMenuClick from the menu button", () => {
    const onMenuClick = jest.fn();
    render(<Navbar homeHref="/tournaments" onMenuClick={onMenuClick} />);

    const menu = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(menu);

    expect(menu).toHaveAttribute("type", "button");
    expect(onMenuClick).toHaveBeenCalledTimes(1);
  });
});
