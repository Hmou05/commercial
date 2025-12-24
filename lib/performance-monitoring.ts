export class PerformanceMonitor {
  private marks: Map<string, number> = new Map()

  start(label: string): void {
    this.marks.set(label, performance.now())
  }

  end(label: string): number {
    const start = this.marks.get(label)
    if (!start) {
      console.warn(`[Performance] No start mark found for ${label}`)
      return 0
    }

    const duration = performance.now() - start
    this.marks.delete(label)

    console.log(`[Performance] ${label}: ${duration.toFixed(2)}ms`)
    return duration
  }

  async measureAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
    this.start(label)
    try {
      return await fn()
    } finally {
      this.end(label)
    }
  }
}

export const perfMonitor = new PerformanceMonitor()

export function reportWebVitals(metric: any) {
  console.log(`[Performance] ${metric.name}: ${metric.value.toFixed(2)}`)
}
