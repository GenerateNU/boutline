import { act } from "@testing-library/react";

// Test-only: jsdom has no IntersectionObserver; this one lets a test say a list's
// end came into view.
let fire: () => unknown = () => {};

export function installFakeIntersectionObserver() {
  global.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback) {
      // useInfiniteList's callback is async; returning its promise lets a test await the load.
      fire = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as never) as unknown;
    }
    observe() {}
    disconnect() {
      fire = () => {};
    }
  } as unknown as typeof IntersectionObserver;
}

// Starts the load and returns its promise, for a test that acts before it lands.
export function showListEnd(): unknown {
  return fire();
}

export async function reachListEnd() {
  await act(async () => {
    await fire();
  });
}
