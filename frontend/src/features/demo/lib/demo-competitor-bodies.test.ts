import { demoCompetitorBodies } from "@/features/demo/lib/demo-competitor-bodies";

describe("demoCompetitorBodies", () => {
  it("builds 24 import-shaped bodies with unique member numbers", () => {
    const bodies = demoCompetitorBodies("e1");

    expect(bodies).toHaveLength(24);
    expect(new Set(bodies.map((body) => body.memberNumber)).size).toBe(24);
    expect(bodies.every((body) => body.eventId === "e1")).toBe(true);
    expect(bodies[0]).toEqual({
      eventId: "e1",
      firstName: "Jordan",
      lastName: "Lee",
      team: "Boston Fencing Club",
      primaryClub: "Boston Fencing Club",
      gender: "M",
      birthdate: "1988-05-01",
      division: "New England",
      rating: "A",
      ratingYear: 25,
      memberNumber: "100300001",
    });
  });
});
