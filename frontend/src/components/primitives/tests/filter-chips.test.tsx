import { fireEvent, render, screen } from "@testing-library/react";

import { FilterChips } from "@/components/primitives/filter-chips";

const FILTERS = [
  { param: "status", name: "Status", value: "Completed" },
  { param: "club", name: "Club", value: "" },
  { param: "pool", name: "Pool", value: "3" },
];

describe("FilterChips", () => {
  it("renders nothing when no filter has a value", () => {
    const { container } = render(<FilterChips filters={[{ param: "club", name: "Club" }]} onRemove={jest.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("shows a pill for each filter with a value", () => {
    render(<FilterChips filters={FILTERS} onRemove={jest.fn()} />);

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Status: Completed", "Pool: 3"]);
  });

  it.each([
    ["Status: Completed", "status"],
    ["Pool: 3", "pool"],
  ])("removes %s by its param", (label, param) => {
    const onRemove = jest.fn();
    render(<FilterChips filters={FILTERS} onRemove={onRemove} />);

    fireEvent.click(screen.getByRole("button", { name: `Remove ${label}` }));

    expect(onRemove).toHaveBeenCalledWith(param);
  });
});
