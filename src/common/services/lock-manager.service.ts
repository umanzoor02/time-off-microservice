import { Injectable } from '@nestjs/common';

@Injectable()
export class LockManagerService {
  private readonly queues = new Map<string, Promise<void>>();

  async runExclusive<T>(key: string, work: () => Promise<T>): Promise<T> {
    const previous = this.queues.get(key) ?? Promise.resolve();

    let releaseCurrent!: () => void;
    const current = new Promise<void>((resolve) => {
      releaseCurrent = resolve;
    });

    const next = previous.catch(() => undefined).then(() => current);
    this.queues.set(key, next);

    await previous.catch(() => undefined);

    try {
      return await work();
    } finally {
      releaseCurrent();

      if (this.queues.get(key) === next) {
        this.queues.delete(key);
      }
    }
  }
}
