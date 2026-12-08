import { fireEvent, render, screen } from "@testing-library/react";

import { RecentDemosList } from "@/features/demo/components/recent-demos-list";

function respondWith(data: unknown[]) {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ data, total: data.length, limit: 5, offset: 0 }),
  });
}

describe("RecentDemosList", () => {
  it("shows each demo's name and code and reports the tapped one", async () => {
    respondWith([
      { tournament_id: "t1", name: "Demo A", code: "AAA111" },
      { tournament_id: "t2", name: "Demo B", code: "BBB222" },
    ]);
    const onPick = jest.fn();
    render(<RecentDemosList open onPick={onPick} />);

    expect(await screen.findByText("Demo A")).toBeInTheDocument();
    expect(screen.getByText("BBB222")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Demo B/ }));

    expect(onPick).toHaveBeenCalledWith("t2");
  });

  it("says so when there are no demos", async () => {
    respondWith([]);
    render(<RecentDemosList open onPick={jest.fn()} />);

    expect(await screen.findByText("No demos yet.")).toBeInTheDocument();
  });

  it("shows a retry when the request fails", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });
    render(<RecentDemosList open onPick={jest.fn()} />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
