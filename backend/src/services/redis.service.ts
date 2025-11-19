import Redis from 'ioredis';
import { logger } from '../utils/logger';

let redisClient: Redis | null = null;

export const initializeRedis = async (): Promise<Redis> => {
  try {
    redisClient = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      }
    });

    redisClient.on('connect', () => {
      logger.info('Redis connected successfully');
    });

    redisClient.on('error', (error) => {
      logger.error('Redis connection error:', error);
    });

    return redisClient;
  } catch (error) {
    logger.error('Failed to initialize Redis:', error);
    throw error;
  }
};

export const getRedisClient = (): Redis => {
  if (!redisClient) {
    throw new Error('Redis client not initialized');
  }
  return redisClient;
};

export const setCache = async (
  key: string,
  value: any,
  expiresIn?: number
): Promise<void> => {
  try {
    const client = getRedisClient();
    const serialized = JSON.stringify(value);

    if (expiresIn) {
      await client.setex(key, expiresIn, serialized);
    } else {
      await client.set(key, serialized);
    }
  } catch (error) {
    logger.error(`Failed to set cache for key ${key}:`, error);
    throw error;
  }
};

export const getCache = async <T>(key: string): Promise<T | null> => {
  try {
    const client = getRedisClient();
    const value = await client.get(key);

    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  } catch (error) {
    logger.error(`Failed to get cache for key ${key}:`, error);
    return null;
  }
};

export const deleteCache = async (key: string): Promise<void> => {
  try {
    const client = getRedisClient();
    await client.del(key);
  } catch (error) {
    logger.error(`Failed to delete cache for key ${key}:`, error);
    throw error;
  }
};

export const deleteCachePattern = async (pattern: string): Promise<void> => {
  try {
    const client = getRedisClient();
    const keys = await client.keys(pattern);

    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch (error) {
    logger.error(`Failed to delete cache pattern ${pattern}:`, error);
    throw error;
  }
};

export const cacheDecorator = (
  keyPrefix: string,
  expiresIn: number = 3600
) => {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const cacheKey = `${keyPrefix}:${JSON.stringify(args)}`;

      try {
        const cached = await getCache(cacheKey);
        if (cached) {
          logger.info(`Cache hit for ${cacheKey}`);
          return cached;
        }
      } catch (error) {
        logger.warn(`Cache get error for ${cacheKey}:`, error);
      }

      const result = await originalMethod.apply(this, args);

      try {
        await setCache(cacheKey, result, expiresIn);
      } catch (error) {
        logger.warn(`Cache set error for ${cacheKey}:`, error);
      }

      return result;
    };

    return descriptor;
  };
};
