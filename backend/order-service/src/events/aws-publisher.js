/**
 * AWS SQS Event Publisher
 * Production-ready event publishing with retry and DLQ support
 */
const { SQSClient, SendMessageCommand, GetQueueUrlCommand } = require('@aws-sdk/client-sqs');
const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');

class AWSEventPublisher {
  constructor(config = {}) {
    this.region = config.region || process.env.AWS_REGION || 'us-east-1';
    this.sqsClient = new SQSClient({ region: this.region });
    this.snsClient = new SNSClient({ region: this.region });
    
    // Queue URLs from environment
    this.orderEventsQueueUrl = process.env.SQS_ORDER_EVENTS_URL;
    this.notificationQueueUrl = process.env.SQS_NOTIFICATION_URL;
    this.orderEventsSnsArn = process.env.SNS_ORDER_EVENTS_ARN;
    
    this.enabled = process.env.USE_AWS_SQS === 'true';
  }

  /**
   * Generate idempotency key for message deduplication
   */
  generateIdempotencyKey(eventType, aggregateId, timestamp) {
    return `${eventType}-${aggregateId}-${timestamp}`;
  }

  /**
   * Publish event to SQS queue
   */
  async publishToSQS(queueUrl, event) {
    if (!this.enabled) {
      console.log('[SQS] AWS SQS disabled, skipping publish');
      return null;
    }

    const messageBody = JSON.stringify({
      ...event,
      timestamp: new Date().toISOString(),
      source: 'mulla-shop-order-service',
    });

    const command = new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageBody: messageBody,
      MessageGroupId: event.aggregateId || 'default',
      MessageDeduplicationId: this.generateIdempotencyKey(
        event.type,
        event.aggregateId,
        Date.now()
      ),
      MessageAttributes: {
        EventType: {
          DataType: 'String',
          StringValue: event.type,
        },
        AggregateType: {
          DataType: 'String',
          StringValue: event.aggregateType || 'order',
        },
      },
    });

    try {
      const response = await this.sqsClient.send(command);
      console.log(`[SQS] Message sent: ${response.MessageId}`);
      return response;
    } catch (error) {
      console.error('[SQS] Failed to publish message:', error);
      throw error;
    }
  }

  /**
   * Publish event to SNS topic (fan-out pattern)
   */
  async publishToSNS(topicArn, event) {
    if (!this.enabled) {
      console.log('[SNS] AWS SNS disabled, skipping publish');
      return null;
    }

    const message = JSON.stringify({
      ...event,
      timestamp: new Date().toISOString(),
      source: 'mulla-shop-order-service',
    });

    const command = new PublishCommand({
      TopicArn: topicArn,
      Message: message,
      MessageAttributes: {
        EventType: {
          DataType: 'String',
          StringValue: event.type,
        },
      },
    });

    try {
      const response = await this.snsClient.send(command);
      console.log(`[SNS] Message published: ${response.MessageId}`);
      return response;
    } catch (error) {
      console.error('[SNS] Failed to publish message:', error);
      throw error;
    }
  }

  /**
   * Publish ORDER_CREATED event
   */
  async publishOrderCreated(order) {
    const event = {
      type: 'ORDER_CREATED',
      aggregateType: 'order',
      aggregateId: order.id,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerEmail: order.customer?.email,
        customerName: order.customer?.name,
        total: order.total,
        items: order.items,
      },
    };

    // Publish to SNS for fan-out (multiple subscribers)
    if (this.orderEventsSnsArn) {
      await this.publishToSNS(this.orderEventsSnsArn, event);
    }

    // Direct to notification queue if SNS not configured
    if (!this.orderEventsSnsArn && this.notificationQueueUrl) {
      await this.publishToSQS(this.notificationQueueUrl, event);
    }

    return event;
  }

  /**
   * Publish ORDER_STATUS_UPDATED event
   */
  async publishOrderStatusUpdated(order, previousStatus, newStatus) {
    const event = {
      type: 'ORDER_STATUS_UPDATED',
      aggregateType: 'order',
      aggregateId: order.id,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerEmail: order.customer_email,
        customerName: order.customer_name,
        previousStatus,
        newStatus,
      },
    };

    if (this.orderEventsSnsArn) {
      await this.publishToSNS(this.orderEventsSnsArn, event);
    }

    if (!this.orderEventsSnsArn && this.notificationQueueUrl) {
      await this.publishToSQS(this.notificationQueueUrl, event);
    }

    return event;
  }
}

module.exports = new AWSEventPublisher();
