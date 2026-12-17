import { DEMO_COMPETITORS_CSV } from "@/features/demo/lib/demo-competitors-csv";

export const DEMO_TOOLS_ENABLED = true;

export const DEFAULT_REFEREE_EMAIL = "jordan.lee@boutline.dev";

// A data URI rather than a Blob URL, so there is no object URL to create and revoke.
export const CSV_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(DEMO_COMPETITORS_CSV)}`;
