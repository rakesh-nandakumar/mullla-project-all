/**
 * Event Bus - Central event system for inter-service communication
 * Uses RabbitMQ for production-grade message queuing
 */

const amqp = require("amqplib");

class EventBus {
  constructor() {
    this.connection = null;
    this.channel = null;
    this.exchange = "mulla_shop_events";
    this.handlers = new Map();
  }

  // Event types
  static EVENTS = {
    ORDER_CREATED: "order.created",
    ORDER_STATUS_UPDATED: "order.status.updated",
    STOCK_UPDATED: "product.stock.updated",
    PRODUCT_CREATED: "product.created",
    PRODUCT_UPDATED: "product.updated",
    ADMIN_LOGIN: "admin.login",
  };

  /**
   * Connect to RabbitMQ
   */
  async connect() {
    const url = process.env.RABBITMQ_URL || "amqp://localhost:5672";

    try {
      // Retry connection with exponential backoff
      let retries = 5;
      while (retries > 0) {
        try {
          this.connection = await amqp.connect(url);
          break;
        } catch (err) {
          retries--;
          if (retries === 0) throw err;
          console.log(
            `[EventBus] Connection failed, retrying in 5s... (${retries} retries left)`,
          );
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }

      this.channel = await this.connection.createChannel();

      // Create topic exchange for event routing
      await this.channel.assertExchange(this.exchange, "topic", {
        durable: true,
      });

      console.log("[EventBus] Connected to RabbitMQ");

      // Handle connection close
      this.connection.on("close", () => {
        console.log("[EventBus] Connection closed, reconnecting...");
        setTimeout(() => this.connect(), 5000);
      });

      return true;
    } catch (error) {
      console.error("[EventBus] Failed to connect to RabbitMQ:", error.message);
      // Fallback to in-memory events for development without RabbitMQ
      console.log("[EventBus] Falling back to in-memory events");
      return false;
    }
  }

  /**
   * Publish an event to the bus
   * @param {string} eventType - Type of event (routing key)
   * @param {object} payload - Event data
   */
  async publish(eventType, payload) {
    const message = {
      type: eventType,
      payload,
      timestamp: new Date().toISOString(),
      correlationId: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    console.log(`[EventBus] Publishing event: ${eventType}`, payload);

    if (this.channel) {
      this.channel.publish(
        this.exchange,
        eventType,
        Buffer.from(JSON.stringify(message)),
        { persistent: true },
      );
    } else {
      // Fallback: emit locally for handlers that subscribed
      const handlers = this.handlers.get(eventType) || [];
      handlers.forEach((handler) => handler(message));
    }
  }

  /**
   * Subscribe to an event
   * @param {string} eventType - Type of event (routing key pattern)
   * @param {string} queueName - Name of the queue
   * @param {function} handler - Handler function
   */
  async subscribe(eventType, queueName, handler) {
    console.log(
      `[EventBus] Subscribing to: ${eventType} on queue: ${queueName}`,
    );

    if (this.channel) {
      // Create durable queue
      await this.channel.assertQueue(queueName, { durable: true });

      // Bind queue to exchange with routing key
      await this.channel.bindQueue(queueName, this.exchange, eventType);

      // Consume messages
      await this.channel.consume(queueName, async (msg) => {
        if (msg) {
          try {
            const content = JSON.parse(msg.content.toString());
            await handler(content);
            this.channel.ack(msg);
          } catch (error) {
            console.error(`[EventBus] Error processing message:`, error);
            // Reject and requeue on error
            this.channel.nack(msg, false, true);
          }
        }
      });
    } else {
      // Fallback: store handlers for local events
      if (!this.handlers.has(eventType)) {
        this.handlers.set(eventType, []);
      }
      this.handlers.get(eventType).push(handler);
    }
  }

  /**
   * Close the connection
   */
  async close() {
    if (this.channel) await this.channel.close();
    if (this.connection) await this.connection.close();
  }
}

// Singleton instance
const eventBus = new EventBus();

module.exports = { EventBus, eventBus, EVENTS: EventBus.EVENTS };
