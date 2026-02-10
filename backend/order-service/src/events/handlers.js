/**
 * Event handlers for Order Service
 * Handles incoming events from other services via RabbitMQ
 */

const amqp = require("amqplib");

// Event types
const EVENTS = {
  ORDER_CREATED: "order.created",
  ORDER_STATUS_UPDATED: "order.status.updated",
  STOCK_UPDATED: "product.stock.updated",
};

let connection = null;
let channel = null;
const exchange = "mulla_shop_events";

async function initEventHandlers() {
  const url = process.env.RABBITMQ_URL;

  if (!url) {
    console.log("[Order Service] RABBITMQ_URL not set, running without events");
    return;
  }

  try {
    // Retry connection with exponential backoff
    let retries = 5;
    while (retries > 0) {
      try {
        connection = await amqp.connect(url);
        break;
      } catch (err) {
        retries--;
        if (retries === 0) throw err;
        console.log(
          `[Order Service] RabbitMQ connection failed, retrying... (${retries} left)`,
        );
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }

    channel = await connection.createChannel();

    // Create topic exchange for event routing
    await channel.assertExchange(exchange, "topic", { durable: true });

    // Subscribe to product stock updates
    const queueName = "order-service-stock-queue";
    await channel.assertQueue(queueName, { durable: true });
    await channel.bindQueue(queueName, exchange, EVENTS.STOCK_UPDATED);

    await channel.consume(queueName, async (msg) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          console.log(
            "[Order Service] Received stock update:",
            content.payload,
          );
          channel.ack(msg);
        } catch (error) {
          console.error("[Order Service] Error processing message:", error);
          channel.nack(msg, false, true);
        }
      }
    });

    console.log("[Order Service] Event handlers initialized with RabbitMQ");

    // Handle connection close
    connection.on("close", () => {
      console.log("[Order Service] RabbitMQ connection closed");
    });
  } catch (error) {
    console.error(
      "[Order Service] Failed to connect to RabbitMQ:",
      error.message,
    );
    console.log("[Order Service] Running without event-driven features");
  }
}

/**
 * Publish order created event
 */
async function publishOrderCreated(order) {
  if (!channel) return;

  const message = {
    type: EVENTS.ORDER_CREATED,
    payload: {
      orderId: order.id,
      orderNumber: order.order_number,
      customerId: order.customer_email,
      totalAmount: order.total_amount,
      items: order.items,
    },
    timestamp: new Date().toISOString(),
  };

  channel.publish(
    exchange,
    EVENTS.ORDER_CREATED,
    Buffer.from(JSON.stringify(message)),
    { persistent: true },
  );

  console.log("[Order Service] Published order.created event");
}

/**
 * Publish order status update event
 */
async function publishOrderStatusUpdate(order, previousStatus) {
  if (!channel) return;

  const message = {
    type: EVENTS.ORDER_STATUS_UPDATED,
    payload: {
      orderId: order.id,
      orderNumber: order.order_number,
      customerId: order.customer_email,
      previousStatus,
      newStatus: order.status,
    },
    timestamp: new Date().toISOString(),
  };

  channel.publish(
    exchange,
    EVENTS.ORDER_STATUS_UPDATED,
    Buffer.from(JSON.stringify(message)),
    { persistent: true },
  );

  console.log("[Order Service] Published order.status.updated event");
}

module.exports = {
  initEventHandlers,
  publishOrderCreated,
  publishOrderStatusUpdate,
  EVENTS,
};
