import { useEffect, useState } from "react";

import { Viewport } from "../lib/floating-position";

// Null until measured on the client, so the first render matches the server's.
export function useViewport() {
  const [viewport, setViewport] = useState<Viewport | null>(null);

  useEffect(() => {
    function measure() {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return viewport;
}
