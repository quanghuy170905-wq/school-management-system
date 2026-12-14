import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../app/AuthContext";

// Hủy request cũ, bỏ response trễ và xóa phiên khi API học tập trả 401.
export function useAcademicQuery(load, args = {}) {
  const { clearSession } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const hasLoadedOnceRef = useRef(false);
  const [result, setResult] = useState({
    loading: true,
    data: null,
    error: null,
  });
  const serialized = JSON.stringify(args);
  const key = `${serialized}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    async function fetchData() {
      try {
        const data = await load(JSON.parse(serialized), {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          hasLoadedOnceRef.current = true;
          setResult({ key, loading: false, data, error: null, hasLoadedOnce: true });
        }
      } catch (error) {
        if (controller.signal.aborted || error.name === "AbortError") return;
        if (error.code === "UNAUTHENTICATED" || error.status === 401) {
          clearSession();
          return;
        }
        setResult({ key, loading: false, data: null, error,
          hasLoadedOnce: hasLoadedOnceRef.current });
      }
    }
    fetchData();
    return () => controller.abort();
  }, [load, serialized, key, clearSession]);

  const isPending = result.key !== key;
  const isInitialLoading = isPending && !result.hasLoadedOnce;
  const isRefetching = isPending && Boolean(result.hasLoadedOnce);
  return {
    ...(result.key === key
      ? result
      : { key: result.key, loading: isInitialLoading, data: result.data, error: null }),
    isInitialLoading,
    isRefetching,
    retry: () => setAttempt((value) => value + 1),
  };
}
