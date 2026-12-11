import type {
  MissingEvidenceReport,
  ObservationRun,
  PublishDecision,
  ReviewOpinion,
  SlowReview,
} from '@/data/review-types'

// 慢资源观察复核的业务规则：容量不足、缺证范围、交付方式与补测。
// 约定：不完整的观察永远不能获得完整通过。

export interface EvidenceScope {
  actualRequests: number
  verifiableCount: number
  missedEntries: number
  verifiableRange: string
  /** 时序窗口是否已被占满（例如 20/20）。 */
  capacityExhausted: boolean
  /** 是否所有实际请求都能在时序里查到。 */
  complete: boolean
}

export function evidenceScope(run: ObservationRun): EvidenceScope {
  const actualRequests = Math.max(0, Math.round(Number(run.actualRequests) || 0))
  const verifiableCount = Math.max(0, Math.round(Number(run.capturedEntries) || 0))
  const missedEntries = Math.max(0, actualRequests - verifiableCount)
  return {
    actualRequests,
    verifiableCount,
    missedEntries,
    verifiableRange: `${verifiableCount} / ${actualRequests} 条`,
    capacityExhausted: verifiableCount >= Math.max(0, Number(run.bufferLimit) || 0),
    complete: missedEntries === 0 && actualRequests > 0,
  }
}

export function capacityInsufficient(run: ObservationRun): boolean {
  return !evidenceScope(run).complete
}

/**
 * 交叉核对：运行记录里的实际请求数与旧缺证报告里的条目数来自两个不同来源，
 * 分别标注，绝不互相替换。
 */
export interface CrossCheckRow {
  label: string
  value: number
  unit: string
  source: string
}

export interface CrossCheck {
  rows: CrossCheckRow[]
  /** 两数来源不同，不能互相替换。 */
  interchangeable: false
  runId: number
  reportId: number | null
  note: string
}

export function crossCheck(run: ObservationRun, report?: MissingEvidenceReport | null): CrossCheck {
  const scope = evidenceScope(run)
  const rows: CrossCheckRow[] = [
    {
      label: '实际请求数',
      value: scope.actualRequests,
      unit: '次',
      source: '运行记录（生产浏览器实际发出的资源请求）',
    },
    {
      label: '旧报告条目数',
      value: report ? report.reportCount : scope.verifiableCount,
      unit: '条',
      source: report
        ? report.runId === run.id
          ? `缺证报告（${report.label}）`
          : `原缺证报告（${report.label}，服务于运行 #${report.runId}；本次为补测运行）`
        : '缺证报告缺失，回退为运行记录的时序可查条目数',
    },
  ]
  return {
    rows,
    interchangeable: false,
    runId: run.id,
    reportId: report?.id ?? null,
    note: '实际请求数与旧报告条目数来自两个不同来源：报告只记录当时可列出的条目，运行记录才持有实际请求数；二者不能互相替换。',
  }
}

export interface OpinionResult {
  ok: boolean
  message: string
  opinion?: ReviewOpinion
}

/** 发布复核：按可核范围交付或整组发放，或延后到证据完整。 */
export function buildOpinion(
  review: SlowReview,
  run: ObservationRun,
  decision: PublishDecision,
  issuedAt: string,
): OpinionResult {
  const scope = evidenceScope(run)
  if (scope.actualRequests <= 0 || scope.verifiableCount <= 0) {
    return { ok: false, message: '没有可核实的时序条目，无法发布复核意见，请延后到证据完整。' }
  }

  if (decision === '整组发放') {
    if (!scope.complete) {
      return {
        ok: false,
        message:
          `不完整的观察不能获得完整通过：实际发出 ${scope.actualRequests} 次资源请求，` +
          `仅 ${scope.verifiableCount} 条进入时序可核，缺少 ${scope.missedEntries} 条证据（可核范围 ${scope.verifiableRange}）。` +
          '请改按可核范围交付，或延后到证据完整。',
      }
    }
    return {
      ok: true,
      message: `已整组发放：${scope.verifiableRange} 全部可核。`,
      opinion: {
        issued: true,
        claimable: true,
        scope: `整组（${scope.verifiableRange}）`,
        outcome: '完整通过',
        text: `本次观察完整：实际发出 ${scope.actualRequests} 次资源请求，时序可查 ${scope.verifiableCount} 条，全部已确证。`,
        issuedAt,
        fullPass: true,
      },
    }
  }

  if (decision === '按可核范围交付') {
    return {
      ok: true,
      message: `已按可核范围交付：${scope.verifiableRange}。`,
      opinion: {
        issued: true,
        claimable: true,
        scope: `仅限已确证的 ${scope.verifiableCount} 条（可核范围 ${scope.verifiableRange}）`,
        outcome: '部分通过（仅限可核范围）',
        text:
          `实际发出 ${scope.actualRequests} 次资源请求，仅 ${scope.verifiableCount} 条进入浏览器时序可核（可核范围 ${scope.verifiableRange}），` +
          `其余 ${scope.missedEntries} 条缺少时序证据。正式意见仅覆盖已确证的 ${scope.verifiableCount} 条，` +
          `接班人可据此继续处理；未覆盖部分待补齐证据后再复核。`,
        issuedAt,
        fullPass: false,
      },
    }
  }

  return {
    ok: true,
    message: '已延后到证据完整，本次不发放可领取意见。',
    opinion: {
      issued: false,
      claimable: false,
      scope: '',
      outcome: '延后，本次无意见',
      text: `实际发出 ${scope.actualRequests} 次资源请求，仅 ${scope.verifiableCount} 条可核（可核范围 ${scope.verifiableRange}）。` +
        '本次不发放正式意见；补齐缺失证据后另行复核。',
      issuedAt,
      fullPass: false,
    },
  }
}

export interface SupplementInput {
  actualRequests: string
  capturedEntries: string
  supplement: string
}

/** 校验补测输入：浏览器原访问不变，补测只记录新一次实际观察。 */
export function validateSupplement(run: ObservationRun, input: SupplementInput): string[] {
  const errors: string[] = []
  const actual = Number(input.actualRequests)
  const captured = Number(input.capturedEntries)
  if (!input.actualRequests.trim() || !Number.isInteger(actual) || actual <= 0) {
    errors.push('实际请求数必须为正整数')
  }
  if (!input.capturedEntries.trim() || !Number.isInteger(captured) || captured < 0) {
    errors.push('时序可查条目数必须为非负整数')
  }
  if (!errors.length && captured > actual) {
    errors.push('时序可查条目数不能超过实际请求数')
  }
  if (!errors.length && captured > run.bufferLimit) {
    errors.push(`时序可查条目数不能超过浏览器时序窗口上限 ${run.bufferLimit} 条`)
  }
  if (input.supplement.trim().length < 4) {
    errors.push('补测内容请至少填写4个字符')
  }
  return errors
}

export function runStatusFor(actualRequests: number, capturedEntries: number, bufferLimit: number): string {
  if (actualRequests <= capturedEntries && actualRequests > 0) return '已结束（证据完整）'
  if (capturedEntries >= bufferLimit) return '已结束（观察容量不足）'
  return '已结束（观察不完整）'
}
