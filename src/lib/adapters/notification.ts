/**
 * Notification Adapter Interface
 *
 * Abstraction for sending notifications through various channels.
 * Implementations can use email, SMS, push notifications, etc.
 */

export interface NotificationPayload {
  userId: string
  title: string
  message: string
  type?: 'info' | 'warning' | 'success' | 'error' | 'reminder'
  actionUrl?: string
  actionText?: string
  metadata?: Record<string, any>
}

export interface NotificationResult {
  success: boolean
  messageId?: string
  error?: string
}

export interface INotificationAdapter {
  /**
   * Send a notification to a user
   */
  send(payload: NotificationPayload): Promise<NotificationResult>

  /**
   * Send a batch of notifications
   */
  sendBatch(payloads: NotificationPayload[]): Promise<NotificationResult[]>

  /**
   * Check if the adapter is properly configured
   */
  isConfigured(): boolean
}

// ========================================
// In-Memory Adapter (for testing/dev)
// ========================================

export class InMemoryNotificationAdapter implements INotificationAdapter {
  private notifications: NotificationPayload[] = []

  async send(payload: NotificationPayload): Promise<NotificationResult> {
    this.notifications.push(payload)

    return {
      success: true,
      messageId: `in-memory-${Date.now()}`,
    }
  }

  async sendBatch(
    payloads: NotificationPayload[]
  ): Promise<NotificationResult[]> {
    return Promise.all(payloads.map((p) => this.send(p)))
  }

  isConfigured(): boolean {
    return true
  }

  /**
   * Get all sent notifications (testing helper)
   */
  getSentNotifications(): NotificationPayload[] {
    return [...this.notifications]
  }

  /**
   * Clear notifications (testing helper)
   */
  clear() {
    this.notifications = []
  }
}

// ========================================
// Email Adapter (stub)
// ========================================

export class EmailNotificationAdapter implements INotificationAdapter {
  constructor(
    private config: {
      from: string
      apiKey?: string
    }
  ) {}

  async send(payload: NotificationPayload): Promise<NotificationResult> {
    // TODO: Implement with actual email service (SendGrid, SES, etc.)
    console.log('[EMAIL] Would send:', {
      to: payload.userId,
      from: this.config.from,
      subject: payload.title,
      body: payload.message,
    })

    return {
      success: true,
      messageId: `email-stub-${Date.now()}`,
    }
  }

  async sendBatch(
    payloads: NotificationPayload[]
  ): Promise<NotificationResult[]> {
    return Promise.all(payloads.map((p) => this.send(p)))
  }

  isConfigured(): boolean {
    return !!this.config.from
  }
}

// ========================================
// Push Notification Adapter (stub)
// ========================================

export class PushNotificationAdapter implements INotificationAdapter {
  constructor(
    private config: {
      apiKey: string
      appId: string
    }
  ) {}

  async send(payload: NotificationPayload): Promise<NotificationResult> {
    // TODO: Implement with actual push service (FCM, OneSignal, etc.)
    console.log('[PUSH] Would send:', {
      userId: payload.userId,
      title: payload.title,
      body: payload.message,
    })

    return {
      success: true,
      messageId: `push-stub-${Date.now()}`,
    }
  }

  async sendBatch(
    payloads: NotificationPayload[]
  ): Promise<NotificationResult[]> {
    return Promise.all(payloads.map((p) => this.send(p)))
  }

  isConfigured(): boolean {
    return !!this.config.apiKey && !!this.config.appId
  }
}

// ========================================
// Notification Service (uses adapters)
// ========================================

class NotificationService {
  private adapters: INotificationAdapter[] = []

  /**
   * Register a notification adapter
   */
  registerAdapter(adapter: INotificationAdapter) {
    if (adapter.isConfigured()) {
      this.adapters.push(adapter)
    }
  }

  /**
   * Send notification through all configured adapters
   */
  async send(payload: NotificationPayload): Promise<NotificationResult[]> {
    if (this.adapters.length === 0) {
      console.warn('No notification adapters configured')
      return []
    }

    const results = await Promise.allSettled(
      this.adapters.map((adapter) => adapter.send(payload))
    )

    return results.map((result) =>
      result.status === 'fulfilled'
        ? result.value
        : { success: false, error: result.reason?.message }
    )
  }

  /**
   * Get all registered adapters
   */
  getAdapters(): INotificationAdapter[] {
    return [...this.adapters]
  }
}

// Export singleton
export const notificationService = new NotificationService()

// Default: use in-memory adapter in development
if (process.env.NODE_ENV === 'development') {
  notificationService.registerAdapter(new InMemoryNotificationAdapter())
}
