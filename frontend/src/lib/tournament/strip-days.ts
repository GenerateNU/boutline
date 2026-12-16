import { addDays, isSameDay } from "date-fns";

function indexOfDay(days: Date[], day: Date): number {
  return days.findIndex((listed) => isSameDay(listed, day));
}

// The first day of the page of `size` days that shows `day`. A strip limited to
// `days` pages through them from the first, so a short tournament fits on one
// page, and a day that isn't listed lands on the page of the next listed day.
export function pageStart(day: Date, size: number, days?: Date[]): Date | undefined {
  if (!days) {
    return day;
  }
  const next = days.findIndex((listed) => listed >= day);
  const index = next === -1 ? days.length - 1 : next;
  return days[index - (index % size)];
}

// The page start `step` days on, or undefined past either end of `days`.
export function shiftPage(start: Date, step: number, days?: Date[]): Date | undefined {
  return days ? days[indexOfDay(days, start) + step] : addDays(start, step);
}

// One page of `size` days either side of the visible one, revealed while
// dragging. Slots past either end of `days` are undefined.
export function stripDays(start: Date, size: number, days?: Date[]): (Date | undefined)[] {
  const first = days ? indexOfDay(days, start) : 0;
  return Array.from({ length: size * 3 }, (_, i) => {
    const offset = i - size;
    return days ? days[first + offset] : addDays(start, offset);
  });
}

// Whether every one of `days` fits on a single page of `size`, so there is
// nothing to page to.
export function fitsOnePage(days: unknown[] | undefined, size: number | undefined): boolean {
  return days !== undefined && size !== undefined && days.length <= size;
}
