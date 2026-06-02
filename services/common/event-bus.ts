import amqp from 'amqplib';

const EXCHANGE = 'microservices';

let channel: amqp.Channel | null = null;

export async function connect(rabbitUrl: string): Promise<void> {
  const conn = await amqp.connect(rabbitUrl);
  channel = await conn.createChannel();
  await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
}

export async function publishEvent(
  routingKey: string,
  payload: Record<string, unknown>,
): Promise<void> {
  if (!channel) throw new Error('Event bus not connected');
  channel.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(payload)), {
    persistent: true,
  });
}

export async function consumeEvent(
  routingKey: string,
  handler: (payload: Record<string, unknown>) => Promise<void>,
): Promise<void> {
  if (!channel) throw new Error('Event bus not connected');
  const queue = await channel.assertQueue('', { exclusive: true });
  await channel.bindQueue(queue.queue, EXCHANGE, routingKey);
  channel.consume(queue.queue, async (msg: amqp.ConsumeMessage | null) => {
    if (msg) {
      const payload = JSON.parse(msg.content.toString());
      await handler(payload);
      channel!.ack(msg);
    }
  });
}
