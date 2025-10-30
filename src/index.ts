// 一定要将import './init';放到最开头,因为它里面初始化了路径别名
import './init/alias';
import './init/initFile';

import { performance } from 'perf_hooks';

import { connectMysql } from '@/config/mysql';
import { connectRabbitMQ, createRabbitMQChannel } from '@/config/rabbitmq';
import { handleRabbitMQConsumer } from '@/config/rabbitmq/consumer';
import { connectRedis } from '@/config/redis';
import { connectRedisPub } from '@/config/redis/publish';
import { connectRedisSub } from '@/config/redis/subscribe';
import {
  PROJECT_CLUSTER_ID,
  PROJECT_ENV,
  PROJECT_NAME,
  PROJECT_PORT,
} from '@/constant';
import { startJudgeLiveRoomClusterSchedule } from '@/schedule/judgeLiveRoomCluster';
import { MYSQL_CONFIG } from '@/secret/secret';
import { getIpAddress } from '@/utils';
import {
  chalkERROR,
  chalkINFO,
  chalkSUCCESS,
  chalkWARN,
} from '@/utils/chalkTip';

const start = performance.now();

async function main() {
  // for find address mode
  function adLog() {
    console.log();
    console.log(chalkINFO(`作者微信:    shuisheng9905`));
    console.log(chalkINFO(`欢迎PR~`));
    console.log();
  }
  try {
    await Promise.all([
      connectMysql(), // 连接mysql
      connectRedis(), // 连接redis
      connectRedisPub(), // 连接redis的发布
      connectRedisSub(), // 连接redis的订阅
      connectRabbitMQ(), // 连接rabbitmq
    ]);
    await createRabbitMQChannel(); // 创建rabbitmq通道
    await Promise.all([
      handleRabbitMQConsumer(), // rabbitmq的消费者
    ]);
    startJudgeLiveRoomClusterSchedule();
  } catch (error) {
    console.error(chalkERROR('rabbitmq、mysql、redis初始化失败！'));
    console.error(error);
    // 触发pm2的重启进程
    process.exit(1);
  }
  try {
    const port = +PROJECT_PORT;
    await (await import('./setup')).setupKoa({ port });
    console.log();
    console.log(chalkWARN(`监听端口: ${port}`));
    console.log(chalkWARN(`项目名称: ${PROJECT_NAME}`));
    console.log(chalkWARN(`项目环境: ${PROJECT_ENV}`));
    console.log(chalkWARN(`mysql host: ${MYSQL_CONFIG.host}`));
    console.log(chalkWARN(`mysql 数据库: ${MYSQL_CONFIG.database}`));
    console.log(chalkWARN(`当前集群ID: ${PROJECT_CLUSTER_ID}`));
    getIpAddress().forEach((ip) => {
      console.log(chalkSUCCESS(`http://${ip}:${port}/`));
    });
    console.log(
      chalkSUCCESS(
        `项目启动成功！耗时：${Math.floor(performance.now() - start)}ms`
      )
    );
    adLog();
  } catch (error) {
    console.error(error);
    console.error(chalkERROR('项目启动失败！'));
    adLog();
  }
}

main();
