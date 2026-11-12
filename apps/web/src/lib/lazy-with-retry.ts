export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    error.name === "ChunkLoadError" ||
    message.includes("loading chunk") ||
    message.includes("failed to fetch dynamically imported module")
  );
}

/** Retry dynamic imports after dev-server restarts or flaky LAN chunk loads. */
export function dynamicImportWithRetry<T>(
  factory: () => Promise<T>,
  options?: { retries?: number; delayMs?: number },
): Promise<T> {
  const retries = options?.retries ?? 2;
  const delayMs = options?.delayMs ?? 800;

  async function attempt(remaining: number): Promise<T> {
    try {
      return await factory();
    } catch (error) {
      if (remaining > 0 && isChunkLoadError(error)) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return attempt(remaining - 1);
      }
      throw error;
    }
  }

  return attempt(retries);
}
