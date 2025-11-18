/**
 * Metrics collection utility for Cocoon AI
 *
 * Provides a simple interface for recording application metrics.
 * In production, this can push to Prometheus, DataDog, CloudWatch, etc.
 */

import { logger } from './logger'

type MetricType = 'counter' | 'gauge' | 'histogram' | 'timer'

interface MetricLabels {
  [key: string]: string | number
}

interface TimerHandle {
  end: () => void
}

class MetricsCollector {
  private metrics: Map<string, any> = new Map()
  private isDevelopment = process.env.NODE_ENV === 'development'

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, value: number = 1, labels?: MetricLabels) {
    this.record('counter', name, value, labels)

    if (this.isDevelopment) {
      logger.debug(`[METRIC] Counter: ${name} += ${value}`, labels)
    }
  }

  /**
   * Set a gauge value
   */
  setGauge(name: string, value: number, labels?: MetricLabels) {
    this.record('gauge', name, value, labels)

    if (this.isDevelopment) {
      logger.debug(`[METRIC] Gauge: ${name} = ${value}`, labels)
    }
  }

  /**
   * Record a histogram value
   */
  recordHistogram(name: string, value: number, labels?: MetricLabels) {
    this.record('histogram', name, value, labels)

    if (this.isDevelopment) {
      logger.debug(`[METRIC] Histogram: ${name} = ${value}`, labels)
    }
  }

  /**
   * Start a timer
   */
  startTimer(name: string, labels?: MetricLabels): TimerHandle {
    const start = Date.now()

    return {
      end: () => {
        const duration = Date.now() - start
        this.recordHistogram(name, duration, labels)
      },
    }
  }

  /**
   * Get all recorded metrics (for testing/debugging)
   */
  getMetrics(): Map<string, any> {
    return new Map(this.metrics)
  }

  /**
   * Clear all metrics (for testing)
   */
  clearMetrics() {
    this.metrics.clear()
  }

  private record(
    type: MetricType,
    name: string,
    value: number,
    labels?: MetricLabels
  ) {
    const key = this.buildKey(name, labels)

    if (!this.metrics.has(key)) {
      this.metrics.set(key, {
        type,
        name,
        labels: labels || {},
        values: [],
      })
    }

    const metric = this.metrics.get(key)
    metric.values.push({ value, timestamp: Date.now() })

    // Keep only last 1000 values to prevent memory leaks
    if (metric.values.length > 1000) {
      metric.values = metric.values.slice(-1000)
    }
  }

  private buildKey(name: string, labels?: MetricLabels): string {
    if (!labels || Object.keys(labels).length === 0) {
      return name
    }

    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join(',')

    return `${name}{${labelStr}}`
  }
}

// Export singleton instance
export const metrics = new MetricsCollector()

// Convenience exports
export const incrementCounter = (
  name: string,
  value?: number,
  labels?: MetricLabels
) => metrics.incrementCounter(name, value, labels)

export const setGauge = (
  name: string,
  value: number,
  labels?: MetricLabels
) => metrics.setGauge(name, value, labels)

export const recordHistogram = (
  name: string,
  value: number,
  labels?: MetricLabels
) => metrics.recordHistogram(name, value, labels)

export const startTimer = (name: string, labels?: MetricLabels) =>
  metrics.startTimer(name, labels)
