import { render, screen } from "@testing-library/react";

import { EventTabNav } from "./event-tab-nav";

jest.mock("next/navigation", () => ({
  useParams: () => ({ tournamentId: "t1", eventId: "e1" }),
  usePathname: () => "/tournaments/t1/events/e1/pooling",
}));

describe("EventTabNav", () => {
  it.each([
    { name: "hides", props: {}, shown: false },
    { name: "hides", props: { showResults: false }, shown: false },
    { name: "shows", props: { showResults: true }, shown: true },
  ])("$name Results when showResults is $props.showResults", ({ props, shown }) => {
    render(<EventTabNav {...props} />);

    expect(screen.queryByRole("link", { name: "Results" }) !== null).toBe(shown);
    expect(screen.getByRole("link", { name: "Pools" })).toBeTruthy();
  });
});
