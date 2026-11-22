import amqp from "amqplib";

const RABBITMQ_URL = process.env.RABBIT_URL;

let connection = null;
let channel = null;
let isConnecting = false;

export async function connect() {
  if (channel) return channel;

  if (isConnecting) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return connect();
  }

  isConnecting = true;

  try {
    const RABBITMQ_URL = process.env.RABBIT_URL;
    if (!RABBITMQ_URL) {
      throw new Error("RABBIT_URL is not defined in environment variables");
    }

    connection = await amqp.connect(RABBITMQ_URL, { heartbeat: 60 });

    // Catch connection errors to prevent unhandled node exceptions (ECONNRESET)
    connection.on("error", (err) => {
      console.error("[RabbitMQ] Connection error:", err.message);
    });

    connection.on("close", () => {
      console.warn("[RabbitMQ] Connection closed. Resetting references...");
      connection = null;
      channel = null;
    });

    // Create a confirm channel for reliable publishing
    channel = await connection.createConfirmChannel();

    channel.on("error", (err) => {
      console.error("[RabbitMQ] Channel error:", err.message);
    });

    channel.on("close", () => {
      console.warn("[RabbitMQ] Channel closed.");
      channel = null;
    });

    console.log("Connected to RabbitMQ (Confirm Channel)");
    return channel;
  } catch (error) {
    console.error("[RabbitMQ] Failed to connect:", error.message);
    connection = null;
    channel = null;
    throw error;
  } finally {
    isConnecting = false;
  }
}

export async function subscribeToQueue(queueName, callback) {
  const ch = await connect();

  await ch.assertQueue(queueName, { durable: true });

  await ch.consume(queueName, async (message) => {
    if (!message) return;

    try {
      await callback(message.content.toString());
      ch.ack(message);
    } catch (error) {
      console.error(`Error processing ${queueName}:`, error);
      ch.nack(message, false, false);
    }
  });
}

export async function publishToQueue(queueName, data) {
  const ch = await connect();

  await ch.assertQueue(queueName, { durable: true });

  ch.sendToQueue(
    queueName,
    Buffer.from(
      typeof data === "string" ? data : JSON.stringify(data)
    ),
    { persistent: true }
  );

  // Ensures message has been safely acknowledged by the broker
  await ch.waitForConfirms();
}





