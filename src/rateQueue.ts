export interface QueuedTask<T> {
  fn: () => Promise<T> | T;
  priority: number;
  seq: number;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
}

export class RateLimitedQueue {
  private queue: Array<QueuedTask<unknown>> = [];
  private running = 0;
  private tokens: number;
  private lastRefill: number;
  private seq = 0;

  constructor(
    private maxConcurrent = 2,
    private ratePerSecond = 10,
    private nowFn: () => number = () => Date.now(),
  ) {
    this.tokens = ratePerSecond;
    this.lastRefill = nowFn();
  }

  enqueue<T>(fn: () => Promise<T> | T, priority = 0): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.seq += 1;
      this.queue.push({
        fn: fn as () => Promise<unknown> | unknown,
        priority, seq: this.seq, resolve: resolve as (v: unknown) => void, reject,
      });
      this.queue.sort((a, b) => b.priority - a.priority || a.seq - b.seq);
      this.pump();
    });
  }

  private refill(): void {
    const now = this.nowFn();
    const elapsed = Math.max(0, now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.ratePerSecond, this.tokens + elapsed * this.ratePerSecond);
    this.lastRefill = now;
  }

  pump(): void {
    this.refill();
    while (this.queue.length && this.running < this.maxConcurrent && this.tokens >= 1) {
      const task = this.queue.shift()!;
      this.tokens -= 1;
      this.running += 1;
      Promise.resolve()
        .then(() => task.fn())
        .then(
          (value) => { this.running -= 1; task.resolve(value); this.pump(); },
          (error) => { this.running -= 1; task.reject(error); this.pump(); },
        );
    }
  }

  tick(): void {
    this.pump();
  }

  pending(): number {
    return this.queue.length;
  }

  runningCount(): number {
    return this.running;
  }

  availableTokens(): number {
    this.refill();
    return Math.floor(this.tokens);
  }
}
