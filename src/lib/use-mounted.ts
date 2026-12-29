import { useEffect, useState } from "react";

/**
 * True only after the first client render. Session-driven UI must wait for it:
 * the server has no browser session, so rendering the signed-in branch during
 * hydration makes React throw away and rebuild the whole tree.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted;
}
