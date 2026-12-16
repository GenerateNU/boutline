import "@testing-library/jest-dom";

// jsdom has no ResizeObserver, and Radix measures with it (e.g. Slider).
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// serverRequest reads the visitor's cookies, which only exist inside a request.
jest.mock("./src/services/visitor-credentials", () => ({ visitorCredentials: jest.fn(async () => ({})) }));
