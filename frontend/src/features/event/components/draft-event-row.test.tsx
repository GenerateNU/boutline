import { render, screen } from "@testing-library/react";

import { EventRow } from "./draft-event-row";

describe("EventRow", () => {
  it.each([
    { case: "a name-only event lists what is missing", missing: ["Date", "Weapon"], hint: "Missing: Date, Weapon" },
    { case: "a complete event shows no hint", missing: [], hint: null },
  ])("$case", ({ missing, hint }) => {
    render(
      <ul>
        <EventRow title="Y14 Foil" errors={[]} missing={missing} />
      </ul>,
    );

    if (hint) {
      expect(screen.getByText(hint)).toBeInTheDocument();
    } else {
      expect(screen.queryByText(/Missing:/)).not.toBeInTheDocument();
    }
  });
});
