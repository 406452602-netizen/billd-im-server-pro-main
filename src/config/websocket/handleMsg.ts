import { Server, Socket } from 'socket.io';

import { jwtVerify } from '@/app/auth/authJwt';
import { mq } from '@/config/rabbitmq';
import { socketSendSelf } from '@/config/websocket';
import { IM_RABBITMQ_EXCHANGE, PROJECT_ENV, REDIS_KEY } from '@/constant';
import redisController from '@/controller/redis.controller';
import { WsJoinedType, WsJoinType, WsMsgTypeEnum } from '@/types/websocket';
import { chalkERROR, chalkWARN } from '@/utils/chalkTip';

async function getLiveRoomClusterInfo(roomId: string) {
  const res = await redisController.getAllHashField(
    REDIS_KEY.liveRoomClusterInfo + roomId
  );
  return Object.keys(res);
}

async function getChatRoomClusterInfo(roomId: string) {
  const res = await redisController.getAllHashField(
    REDIS_KEY.chatRoomClusterInfo + roomId
  );
  return Object.keys(res);
}

export async function handleWsJoin(args: {
  io: Server;
  socket: Socket;
  roomId: number;
  data: WsJoinType;
}) {
  const { socket, data } = args;
  const { roomId } = args;
  if (!roomId) {
    console.error(chalkERROR('roomId为空'));
    return;
  }
  socket.join(`${roomId}`);
  console.log(chalkWARN(`${socket.id} 进入房间号:${roomId}`));
  await redisController.setExVal({
    prefix: REDIS_KEY.join,
    key: data.data.uuid,
    value: {},
    exp: 30,
  });
  await redisController.setHashVal({
    key: `${REDIS_KEY.liveRoomClusterInfo}${roomId}`,
    value: {},
    field: data.data.cluster_id,
  });
  let userInfo;
  const jwtVerifyRes = await jwtVerify(data.user_token || '');
  if (jwtVerifyRes.code === 200) {
    userInfo = jwtVerifyRes.data;
  }
  await redisController.setHashVal({
    key: `${REDIS_KEY.liveRoomUserList}${roomId}`,
    value: {
      userInfo: {
        username: userInfo?.username || data.data.uuid,
        avatar: userInfo?.avatar || '',
      },
      cluster_id: data.data.cluster_id,
    },
    field: data.data.uuid,
  });
  socketSendSelf<WsJoinedType['data']>({
    socket,
    msgType: WsMsgTypeEnum.joined,
    data: {},
  });
  if (!userInfo?.id) {
    console.error(chalkERROR('userInfo为空'));
  }
  // 1.先查找该房间在哪些集群
  // 2.往这些集群广播消息
  const liveRoomClusterInfo = await getLiveRoomClusterInfo(`${roomId}`);
  liveRoomClusterInfo.forEach((cluster: string) => {
    if (mq.channel) {
      const prefix = `billd-im-server-${PROJECT_ENV}-`;
      mq.channel
        ?.assertExchange(
          IM_RABBITMQ_EXCHANGE.fanoutMessage(`${prefix}${cluster}`),
          'fanout',
          {
            durable: false,
          }
        )
        .then(() => {
          mq.channel?.publish(
            IM_RABBITMQ_EXCHANGE.otherJoin(`${prefix}${cluster}`),
            '',
            Buffer.from(
              JSON.stringify({
                live_room_id: roomId,
                join_socket_id: socket.id,
                join_user_info: { id: socket.id, username: socket.id },
              })
            )
          );
        })
        .catch((error) => {
          console.log(error);
        });
    }
  });
}

export async function handleWsChatJoin(args: {
  io: Server;
  socket: Socket;
  roomId: number;
  data: WsJoinType;
}) {
  const { socket, data } = args;
  const { roomId } = args;
  if (!roomId) {
    console.error(chalkERROR('roomId为空'));
    return;
  }
  socket.join(`${roomId}`);
  console.log(chalkWARN(`${socket.id} 进入房间号:${roomId}`));
  await redisController.setExVal({
    prefix: REDIS_KEY.join,
    key: data.data.uuid,
    value: {},
    exp: 30,
  });
  await redisController.setHashVal({
    key: `${REDIS_KEY.chatRoomClusterInfo}${roomId}`,
    value: {},
    field: data.data.cluster_id,
  });
  let userInfo;
  const jwtVerifyRes = await jwtVerify(data.user_token || '');
  if (jwtVerifyRes.code === 200) {
    userInfo = jwtVerifyRes.data;
  }
  await redisController.setHashVal({
    key: `${REDIS_KEY.chatRoomUserList}${roomId}`,
    value: {
      userInfo: {
        username: userInfo?.username || data.data.uuid,
        avatar: userInfo?.avatar || '',
      },
      cluster_id: data.data.cluster_id,
    },
    field: data.data.uuid,
  });
  socketSendSelf<WsJoinedType['data']>({
    socket,
    msgType: WsMsgTypeEnum.joined,
    data: {},
  });
  if (!userInfo?.id) {
    console.error(chalkERROR('userInfo为空'));
  }
  // 1.先查找该房间在哪些集群
  // 2.往这些集群广播消息
  const chatRoomClusterInfo = await getChatRoomClusterInfo(`${roomId}`);
  chatRoomClusterInfo.forEach((cluster: string) => {
    if (mq.channel) {
      const prefix = `billd-im-server-${PROJECT_ENV}-`;
      mq.channel
        ?.assertExchange(
          IM_RABBITMQ_EXCHANGE.fanoutMessage(`${prefix}${cluster}`),
          'fanout',
          {
            durable: false,
          }
        )
        .then(() => {
          mq.channel?.publish(
            IM_RABBITMQ_EXCHANGE.otherJoin(`${prefix}${cluster}`),
            '',
            Buffer.from(
              JSON.stringify({
                live_room_id: roomId,
                join_socket_id: socket.id,
                join_user_info: { id: socket.id, username: socket.id },
              })
            )
          );
        })
        .catch((error) => {
          console.log(error);
        });
    }
  });
}

export async function handleWsDisconnect(args: { socket: Socket }) {
  const { socket } = args;
  await redisController.delHashVal({
    key: REDIS_KEY.join,
    field: `${String(socket.id)}`,
  });
}
