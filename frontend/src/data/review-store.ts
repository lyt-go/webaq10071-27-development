import { REVIEW_SEED } from './review-seed'
import type { ObservationRun, ReviewState, SlowReview } from './review-types'

// 慢资源观察复核的本地持久化：与业务记录分开存放，避免与旧缺证报告互相覆盖。
const STORAGE_KEY = 'load-timeline:slow-reviews'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function seed(): ReviewState {
  return clone(REVIEW_SEED)
}

function readStorage(): ReviewState {
  const fallback = seed()
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback
  }
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback))
    return fallback
  }
  try {
    const parsed = JSON.parse(raw) as Partial<ReviewState>
    return {
      runs: Array.isArray(parsed.runs) ? parsed.runs : fallback.runs,
      reports: Array.isArray(parsed.reports) ? parsed.reports : fallback.reports,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : fallback.reviews,
    }
  } catch {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback))
    return fallback
  }
}

let cache: ReviewState | null = null

export function reviewState(): ReviewState {
  if (cache === null) {
    cache = readStorage()
  }
  return cache
}

export function saveReviewState(next: ReviewState): void {
  cache = next
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }
}

export function nextRunId(): number {
  return Math.max(0, ...reviewState().runs.map((run) => run.id)) + 1
}

export function nextReviewId(): number {
  return Math.max(0, ...reviewState().reviews.map((review) => review.id)) + 1
}

export function nextReportId(): number {
  return Math.max(0, ...reviewState().reports.map((report) => report.id)) + 1
}

export function reviewStorageKey(): string {
  return STORAGE_KEY
}

export function resetReviews(): ReviewState {
  cache = seed()
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  }
  return clone(cache)
}

export function findRun(runId: number): ObservationRun | undefined {
  return reviewState().runs.find((run) => run.id === runId)
}

export function findReview(reviewId: number): SlowReview | undefined {
  return reviewState().reviews.find((review) => review.id === reviewId)
}
