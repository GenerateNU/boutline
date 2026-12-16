import { demoRegistrationMessage } from "./demo-registration-message";

describe("demoRegistrationMessage", () => {
  it.each([
    {
      result: { registered: 48, failed: 0, checkedIn: 40, checkInFailed: false },
      message: "Added 48 demo fencers, 40 checked in.",
    },
    {
      result: { registered: 46, failed: 2, checkedIn: 39, checkInFailed: false },
      message: "Added 46 demo fencers, 39 checked in; 2 couldn't be added, so import the demo CSV in Add Fencers.",
    },
    {
      result: { registered: 48, failed: 0, checkedIn: 0, checkInFailed: true },
      message: "Added 48 demo fencers. Check-in failed, so check them in from the dashboard.",
    },
  ])("describes $result", ({ result, message }) => {
    expect(demoRegistrationMessage(result)).toBe(message);
  });
});
