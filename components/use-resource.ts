"use client";

import { useCallback, useEffect, useState } from "react";

interface Resource<T> {
  data: T | null;
  error: string | null;
  reload: () => Promise<void>;
}

/**
 * Fetch-on-mount into local state, with the aborting and error handling that
 * every caller would otherwise repeat.
 *
 * `react-hooks/set-state-in-effect` cannot tell this apart from a cascading
 * render bug: it flags any effect that reaches a setState, including one behind
 * an await. Loading when the component mounts is the intended behaviour, so the
 * exception is taken once here rather than at each call site. A larger app would
 * use a data library or load in a Server Component; that is not available here
 * because the mocked current user lives in the browser, so the server cannot
 * know who is asking until the request arrives.
 *
 * `fetcher` must be stable — wrap it in `useCallback`.
 */
export function useResource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  fallbackMessage: string
): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (signal: AbortSignal) => {
      try {
        const next = await fetcher(signal);
        if (signal.aborted) return;
        setData(next);
        setError(null);
      } catch (cause) {
        if (signal.aborted) return;
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : fallbackMessage);
      }
    },
    [fetcher, fallbackMessage]
  );

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see note above
    run(controller.signal);
    return () => controller.abort();
  }, [run]);

  const reload = useCallback(() => run(new AbortController().signal), [run]);

  return { data, error, reload };
}
