import { Queue, type QueueOptions } from "bullmq";
import IORedis, { type RedisOptions } from "ioredis";

export enum QueueName {
  Transcription = "transcription",
  Interpretation = "interpretation",
  RecordCreation = "record_creation",
  Notification = "notification",
  Export = "export",
}

export function getRedisConnection(options: RedisOptions = {}) {
  const url = process.env.REDIS_URL;

  if (url) {
    return new IORedis(url, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      ...options,
    });
  }

  return new IORedis({
    host: process.env.REDIS_HOST ?? "127.0.0.1",
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    ...options,
  });
}

export function createQueue(name: QueueName, options: Omit<QueueOptions, "connection"> = {}) {
  return new Queue(name, {
    connection: getRedisConnection(),
    ...options,
  });
}
