/** 慢资源观察复核：浏览器时序容量、缺证报告与正式意见。 */

export type ObservationRun = {
  id: number
  capturedAt: string
  /** 浏览器原访问（只读展示，查看报告不会重新发起请求）。 */
  browserAccess: string
  /** 浏览器时序窗口上限，例如 20 条。 */
  bufferLimit: number
  /** 实际发出的资源请求数，例如 72 次。 */
  actualRequests: number
  /** 资源时序里可查的条目数，例如 20 条。 */
  capturedEntries: number
  /** 未进入资源时序、无法取证的请求数。 */
  missedEntries: number
  source: string
  status: string
  note: string
  /** 补测运行指向原运行。 */
  parentRunId: number | null
  /** 补测内容摘要（只在新运行上记录）。 */
  supplement: string
}

/** 缺证报告：只记录报告当时能列出的条目数，不持有运行侧的实际请求数。 */
export type MissingEvidenceReport = {
  id: number
  label: string
  reportedAt: string
  /** 报告里列出的可查条目数，例如 20。 */
  reportCount: number
  /** 报告记录时的时序窗口上限。 */
  bufferLimit: number
  /** 为什么只核实到这些条目。原报告保留，后续复核仍可查。 */
  reason: string
  source: string
  /** 该报告服务于哪一次运行。 */
  runId: number
  /** 该报告对应的复核。 */
  reviewId: number | null
}

export type ReviewDecision = '待复核' | '整组发放' | '按可核范围交付' | '延后至证据完整'

export type PublishDecision = Exclude<ReviewDecision, '待复核'>

export type ReviewOutcome =
  | '待复核'
  | '部分通过（仅限可核范围）'
  | '完整通过'
  | '延后，本次无意见'

export type ReviewOpinion = {
  /** 本次是否真的发放了正式意见。 */
  issued: boolean
  /** 正式意见是否可被接班人领取/继续处理。 */
  claimable: boolean
  scope: string
  outcome: ReviewOutcome
  text: string
  issuedAt: string | null
  /** 不完整观察永远不能是完整通过。 */
  fullPass: boolean
}

export type SlowReview = {
  id: number
  candidateId: number | null
  candidateLabel: string
  runId: number
  reportId: number | null
  /** 旧缺证报告上的条目数，与实际请求数来自不同来源。 */
  oldReportCount: number
  /** 最新运行记录的实际请求数。 */
  actualRequests: number
  verifiableCount: number
  verifiableRange: string
  missingCount: number
  decision: ReviewDecision
  opinion: ReviewOpinion
  /** 只能核实部分请求的原因，原报告保留，后续复核可引用。 */
  reason: string
  /** 本次复核引用的是哪一次更早的复核（补测场景）。 */
  parentReviewId: number | null
  /** 补测运行 id（补测场景）。 */
  supplementRunId: number | null
  /** 补测内容记在新一次复核上。 */
  supplementNote: string
  createdAt: string
  publishedAt: string | null
}

export type ReviewState = {
  runs: ObservationRun[]
  reports: MissingEvidenceReport[]
  reviews: SlowReview[]
}

export const PENDING_OPINION: ReviewOpinion = {
  issued: false,
  claimable: false,
  scope: '',
  outcome: '待复核',
  text: '尚未发布复核意见',
  issuedAt: null,
  fullPass: false,
}
