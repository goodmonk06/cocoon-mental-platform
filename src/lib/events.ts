/**
 * Domain event system for Cocoon AI
 *
 * Provides a type-safe event emitter for cross-feature communication.
 * Events are processed asynchronously and can be persisted for audit/replay.
 */

import { logger } from './logger'
import { prisma } from './prisma'

// ========================================
// Event Type Definitions
// ========================================

export interface DomainEvent<T = any> {
  type: string
  data: T
  userId?: string
  sessionId?: string
  metadata?: Record<string, any>
}

// User Events
export interface UserCreatedEvent extends DomainEvent {
  type: 'user.created'
  data: {
    userId: string
    email: string
    trialEndsAt?: Date
  }
}

export interface UserSubscribedEvent extends DomainEvent {
  type: 'user.subscribed'
  data: {
    userId: string
    plan: string
    subscriptionId: string
  }
}

// Chat Events
export interface ChatSessionStartedEvent extends DomainEvent {
  type: 'chat.session.started'
  data: {
    sessionId: string
    userId: string
  }
}

export interface ChatMessageSentEvent extends DomainEvent {
  type: 'chat.message.sent'
  data: {
    messageId: string
    sessionId: string
    userId: string
    role: 'user' | 'assistant'
  }
}

// Safety Events
export interface SafetyFlagCreatedEvent extends DomainEvent {
  type: 'safety.flag.created'
  data: {
    flagId: string
    userId: string
    riskLevel: string
    category: string
  }
}

// Journal Events
export interface JournalEntryCreatedEvent extends DomainEvent {
  type: 'journal.entry.created'
  data: {
    entryId: string
    userId: string
    date: Date
  }
}

// Plan Events
export interface PlanCreatedEvent extends DomainEvent {
  type: 'plan.created'
  data: {
    planId: string
    userId: string
    category: string
  }
}

export interface PlanCompletedEvent extends DomainEvent {
  type: 'plan.completed'
  data: {
    planId: string
    userId: string
    category: string
  }
}

// Union of all event types
export type AllEvents =
  | UserCreatedEvent
  | UserSubscribedEvent
  | ChatSessionStartedEvent
  | ChatMessageSentEvent
  | SafetyFlagCreatedEvent
  | JournalEntryCreatedEvent
  | PlanCreatedEvent
  | PlanCompletedEvent

// ========================================
// Event Handler Type
// ========================================

type EventHandler<E extends DomainEvent = DomainEvent> = (
  event: E
) => void | Promise<void>

// ========================================
// Event Emitter
// ========================================

class EventEmitter {
  private handlers: Map<string, EventHandler[]> = new Map()
  private persistEvents: boolean = process.env.PERSIST_EVENTS === 'true'

  /**
   * Register an event handler
   */
  on<E extends AllEvents>(eventType: E['type'], handler: EventHandler<E>) {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, [])
    }

    this.handlers.get(eventType)!.push(handler as EventHandler)

    logger.debug(`Event handler registered`, { eventType })
  }

  /**
   * Emit an event
   */
  async emit<E extends AllEvents>(event: E) {
    const { type, data, userId, sessionId, metadata } = event

    logger.info(`Event emitted`, {
      eventType: type,
      userId,
      sessionId,
    })

    // Persist event if enabled
    if (this.persistEvents) {
      try {
        await prisma.eventLog.create({
          data: {
            eventType: type,
            eventData: JSON.stringify(data),
            userId,
            sessionId,
            source: 'application',
          },
        })
      } catch (error) {
        logger.error('Failed to persist event', error)
      }
    }

    // Call all registered handlers
    const handlers = this.handlers.get(type) || []
    for (const handler of handlers) {
      try {
        await handler(event)
      } catch (error) {
        logger.error(`Event handler failed`, error, {
          eventType: type,
          userId,
        })
      }
    }
  }

  /**
   * Remove all handlers for an event type
   */
  off(eventType: string) {
    this.handlers.delete(eventType)
  }

  /**
   * Clear all event handlers
   */
  clear() {
    this.handlers.clear()
  }
}

// Export singleton instance
export const events = new EventEmitter()

// Convenience function for emitting events
export const emitEvent = <E extends AllEvents>(event: E) => events.emit(event)

// ========================================
// Default Event Handlers
// ========================================

// Track user engagement when chat session starts
events.on<ChatSessionStartedEvent>('chat.session.started', async (event) => {
  const { userId } = event.data

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        lastActiveAt: new Date(),
        totalSessions: { increment: 1 },
      },
    })
  } catch (error) {
    logger.error('Failed to update user engagement', error, { userId })
  }
})

// Send notification when safety flag is created
events.on<SafetyFlagCreatedEvent>('safety.flag.created', async (event) => {
  const { userId, riskLevel, category } = event.data

  // Only notify on high/critical risks
  if (riskLevel === 'high' || riskLevel === 'critical') {
    try {
      await prisma.notification.create({
        data: {
          userId,
          type: 'alert',
          category: 'safety',
          title: '安全性の確認',
          message:
            'あなたの安全が心配です。必要であれば、専門家に相談することをお勧めします。',
          actionUrl: '/crisis-resources',
          actionText: '緊急連絡先を見る',
        },
      })

      logger.info('Safety notification created', { userId, riskLevel })
    } catch (error) {
      logger.error('Failed to create safety notification', error, { userId })
    }
  }
})

// Update streak when journal entry is created
events.on<JournalEntryCreatedEvent>('journal.entry.created', async (event) => {
  const { userId } = event.data

  try {
    // Check if user has entries for consecutive days
    const recentEntries = await prisma.journalEntry.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 30,
    })

    let streak = 1
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    for (let i = 0; i < recentEntries.length - 1; i++) {
      const current = new Date(recentEntries[i].date)
      const previous = new Date(recentEntries[i + 1].date)

      current.setHours(0, 0, 0, 0)
      previous.setHours(0, 0, 0, 0)

      const dayDiff =
        (current.getTime() - previous.getTime()) / (1000 * 60 * 60 * 24)

      if (dayDiff === 1) {
        streak++
      } else {
        break
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { streakDays: streak },
    })

    logger.info('User streak updated', { userId, streak })
  } catch (error) {
    logger.error('Failed to update streak', error, { userId })
  }
})
