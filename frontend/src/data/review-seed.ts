import type { ReviewState } from './review-types'

// 慢资源观察复核的示例数据：首次打开时播种，之后改动持久化在 localStorage。
// 场景：浏览器时序窗口 20 条，当次实际发出 72 次资源请求，时序里只有 20 条可查。
export const REVIEW_SEED: ReviewState = {
  runs: [
    {
      id: 1,
      capturedAt: '2026-09-10T09:42:00.000Z',
      browserAccess: 'https://shop.example.com/checkout',
      bufferLimit: 20,
      actualRequests: 72,
      capturedEntries: 20,
      missedEntries: 52,
      source: '生产浏览器 · 首次观察',
      status: '已结束（观察容量不足）',
      note: '浏览器时序窗口只保留最近 20 条资源时序；页面实际发出 72 次资源请求，其余 52 条未进入时序。',
      parentRunId: null,
      supplement: '',
    },
  ],
  reports: [
    {
      id: 1,
      label: '旧缺证报告 · 2026-09-10 结算页',
      reportedAt: '2026-09-10T09:45:00.000Z',
      reportCount: 20,
      bufferLimit: 20,
      reason: '浏览器时序窗口上限为 20 条，当次实际发出 72 次资源请求；报告只能列出已进入时序的 20 条，剩余 52 次请求没有可核取证的时序条目。',
      source: '缺证报告口径（报告只记录当时可列出的条目）',
      runId: 1,
      reviewId: 1,
    },
  ],
  reviews: [
    {
      id: 1,
      candidateId: 1,
      candidateLabel: 'LCP · THRE-0001',
      runId: 1,
      reportId: 1,
      oldReportCount: 20,
      actualRequests: 72,
      verifiableCount: 20,
      verifiableRange: '20 / 72 条',
      missingCount: 52,
      decision: '待复核',
      opinion: {
        issued: false,
        claimable: false,
        scope: '',
        outcome: '待复核',
        text: '尚未发布复核意见',
        issuedAt: null,
        fullPass: false,
      },
      reason: '浏览器时序窗口上限为 20 条，当次实际发出 72 次资源请求；报告只能列出已进入时序的 20 条，剩余 52 次请求没有可核取证的时序条目。',
      parentReviewId: null,
      supplementRunId: null,
      supplementNote: '',
      createdAt: '2026-09-10T10:00:00.000Z',
      publishedAt: null,
    },
  ],
}
