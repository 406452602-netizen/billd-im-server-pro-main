import { subClient } from '@/config/redis/subscribe';
import { REDIS_KEY } from '@/constant';
import redisController from '@/controller/redis.controller';
import { REDIS_CONFIG } from '@/secret/secret';

export const handleRedisSubscribe = () => {
  // 订阅过期事件
  subClient.subscribe(
    `__keyevent@${REDIS_CONFIG.database}__:expired`,
    async (expiredKey) => {
      function handleKey(key: string) {
        const res = expiredKey.replace(key, '');
        // console.log(
        //   chalkINFO(`redis key过期：${key.replace(REDIS_KEY_PREFIX, '')}`),
        //   res
        // );
        return res;
      }
      try {
        // join过期
        if (expiredKey.indexOf(REDIS_KEY.join) === 0) {
          const lockKey = handleKey(REDIS_KEY.join);
          const lockValue = +new Date();
          const lockRes = await redisController.getLock({
            lockKey,
            lockValue,
            lockExpire: 10,
          });
          if (lockRes) {
            const keyArr = lockKey.split('___');
            const roomId = keyArr[0];
            const uuid = keyArr[1];
            console.log('处理join过期', roomId, uuid);
            await redisController.delHashVal({
              key: `${REDIS_KEY.liveRoomUserList}${roomId}`,
              field: lockKey,
            });
            await redisController.delLock({
              lockKey,
              lockValue,
            });
          }
        }
      } catch (error) {
        console.log(error);
      }
    }
  );
};
