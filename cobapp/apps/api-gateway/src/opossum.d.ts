declare module "opossum" {
  import type { Request, Response } from "express";

  interface Stats {
    failures: number;
    successes: number;
    rejects: number;
    fires: number;
    timeouts: number;
  }

  export default class CircuitBreaker<T extends unknown[], R> {
    constructor(action: (...args: T) => Promise<R>, options?: Record<string, unknown>);
    fire(...args: T): Promise<R>;
    fallback(fn: (...args: T) => void): void;
    on(event: string, listener: (...args: unknown[]) => void): void;
    close(): void;
    get opened(): boolean;
    get halfOpen(): boolean;
    get stats(): Stats;
  }
}
