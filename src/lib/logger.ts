/**
 * Structured logging utility for Cocoon AI
 *
 * Provides contextual logging with different severity levels.
 * In production, this can be swapped for Winston, Pino, or similar.
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogContext {
  userId?: string
  sessionId?: string
  requestId?: string
  [key: string]: any
}

class Logger {
  private context: LogContext = {}
  private isDevelopment = process.env.NODE_ENV === 'development'

  /**
   * Set global context that will be included in all logs
   */
  setContext(context: LogContext) {
    this.context = { ...this.context, ...context }
  }

  /**
   * Clear global context
   */
  clearContext() {
    this.context = {}
  }

  /**
   * Create a child logger with additional context
   */
  child(context: LogContext): Logger {
    const child = new Logger()
    child.context = { ...this.context, ...context }
    return child
  }

  /**
   * Log a debug message
   */
  debug(message: string, meta?: Record<string, any>) {
    this.log('debug', message, meta)
  }

  /**
   * Log an info message
   */
  info(message: string, meta?: Record<string, any>) {
    this.log('info', message, meta)
  }

  /**
   * Log a warning
   */
  warn(message: string, meta?: Record<string, any>) {
    this.log('warn', message, meta)
  }

  /**
   * Log an error
   */
  error(message: string, error?: Error | unknown, meta?: Record<string, any>) {
    const errorMeta = error instanceof Error
      ? {
          error: {
            name: error.name,
            message: error.message,
            stack: error.stack,
          },
        }
      : { error }

    this.log('error', message, { ...errorMeta, ...meta })
  }

  private log(level: LogLevel, message: string, meta?: Record<string, any>) {
    const timestamp = new Date().toISOString()
    const logEntry = {
      timestamp,
      level,
      message,
      ...this.context,
      ...meta,
    }

    // In development, use colorized console output
    if (this.isDevelopment) {
      const colors = {
        debug: '\x1b[36m', // cyan
        info: '\x1b[32m', // green
        warn: '\x1b[33m', // yellow
        error: '\x1b[31m', // red
      }
      const reset = '\x1b[0m'
      const color = colors[level]

      console.log(
        `${color}[${level.toUpperCase()}]${reset} ${timestamp} ${message}`,
        meta ? meta : ''
      )
    } else {
      // In production, use JSON format for log aggregation
      console.log(JSON.stringify(logEntry))
    }
  }
}

// Export singleton instance
export const logger = new Logger()

// Export factory for creating child loggers
export const createLogger = (context: LogContext) => logger.child(context)
