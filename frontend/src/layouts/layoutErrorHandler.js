export function handleLayoutFetchError(
    err,
    { signal, clearSession, setError, notFoundMessage = 'Không tìm thấy dữ liệu.' }
) {
    if (signal?.aborted || err?.name === 'AbortError') {
        return;
    }

    if (err?.code === 'UNAUTHENTICATED' || err?.status === 401) {
        clearSession?.();
        return;
    }

    if (err?.code === 'FORBIDDEN' || err?.status === 403) {
        setError({ kind: 'forbidden' });
        return;
    }

    if (err?.code === 'NOT_FOUND' || err?.status === 404) {
        setError({
            kind: 'not_found',
            message: err?.message || notFoundMessage,
        });
        return;
    }

    setError({ kind: 'network' });
}