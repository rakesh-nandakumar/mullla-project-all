const axios = require("axios");

const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL || "http://localhost:3004";

/**
 * Publish an event to the notification service
 * In production, this would use a proper message broker like RabbitMQ or Kafka
 */
async function publishEvent(eventType, payload) {
  console.log(
    `[Order Service] Publishing event: ${eventType}`,
    payload.orderNumber || payload.order?.orderNumber,
  );

  try {
    // Send event to notification service
    await axios.post(`${NOTIFICATION_SERVICE_URL}/api/events`, {
      type: eventType,
      payload,
      timestamp: new Date().toISOString(),
    });
    console.log(`[Order Service] Event ${eventType} published successfully`);
  } catch (error) {
    // Don't fail the order if notification service is down
    console.error(
      `[Order Service] Failed to publish event ${eventType}:`,
      error.message,
    );
  }
}

module.exports = { publishEvent };
