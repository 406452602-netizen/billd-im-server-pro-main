import { mq } from '@/config/rabbitmq';
import { RABBITMQ_EXCHANGE } from '@/constant';
import { WsMsgTypeEnum } from '@/types/websocket';
import { chalkWARN } from '@/utils/chalkTip';

import { ioEmit, wsSocket } from '../websocket';

async function handleOtherJoin() {
  if (!mq.channel) return;
  await mq.channel.assertExchange(RABBITMQ_EXCHANGE.otherJoin, 'fanout', {
    durable: false,
  });
  const { queue } = await mq.channel.assertQueue('', { exclusive: true });

  mq.channel.bindQueue(queue, RABBITMQ_EXCHANGE.otherJoin, '');
  await mq.channel.consume(
    queue,
    (msg) => {
      console.log('收到otherJoin');
      if (msg) {
        const json = JSON.parse(msg?.content.toString());
        if (wsSocket.io) {
          ioEmit<any>({
            io: wsSocket.io,
            roomId: json.live_room_id,
            msgType: WsMsgTypeEnum.otherJoin,
            data: json,
          });
        }
      }
    },
    { noAck: true }
  );
}

// consumer 消费者
export async function handleRabbitMQConsumer() {
  console.log(chalkWARN('RabbitMQ Consumer'));
  if (!mq.channel) return;
  await mq.channel.assertExchange(RABBITMQ_EXCHANGE.fanoutMessage, 'fanout', {
    durable: false,
  });
  const { queue } = await mq.channel.assertQueue('', { exclusive: true });

  mq.channel.bindQueue(queue, RABBITMQ_EXCHANGE.fanoutMessage, '');
  await mq.channel.consume(
    queue,
    (msg) => {
      if (msg) {
        const json = JSON.parse(msg?.content.toString());
        if (wsSocket.io) {
          ioEmit<any>({
            io: wsSocket.io,
            roomId: json.live_room_id,
            msgType: WsMsgTypeEnum.message,
            data: json,
          });
        }
      }
    },
    { noAck: true }
  );

  await handleOtherJoin();
}
