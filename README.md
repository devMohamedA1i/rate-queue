# rt-rate-queue

Client-side concurrency and requests-per-second queue with priority lanes and promise-based cancellation via rejection propagation. Built with TypeScript for realtime sync, state machines, and presence, it runs locally in the browser and its test suite is fully testable offline.

## Problem

Browsers and APIs both need client-side pacing. This queue caps concurrent work and refills a token bucket over time, serving higher-priority tasks first.

## Quickstart

1. Install:

```bash
npm install
```

2. Use it:

```ts
import { RateLimitedQueue } from 'rt-rate-queue';

const queue = new RateLimitedQueue(2, 10);
const result = await queue.enqueue(fetchData, 5);
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Enqueue sorts by descending priority then FIFO. `pump()` starts tasks while slots and tokens allow; tokens refill continuously from the injected clock, so `tick()` after time advances releases queued work deterministically in tests.

## Usage

```ts
import { RateLimitedQueue } from 'rt-rate-queue';

const queue = new RateLimitedQueue(1, 5);
queue.enqueue(work, 10);
```

## License

Apache-2.0. See [LICENSE](LICENSE).
