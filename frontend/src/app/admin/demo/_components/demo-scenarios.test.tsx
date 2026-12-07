import { fireEvent, render, screen } from "@testing-library/react";

import { DemoScenarios } from "./demo-scenarios";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));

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

describe("DemoScenarios", () => {
  it("sends one request when Create is double clicked and shows Creating…", async () => {
    let release = () => {};
    const fetchMock = mockFetch(
      { status: 201, body: RESULT },
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    render(<DemoScenarios />);

    const create = screen.getByRole("button", { name: "Create Last pool bout" });
    fireEvent.click(create);
    fireEvent.click(create);

    expect(await screen.findByRole("button", { name: "Creating… Last pool bout" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Create Not started" })).toBeDisabled();
    release();
    await screen.findByText(RESULT.name);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      scenario: "pools_one_left",
      referee_email: "jordan.lee@boutline.dev",
    });
  });

  it("shows the join code, links and referee account of a created scenario", async () => {
    mockFetch({ status: 201, body: RESULT });
    render(<DemoScenarios />);

    fireEvent.click(screen.getByRole("button", { name: "Create Last pool bout" }));

    expect(await screen.findByLabelText("Join code")).toHaveTextContent("K7M2QX");
    const hrefOf = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
    expect(hrefOf("Tournament dashboard")).toBe("/admin/tournaments/t1");
    expect(hrefOf("Event dashboard")).toBe("/admin/tournaments/t1/events/e1");
    expect(hrefOf("Pool to referee")).toBe("/admin/tournaments/t1/events/e1/pools/p1");
    expect(hrefOf("Bout referee screen")).toBe("/tournaments/t1/events/e1/bout/b1/referee");
    expect(screen.getByText("On the referee phone, sign in as jordan.lee@boutline.dev")).toBeInTheDocument();
  });

  it("shows the server's message when the referee email is unknown", async () => {
    mockFetch({ status: 400, body: { detail: "no account uses nobody@example.com" } });
    render(<DemoScenarios />);

    fireEvent.click(screen.getByRole("button", { name: "Create Tableau drawn" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("no account uses nobody@example.com");
    expect(screen.getByRole("button", { name: "Create Tableau drawn" })).toBeEnabled();
  });
});
