export async function fetchWithRetry<T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const status =
      error?.status || error?.code || error?.response?.status || (typeof error?.message === 'string' && error.message.includes('503') ? 503 : null);

    const isFetchFailed = typeof error?.message === 'string' && error.message.includes('fetch failed');
    const isRetryable = [429, 500, 502, 503, 504].includes(Number(status)) || isFetchFailed;

    if (retries > 0 && isRetryable) {
      // eslint-disable-next-line no-console
      console.warn(`[fetchWithRetry ${status || (isFetchFailed ? 'NETWORK_RETRY' : 'RETRY')}] retrying in ${delay}ms... (${retries} left)`);
      await new Promise((res) => setTimeout(res, delay));
      return fetchWithRetry(fn, retries - 1, delay * 2);
    }

    throw error;
  }
}

export async function fetchTextWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 60000): Promise<string> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    if (!res.ok) throw Object.assign(new Error('Fetch error'), { status: res.status });
    return await res.text();
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}
