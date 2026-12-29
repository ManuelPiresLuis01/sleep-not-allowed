export async function request(
  url: string,
  timeout: number,
  signal?: AbortSignal
): Promise<void> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort(new Error(`Health check timed out after ${timeout}ms`));
  }, timeout);
  const abortFromSignal = () => controller.abort(signal?.reason);

  if (signal?.aborted) {
    abortFromSignal();
  } else {
    signal?.addEventListener("abort", abortFromSignal, { once: true });
  }

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Health check failed with status ${response.status}`);
    }
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abortFromSignal);
  }
}
