import { describe, expect, it } from 'vitest';
import { RateLimitedQueue } from '../src/rateQueue';

describe('rate limited queue', () => {
  it('respects concurrency, priority and rate tokens', async () => {
    let now = 0;
    const queue = new RateLimitedQueue(1, 1, () => now);
    const order: string[] = [];
    const make = (label: string) => async () => {
      order.push(label);
      return label;
    };
    const p1 = queue.enqueue(make('first'), 0);
    const p2 = queue.enqueue(make('low-prio'), 0);
    const p3 = queue.enqueue(make('high-prio'), 10);
    expect(await p1).toBe('first');
    // rate bucket (1/sec) is empty now; advancing time refills it
    now = 1000;
    queue.tick();
    expect(await p3).toBe('high-prio');
    now = 2000;
    queue.tick();
    expect(await p2).toBe('low-prio');
    expect(order).toEqual(['first', 'high-prio', 'low-prio']);
    expect(queue.pending()).toBe(0);
  });

  it('propagates task errors and frees slots', async () => {
    const queue = new RateLimitedQueue(1, 100, () => 0);
    await expect(queue.enqueue(() => { throw new Error('boom'); })).rejects.toThrow('boom');
    expect(queue.runningCount()).toBe(0);
    expect(await queue.enqueue(() => 42)).toBe(42);
  });
});
