import { fireEvent, render, screen } from "@testing-library/react";

import { NewDemoPanel } from "./new-demo-panel";

const RESULT = {
  tournament_id: "t1",
  event_id: "e1",
  code: "K7M2QX",
  name: "Demo · Last pool bout · K7M2QX",
  referee_email: "jordan.lee@boutline.dev",
  focus: { pool_id: "p1", bout_id: "b1" },
};

function mockFetch(response: { status: number; body: unknown }, gate?: Promise<void>) {
  const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>(async () => {
    await gate;
    return {
      ok: response.status < 400,
      status: response.status,
      json: async () => response.body,
    } as unknown as Response;
  });
  global.fetch = fetchMock as typeof fetch;
  return fetchMock;
}

describe("NewDemoPanel", () => {
  it.each(["Not started", "Pools underway", "Last pool bout", "Tableau drawn", "Final to fence"])(
    "renders the %s scenario",
    (title) => {
      render(<NewDemoPanel onNavigate={jest.fn()} />);

      expect(screen.getByRole("button", { name: `Create ${title}` })).toBeEnabled();
    },
  );

  it("sends one request when Create is double clicked, shows Creating… and navigates to the pool", async () => {
    let release = () => {};
    const fetchMock = mockFetch(
      { status: 201, body: RESULT },
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    const onNavigate = jest.fn();
    render(<NewDemoPanel onNavigate={onNavigate} />);

    const create = screen.getByRole("button", { name: "Create Last pool bout" });
    fireEvent.click(create);
    fireEvent.click(create);

    expect(await screen.findByRole("button", { name: "Creating… Last pool bout" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Create Not started" })).toBeDisabled();
    release();
    await screen.findByRole("button", { name: "Create Last pool bout" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      scenario: "pools_one_left",
      referee_email: "jordan.lee@boutline.dev",
    });
    expect(onNavigate).toHaveBeenCalledWith("/admin/tournaments/t1/events/e1/pools/p1");
  });

  it("shows the server's message when the referee email is unknown", async () => {
    mockFetch({ status: 400, body: { detail: "no account uses nobody@example.com" } });
    const onNavigate = jest.fn();
    render(<NewDemoPanel onNavigate={onNavigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Create Tableau drawn" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("no account uses nobody@example.com");
    expect(screen.getByRole("button", { name: "Create Tableau drawn" })).toBeEnabled();
    expect(onNavigate).not.toHaveBeenCalled();
  });
});
