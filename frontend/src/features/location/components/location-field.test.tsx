import { fireEvent, render, screen } from "@testing-library/react";

import { LocationField } from "@/features/location/components/location-field";

const SUGGESTIONS = [
  { value: "42.360100,-71.058900", label: "Boston, MA, United States of America" },
  { value: "42.331300,-71.095200", label: "Roxbury Crossing, Boston, MA 02120" },
];

function renderField(overrides: Partial<React.ComponentProps<typeof LocationField>> = {}) {
  const onPick = jest.fn();
  const onChange = jest.fn();

  render(
    <LocationField
      query=""
      suggestions={null}
      failed={false}
      loading={false}
      selected=""
      onChange={onChange}
      onPick={onPick}
      {...overrides}
    />,
  );

  return { onPick, onChange };
}

describe("LocationField", () => {
  it("is labelled Location by default", () => {
    renderField();

    expect(screen.getByRole("searchbox", { name: "Location" })).toBeInTheDocument();
  });

  it("takes a different label, so a form and a filter can word it differently", () => {
    renderField({ label: "Where is it?" });

    expect(screen.getByRole("searchbox", { name: "Where is it?" })).toBeInTheDocument();
  });

  // The provider's terms require this wherever its results are displayed, disclosed
  // behind the "(i)" toggle rather than shown by default.
  it("credits the provider and OpenStreetMap", () => {
    renderField();

    fireEvent.click(screen.getByRole("button", { name: "Show data providers" }));

    expect(screen.getByRole("link", { name: "Geoapify" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "OpenStreetMap" })).toHaveAttribute(
      "href",
      "https://www.openstreetmap.org/copyright",
    );
  });

  it("shows nothing until there are suggestions", () => {
    renderField();

    expect(screen.queryByRole("button", { name: SUGGESTIONS[0].label })).not.toBeInTheDocument();
    expect(screen.queryByText("No locations match.")).not.toBeInTheDocument();
  });

  it("reports an empty result rather than staying silent", () => {
    renderField({ query: "atlantis", suggestions: [] });

    expect(screen.getByText("No locations match.")).toBeInTheDocument();
  });

  it("explains a failed lookup", () => {
    renderField({ query: "bos", suggestions: null, failed: true });

    expect(screen.getByText("Couldn’t load locations.")).toBeInTheDocument();
  });

  it("hands the picked id back", () => {
    const { onPick } = renderField({ query: "bos", suggestions: SUGGESTIONS });

    fireEvent.click(screen.getByRole("button", { name: SUGGESTIONS[1].label }));

    expect(onPick).toHaveBeenCalledWith(SUGGESTIONS[1].value);
  });

  // Free text has no coordinates, so there is nothing to commit.
  it("does nothing when Enter is pressed", () => {
    const { onPick } = renderField({ query: "somewhere unlisted", suggestions: [] });

    fireEvent.keyDown(screen.getByRole("searchbox", { name: "Location" }), { key: "Enter" });

    expect(onPick).not.toHaveBeenCalled();
  });
});
