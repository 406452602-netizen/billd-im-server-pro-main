import { getArrayDifference } from 'billd-utils';
import nodeSchedule from 'node-schedule';

import { REDIS_KEY, SCHEDULE_TYPE } from '@/constant';
import redisController from '@/controller/redis.controller';
import { chalkINFO } from '@/utils/chalkTip';

export const handleJudgeLiveRoomClusterSchedule = async () => {
  const handleClusterInfo = async (data: {
    live_room_id: string;
    new_arr: string[];
  }) => {
    const cluster_id_arr = await redisController.getAllHashField(
      REDIS_KEY.liveRoomClusterInfo + data.live_room_id
    );
    const oldArr = Object.keys(cluster_id_arr);
    // 旧的有a集群，新的没有a集群，就删除a集群
    const delArr = getArrayDifference(oldArr, data.new_arr);
    // 新的有a集群，旧的没有a集群，就增加a集群
    const addArr = getArrayDifference(data.new_arr, oldArr);
    delArr.forEach((field) => {
      redisController.delHashVal({
        key: REDIS_KEY.liveRoomClusterInfo + data.live_room_id,
        field,
      });
    });
    addArr.forEach((field) => {
      redisController.setHashVal({
        key: REDIS_KEY.liveRoomClusterInfo + data.live_room_id,
        field,
        value: {},
      });
    });
  };
  const allLiveRoomClusterInfo = await redisController.findByPrefix({
    prefix: REDIS_KEY.liveRoomClusterInfo,
  });
  allLiveRoomClusterInfo.forEach((key) => {
    const live_room_id = key.replace(REDIS_KEY.liveRoomClusterInfo, '');
    redisController
      .getAllHashVal(REDIS_KEY.liveRoomUserList + live_room_id)
      .then((res) => {
        const arr = new Set<string>();
        res.forEach((v) => {
          let cluster_id;
          try {
            const item = JSON.parse(v).value;
            cluster_id = item.cluster_id;
          } catch (error) {
            console.error(error);
          }
          if (cluster_id) {
            arr.add(cluster_id);
          }
        });
        handleClusterInfo({ live_room_id, new_arr: Array.from(arr) });
      });
  });
};

const rule = new nodeSchedule.RecurrenceRule();

const allHour = 24;
const allMinute = 60;
const allSecond = 60;
const allHourArr: number[] = [];
const allMinuteArr: number[] = [];
const allSecondArr: number[] = [];

for (let i = 0; i < allHour; i += 1) {
  allHourArr.push(i);
}
for (let i = 0; i < allMinute; i += 1) {
  allMinuteArr.push(i);
}
for (let i = 0; i < allSecond; i += 1) {
  allSecondArr.push(i);
}

// 每2分钟执行
rule.minute = allMinuteArr.filter((v) => v % 2 === 0);
rule.second = 0;

// 每5秒执行
// rule.minute = allMinuteArr.filter((v) => v % 1 === 0);
// rule.second = allSecondArr.filter((v) => v % 5 === 0);

export const startJudgeLiveRoomClusterSchedule = () => {
  nodeSchedule.scheduleJob(SCHEDULE_TYPE.judgeLiveRoomCluster, rule, () => {
    console.log(chalkINFO(`执行${SCHEDULE_TYPE.judgeLiveRoomCluster}定时任务`));
    handleJudgeLiveRoomClusterSchedule();
  });
};
