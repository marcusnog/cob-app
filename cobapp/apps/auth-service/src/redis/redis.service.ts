import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis | null = null;

  constructor(private config: ConfigService) {}

  private getClient(): Redis {
    if (!this.client) {
      const url = this.config.get<string>("REDIS_URL") ?? "redis://localhost:6379";
      this.client = new Redis(url, {
        connectTimeout: 5000,
        maxRetriesPerRequest: 3,
        retryStrategy: (times) => (times <= 3 ? Math.min(times * 200, 2000) : null),
      });
    }
    return this.client;
  }

  async get(key: string): Promise<string | null> {
    return this.getClient().get(key);
  }

  async set(key: string, value: string, mode?: string, ttl?: string | number): Promise<void> {
    if (mode && ttl !== undefined) {
      await this.getClient().set(key, value, mode as "EX", ttl as number);
    } else {
      await this.getClient().set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.getClient().del(key);
  }

  async keys(pattern: string): Promise<string[]> {
    return this.getClient().keys(pattern);
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    return this.getClient().sadd(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    return this.getClient().smembers(key);
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    return this.getClient().srem(key, ...members);
  }

  async expire(key: string, seconds: number): Promise<number> {
    return this.getClient().expire(key, seconds);
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }
}
