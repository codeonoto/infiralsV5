export const TEDDY_LAST_FRAME = 96;
const CACHE_LIMIT = 20;

/** Prefetch compressed files; keep decoded image memory bounded. */
export class TeddyFrames {
  private abort = new AbortController();
  private blobs = new Map<number, Promise<Blob>>();
  private images = new Map<number, ImageBitmap>();
  private pending = new Map<number, Promise<void>>();
  private disposed = false;
  private next = 0;
  private small: boolean;
  private theme: "light" | "dark";
  constructor(small: boolean, theme: "light" | "dark") {
    this.small = small;
    this.theme = theme;
  }

  private blob(index: number) {
    let request = this.blobs.get(index);
    if (!request) {
      const name = String(index).padStart(3, "0");
      const directory = this.theme === "dark" ? "dark-flow" : "light";
      request = fetch(`/assets/landing/teddy-sequence/${directory}/${name}${this.small ? "-small" : ""}.webp`, { signal: this.abort.signal })
        .then(response => { if (!response.ok) throw Error("Frame unavailable"); return response.blob(); });
      this.blobs.set(index, request);
      void request.catch(() => this.blobs.delete(index));
    }
    return request;
  }

  preload() {
    const worker = async () => {
      while (!this.disposed && this.next <= TEDDY_LAST_FRAME) {
        try { await this.blob(this.next++); } catch { return; }
      }
    };
    for (let i = 0; i < 3; i++) void worker();
  }

  load(index: number): Promise<void> {
    if (this.disposed || this.images.has(index)) return Promise.resolve();
    const existing = this.pending.get(index);
    if (existing) return existing;
    if (this.pending.size >= 4) return Promise.race(this.pending.values()).then(() => this.load(index));
    const request = this.blob(index).then(blob => createImageBitmap(blob)).then(image => {
      if (this.disposed) { image.close(); return; }
      this.images.set(index, image);
      while (this.images.size > CACHE_LIMIT) {
        const oldest = this.images.keys().next().value!;
        this.images.get(oldest)?.close();
        this.images.delete(oldest);
      }
    }).finally(() => this.pending.delete(index));
    this.pending.set(index, request);
    return request;
  }

  nearest(index: number) {
    let best: number | undefined;
    for (const key of this.images.keys()) if (best === undefined || Math.abs(key - index) < Math.abs(best - index)) best = key;
    if (best === undefined) return null;
    const image = this.images.get(best)!;
    this.images.delete(best);
    this.images.set(best, image);
    return { index: best, image };
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
    this.images.forEach(image => image.close());
    this.images.clear();
    this.blobs.clear();
  }
}
