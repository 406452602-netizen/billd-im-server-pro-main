import { Server, Socket } from 'socket.io';
// import customParser from 'socket.io-msgpack-parser';

import {
  handleWsChatJoin,
  handleWsDisconnect,
  handleWsJoin,
} from '@/config/websocket/handleMsg';
import { IM_NAMESPACE } from '@/constant';
import {
  WsConnectStatusEnum,
  WsJoinType,
  WsMsgTypeEnum,
} from '@/types/websocket';
import { strSlice } from '@/utils';
import { chalkINFO, chalkSUCCESS, chalkWARN } from '@/utils/chalkTip';

export function getSocketRealIp(socket: Socket) {
  const realIp = strSlice(
    String(socket?.handshake?.headers?.['x-real-ip']),
    90
  );
  return realIp;
}

// 获取所有连接的socket客户端
async function getAllSockets(io) {
  const allSocketsMap = await io.fetchSockets();
  const res = Object.keys(allSocketsMap).map((item) => {
    return {
      id: allSocketsMap[item].id,
      rooms: [...allSocketsMap[item].rooms.values()],
    };
  });
  return res;
}

// 获取某个房间的所有用户
export async function getRoomAllUser(io, roomId: number) {
  const res1 = await getAllSockets(io);
  const res2 = res1.filter((item) => {
    return item.rooms.includes(`${roomId}`);
  });
  return res2;
}

export const wsSocket: { io?: Server } = {
  io: undefined,
};

/**
 * 发送给房间里的其他人
 */
export function socketSendRoomOther<T>({
  socket,
  msgType,
  roomId,
  data,
}: {
  socket: Socket;
  msgType: WsMsgTypeEnum;
  roomId: number;
  data?: T;
}) {
  try {
    socket.to(`${roomId}`).emit(msgType, data);
  } catch (error) {
    console.log(error);
  }
}

/**
 * 发送给自己
 */
export function socketSendSelf<T>({
  socket,
  msgType,
  data,
}: {
  socket: Socket;
  msgType: WsMsgTypeEnum;
  data?: T;
}) {
  try {
    socket.emit(msgType, data);
  } catch (error) {
    console.log(error);
  }
}

export function ioEmit<T>({
  io,
  roomId,
  msgType,
  data,
}: {
  io: Server;
  roomId: number;
  msgType: WsMsgTypeEnum;
  data: any;
}) {
  try {
    if (data.namespace) {
      if (data.namespace === IM_NAMESPACE.chat) {
        const target =
          data.target_user_id !== undefined
            ? IM_NAMESPACE.chat + String(data.target_user_id)
            : '';
        io.of(data.namespace).to(`${target}`).emit(msgType, data);
      } else {
        io.of(data.namespace).to(`${roomId}`).emit(msgType, data);
      }
    } else {
      io.to(`${roomId}`).emit(msgType, data);
    }
  } catch (error) {
    console.log(error);
  }
}

export const connectWebSocket = (server) => {
  console.log(chalkSUCCESS('初始化websocket成功！'));

  const oneK = 1000;
  // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
  const io = new Server(server, {
    addTrailingSlash: false,
    maxHttpBufferSize: oneK * 1000 * 100,
    path: '/sub',
    // parser: customParser,
  });

  wsSocket.io = io;

  function prettierInfoLog(data: {
    msg: string;
    socket: Socket;
    roomId?: number | string;
  }) {
    console.log(
      chalkINFO(
        `${data.msg},roomId:${data.roomId || ''},socketId:${
          data.socket.id
        },socketIp:${getSocketRealIp(data.socket)}`
      )
    );
  }

  function prettierWarnLog(data: {
    msg: string;
    socket: Socket;
    roomId?: number | string;
  }) {
    console.log(
      chalkWARN(
        `${data.msg},roomId:${data.roomId || ''},socketId:${
          data.socket.id
        },socketIp:${getSocketRealIp(data.socket)}`
      )
    );
  }

  // socket.emit会将消息发送给发件人
  // socket.broadcast.emit会将消息发送给除了发件人以外的所有人
  // io.emit会将消息发送给所有人，包括发件人

  // 每个客户端socket连接时都会触发 connection 事件
  io.of(IM_NAMESPACE.live).on(
    WsConnectStatusEnum.connection,
    (socket: Socket) => {
      prettierInfoLog({ msg: 'connection', socket });

      // 收到用户进入房间
      socket.on(WsMsgTypeEnum.join, async (data: WsJoinType) => {
        try {
          const roomId = data.data.live_room_id;
          prettierInfoLog({
            msg: '收到用户进入房间',
            socket,
            roomId,
          });
          await handleWsJoin({ io, socket, roomId, data });
        } catch (error) {
          console.log(error);
        }
      });

      // 断开连接中
      socket.on(WsConnectStatusEnum.disconnecting, (reason) => {
        prettierWarnLog({
          msg: '===== websocket断开连接中 =====',
          socket,
        });
        console.log(reason);
      });

      // 已断开连接
      socket.on(WsConnectStatusEnum.disconnect, (reason) => {
        try {
          prettierWarnLog({
            msg: '===== websocket已断开连接 =====',
            socket,
          });
          console.log(reason);
          handleWsDisconnect({ socket });
        } catch (error) {
          console.log(error);
        }
      });
    }
  );

  io.of(IM_NAMESPACE.chat).on(
    WsConnectStatusEnum.connection,
    (socket: Socket) => {
      prettierInfoLog({ msg: 'connection', socket });

      // 收到用户进入房间
      socket.on(WsMsgTypeEnum.join, async (data: WsJoinType) => {
        try {
          const roomId = data.data.live_room_id;
          prettierInfoLog({
            msg: '收到用户进入房间',
            socket,
            roomId,
          });
          await handleWsChatJoin({ io, socket, roomId, data });
        } catch (error) {
          console.log(error);
        }
      });

      // 断开连接中
      socket.on(WsConnectStatusEnum.disconnecting, (reason) => {
        prettierWarnLog({
          msg: '===== websocket断开连接中 =====',
          socket,
        });
        console.log(reason);
      });

      // 已断开连接
      socket.on(WsConnectStatusEnum.disconnect, (reason) => {
        try {
          prettierWarnLog({
            msg: '===== websocket已断开连接 =====',
            socket,
          });
          console.log(reason);
          handleWsDisconnect({ socket });
        } catch (error) {
          console.log(error);
        }
      });
    }
  );
};
