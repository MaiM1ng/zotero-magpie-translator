export const jobs = new Set<ReturnType<typeof job>>();
export function job(ms: number): { signal: AbortSignal; close: () => void } {
  const win = Zotero.getMainWindow();
  const controller = new win.AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  const current = {
    signal: controller.signal,
    close() {
      clearTimeout(timer);
      jobs.delete(current);
      controller.abort();
    },
  };
  jobs.add(current);
  return current;
}
