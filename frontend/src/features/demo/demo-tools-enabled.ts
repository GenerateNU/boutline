// Off unless the build sets it, so production never shows demo tools by accident.
export const DEMO_TOOLS_ENABLED = process.env.NEXT_PUBLIC_DEMO_TOOLS_ENABLED === "true";
