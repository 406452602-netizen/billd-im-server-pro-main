import { redisClient } from '@/config/redis';
import { REDIS_KEY } from '@/constant';

class RedisController {
  /**
   * @description: 从 Redis 2.8 开始，-1代表key 存在，但没有设置剩余生存时间；-2代表key不存在
   * @param {*} param1
   * @return {*}
   */
  getTTL = (data: { prefix: string; key: string }) => {
    return redisClient.ttl(`${data.prefix}${data.key}`);
  };

  del = (data: { prefix: string; key: string }) => {
    return redisClient.del(`${data.prefix}${data.key}`);
  };

  findByPrefix = (data: { prefix: string }) => {
    return redisClient.keys(`${data.prefix}*`);
  };

  delByPrefix = async (data: { prefix: string }) => {
    const res = await redisClient.keys(`${data.prefix}*`);
    const queue: Promise<any>[] = [];
    res.forEach((key) => {
      queue.push(redisClient.del(key));
    });
    await Promise.all(queue);
    return res;
  };

  getVal = (data: { prefix: string; key: string }) => {
    return redisClient.get(`${data.prefix}${data.key}`);
  };

  setVal = (data: { prefix: string; key: string; value: any }) => {
    return redisClient.set(
      `${data.prefix}${data.key}`,
      JSON.stringify({
        value: data.value,
      })
    );
  };

  setExVal = (data: {
    prefix: string;
    key: string;
    value: any;
    /** 有效期，单位：秒 */
    exp: number;
  }) => {
    return redisClient.setEx(
      `${data.prefix}${data.key}`,
      data.exp,
      JSON.stringify({
        value: data.value,
      })
    );
  };

  setHashVal = (data: { key: string; field: string; value: any }) => {
    // 执行HSET命令并指定已存在的字段，那么这个字段的值会被新值覆盖。
    // 你不希望覆盖已存在的字段的值，你可以使用hSetNX命令，这个命令只有在指定的字段不存在时，才会设置值。
    return redisClient.hSet(
      data.key,
      data.field,
      JSON.stringify({
        value: data.value,
      })
    );
  };

  delHashVal = (data: { key: string; field: string }) => {
    return redisClient.hDel(data.key, data.field);
  };

  setExpire = (data: { key: string; seconds: number }) => {
    return redisClient.expire(data.key, data.seconds);
  };

  getHashVal = (data: { key: string; field: string }) => {
    return redisClient.hGet(data.key, data.field);
  };

  getAllHashVal = (key: string) => {
    return redisClient.hVals(key);
  };

  getHashLenVal = (key: string) => {
    return redisClient.hLen(key);
  };

  setSetVal = (data: { key: string; value: any }) => {
    return redisClient.sAdd(
      data.key,
      JSON.stringify({
        value: data.value,
      })
    );
  };

  getSetVal = (key: string) => {
    return redisClient.sMembers(key);
  };

  setListVal = (data: { key: string; value: any }) => {
    return redisClient.lPush(
      data.key,
      JSON.stringify({
        value: data.value,
      })
    );
  };

  getListVal = (key: string) => {
    return redisClient.lRange(key, 0, -1);
  };

  getAllHashField = (key: string) => {
    return redisClient.hGetAll(key);
  };

  getLock = async ({
    lockKey,
    lockValue,
    lockExpire,
  }: {
    lockKey: string;
    lockValue: any;
    lockExpire: number;
  }) => {
    const result = await redisClient.set(
      REDIS_KEY.lock + lockKey,
      JSON.stringify({ value: lockValue }),
      {
        NX: true,
        EX: lockExpire,
      }
    );
    return result === 'OK'; // 如果返回 'OK'，表示成功加锁
  };

  /**
   * 不能单纯删除key，有可能误删别人的锁。
   * 代码逻辑上如果是加锁和释放锁都执行的话，会存在下面的问题：
   * 用户a新建（加锁）了key为aaa的锁，过期时间为3秒，然后执行操作，然后操作执行完了，删除（释放）锁。
   * 如果用户a执行操作的时间超过了3秒，还没执行完，此时锁是不会等它执行完再删的，到了3秒就过期自动删了，
   * 如果此时用户b又新建（加锁）了key为aaa的锁，然后用户b也在用它做逻辑，
   * 恰好过了一会用户a的操作执行完了，删除（释放）aaa锁。此时删的其实是用户b的新建（加锁）的锁，
   * 因此需要确保自己加的锁和删除的锁是同一把锁，就需要加一个锁的值。
   */
  delLock = async ({
    lockKey,
    lockValue,
  }: {
    lockKey: string;
    lockValue: any;
  }) => {
    const currentValue = await redisClient.get(REDIS_KEY.lock + lockKey);
    if (currentValue === lockValue) {
      await redisClient.del(lockKey);
    }
  };
}

export default new RedisController();
