import { useCallback, useEffect, useState } from "react";
import { dataErrorMessage } from "@/lib/errors";

export function useLoad<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loader());
      setError(null);
    } catch (err) {
      setError(dataErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // The caller passes the values the loader closes over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload().catch(() => undefined);
  }, [reload]);

  return { data, error, loading, reload, setData };
}
