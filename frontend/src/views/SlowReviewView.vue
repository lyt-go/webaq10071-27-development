<template>
  <section class="page review-page" :data-module="'slow'">
    <header class="page-head">
      <div>
        <h2>{{ detail ? `观察复核 #${detail.review.id}` : '慢资源观察复核' }}</h2>
        <p class="page-desc">
          核对浏览器时序容量、实际请求数与可核取证范围；不完整的观察不能获得完整通过。
        </p>
      </div>
      <div class="page-actions">
        <RouterLink class="btn" to="/slow">返回慢资源</RouterLink>
        <RouterLink v-if="detail" class="btn" to="/slow-reviews">复核列表</RouterLink>
        <RouterLink v-if="detail" class="btn" :to="`/threshold?candidate=${detail.review.candidateId ?? ''}`">阈值监控</RouterLink>
        <button class="btn" type="button" @click="resetAll">重置复核数据</button>
      </div>
    </header>

    <p v-if="message" class="tr-summary" data-testid="review-message" style="padding: 12px 16px; border-radius: 8px; margin-bottom: 12px;">
      {{ message }}
    </p>

    <!-- 列表 -->
    <template v-if="!detail">
      <div class="stat-row">
        <article class="stat-card">
          <span class="stat-label">复核总数</span>
          <strong class="stat-value">{{ items.length }}</strong>
        </article>
        <article class="stat-card">
          <span class="stat-label">可领取意见</span>
          <strong class="stat-value">{{ items.filter((item) => item.review.opinion.claimable).length }}</strong>
        </article>
        <article class="stat-card">
          <span class="stat-label">尚未发布</span>
          <strong class="stat-value">{{ items.filter((item) => item.review.decision === '待复核').length }}</strong>
        </article>
      </div>

      <div class="table-scroll">
        <table class="data-table" data-testid="review-list">
          <thead>
            <tr>
              <th>复核</th>
              <th>候选</th>
              <th>观察运行</th>
              <th>实际请求数</th>
              <th>可核范围</th>
              <th>交付方式</th>
              <th>意见</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.review.id" :data-testid="`review-row-${item.review.id}`">
              <td>#{{ item.review.id }}</td>
              <td>{{ item.review.candidateLabel }}</td>
              <td>#{{ item.review.runId }}</td>
              <td>{{ item.review.actualRequests }} 次</td>
              <td>{{ item.review.verifiableRange }}</td>
              <td>{{ item.review.decision }}</td>
              <td>{{ item.review.opinion.outcome }}</td>
              <td>
                <RouterLink class="link" :data-testid="`open-review-${item.review.id}`" :to="`/slow-reviews/${item.review.id}`">
                  查看复核
                </RouterLink>
              </td>
            </tr>
            <tr v-if="!items.length">
              <td colspan="8" class="empty-state">暂无复核。可在慢资源或阈值监控里发起一次检查。</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- 详情 -->
    <template v-else>
      <p class="status-legend">
        <span class="legend-item">运行 #{{ detail.review.runId }}</span>
        <span class="legend-item">候选：{{ detail.review.candidateLabel }}</span>
        <span class="legend-item">交付方式：{{ detail.review.decision }}</span>
        <span class="legend-item">意见：{{ detail.review.opinion.outcome }}</span>
      </p>

      <div class="review-pages">
        <!-- 页面一：最新运行 -->
        <article class="review-panel" data-testid="page-run">
          <h3>页面一 · 最新运行</h3>
          <p class="review-source">来源：运行记录</p>
          <dl class="dag-detail review-dl">
            <dt>运行编号</dt>
            <dd>#{{ detail.run?.id ?? '—' }}</dd>
            <dt>浏览器原访问</dt>
            <dd data-testid="review-browser-access">{{ detail.run?.browserAccess ?? '—' }}（只读，查看报告不会自动发起被遗漏资源的新请求）</dd>
            <dt>时序窗口上限</dt>
            <dd>
              {{ detail.run?.bufferLimit ?? '—' }} 条
              <span v-if="detail.scope?.capacityExhausted" class="warn-tag" data-testid="review-capacity-exhausted">已用尽</span>
            </dd>
            <dt>实际请求数</dt>
            <dd data-testid="review-actual-requests">{{ detail.run?.actualRequests ?? '—' }} 次</dd>
            <dt>时序可查条目</dt>
            <dd data-testid="review-captured-entries">{{ detail.run?.capturedEntries ?? '—' }} 条</dd>
            <dt>缺证请求</dt>
            <dd data-testid="review-missed-entries">{{ detail.run?.missedEntries ?? '—' }} 条</dd>
            <dt>可核取证范围</dt>
            <dd data-testid="review-verifiable-range">{{ detail.scope?.verifiableRange ?? '—' }}</dd>
            <dt>运行状态</dt>
            <dd>{{ detail.run?.status ?? '—' }}</dd>
          </dl>
          <p class="review-note">{{ detail.run?.note }}</p>
        </article>

        <!-- 页面二：旧缺证报告 -->
        <article class="review-panel" data-testid="page-report">
          <h3>页面二 · 旧缺证报告</h3>
          <p class="review-source">来源：缺证报告</p>
          <template v-if="detail.report">
            <dl class="dag-detail review-dl">
              <dt>报告名称</dt>
              <dd>{{ detail.report.label }}</dd>
              <dt>报告条目数</dt>
              <dd data-testid="review-report-count">{{ detail.report.reportCount }} 条</dd>
              <dt>报告时窗口上限</dt>
              <dd>{{ detail.report.bufferLimit }} 条</dd>
              <dt>报告时间</dt>
              <dd>{{ detail.report.reportedAt }}</dd>
              <dt>报告来源</dt>
              <dd>{{ detail.report.source }}</dd>
            </dl>
            <p class="review-note" data-testid="review-report-reason">{{ detail.report.reason }}</p>
          </template>
          <p v-else class="empty-state" data-testid="review-report-missing">
            本次复核没有关联旧缺证报告；不得用运行记录替代报告口径。
          </p>
        </article>
      </div>

      <!-- 两个来源交叉核对 -->
      <article class="review-panel" data-testid="review-cross-check">
        <h3>交叉核对（两个来源，不能互相替换）</h3>
        <table class="data-table">
          <thead>
            <tr><th>口径</th><th>数值</th><th>来源</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in detail.crossCheck?.rows ?? []" :key="row.label" :data-testid="`cross-${row.label}`">
              <td>{{ row.label }}</td>
              <td>{{ row.value }} {{ row.unit }}</td>
              <td>{{ row.source }}</td>
            </tr>
          </tbody>
        </table>
        <p class="review-note">{{ detail.crossCheck?.note }}</p>
      </article>

      <!-- 发布复核 -->
      <article class="review-panel" data-testid="publish-panel">
        <h3>发布复核</h3>
        <p class="review-note">
          当前可核范围 {{ detail.scope?.verifiableRange }}，缺口 {{ detail.scope?.missedEntries }} 条。
          未发布前不预选交付方式；整组发放与按可核范围交付只能选其一，或延后到证据完整。
        </p>
        <p v-if="detail.scope && !detail.scope.complete" class="error-text" data-testid="incomplete-warning">
          观察不完整：实际发出 {{ detail.scope.actualRequests }} 次请求，仅 {{ detail.scope.verifiableCount }} 条可核；
          不完整的观察不能获得完整通过，整组发放会被拒绝。
        </p>
        <div class="page-actions">
          <button
            class="btn primary"
            type="button"
            data-testid="publish-scope"
            :disabled="!!detail.review.publishedAt"
            @click="publish('按可核范围交付')"
          >
            按可核范围交付
          </button>
          <button
            class="btn"
            type="button"
            data-testid="publish-group"
            :disabled="!!detail.review.publishedAt"
            @click="publish('整组发放')"
          >
            整组发放
          </button>
          <button
            class="btn ghost"
            type="button"
            data-testid="publish-defer"
            :disabled="!!detail.review.publishedAt"
            @click="publish('延后至证据完整')"
          >
            延后至证据完整
          </button>
        </div>

        <div class="review-opinion" data-testid="review-opinion">
          <p><strong>本次意见：</strong><span data-testid="opinion-outcome">{{ detail.review.opinion.outcome }}</span></p>
          <p data-testid="opinion-text">{{ detail.review.opinion.text }}</p>
          <p>
            <strong>是否可领取：</strong>
            <span :data-testid="'opinion-claimable'" :class="detail.review.opinion.claimable ? 'pass-tag' : 'warn-tag'">
              {{ detail.review.opinion.claimable ? '可领取' : '无可领取意见' }}
            </span>
          </p>
          <p v-if="detail.review.opinion.issued"><strong>覆盖范围：</strong>{{ detail.review.opinion.scope }}</p>
          <p v-if="detail.review.opinion.issuedAt"><strong>发布时间：</strong>{{ detail.review.opinion.issuedAt }}</p>
        </div>
      </article>

      <!-- 补测 -->
      <article class="review-panel" data-testid="supplement-panel">
        <h3>补测（另做一次实际观察）</h3>
        <p class="review-note">
          浏览器原访问保持 <code>{{ detail.run?.browserAccess }}</code> 不变；补测只记录新一次观察，
          补测内容写入新一次复核，原复核与原报告保持可查。
        </p>
        <form class="filter-bar" @submit.prevent="submitSupplement">
          <label class="filter-item">
            <span>补测实际请求数</span>
            <input v-model="supplement.actualRequests" data-testid="supplement-actual" placeholder="例如 72" />
          </label>
          <label class="filter-item">
            <span>补测时序可查条目数</span>
            <input v-model="supplement.capturedEntries" data-testid="supplement-captured" placeholder="例如 20" />
          </label>
          <label class="filter-item">
            <span>补测内容</span>
            <input v-model="supplement.supplement" data-testid="supplement-note" placeholder="记录这次实际观察补看了什么" />
          </label>
          <button class="btn primary" data-testid="submit-supplement" type="submit">记录补测</button>
        </form>
      </article>

      <!-- 复核历史 -->
      <article class="review-panel" data-testid="review-history">
        <h3>复核链</h3>
        <ul class="review-history">
          <li v-for="item in detail.history" :key="item.id" :data-testid="`history-${item.id}`">
            <RouterLink class="link" :to="`/slow-reviews/${item.id}`">复核 #{{ item.id }}</RouterLink>
            · 运行 #{{ item.runId }}
            · 可核 {{ item.verifiableRange }}
            · {{ item.decision }}
            · {{ item.opinion.outcome }}
            <span v-if="item.supplementNote"> · 补测：{{ item.supplementNote }}</span>
          </li>
        </ul>
      </article>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import {
  listReviews,
  loadReview,
  publishReview,
  resetReviewsModule,
  supplementReview,
  type ReviewDetail,
  type ReviewListItem,
} from '@/api/local-service'
import type { PublishDecision } from '@/data/review-types'

const props = defineProps<{ reviewId?: string }>()
const route = useRoute()
const router = useRouter()

const items = ref<ReviewListItem[]>([])
const detail = ref<ReviewDetail | null>(null)
const message = ref('')
const supplement = ref({ actualRequests: '', capturedEntries: '', supplement: '' })

const activeId = computed(() => {
  const raw = props.reviewId ?? route.params.reviewId
  const id = Number(Array.isArray(raw) ? raw[0] : raw)
  return Number.isInteger(id) && id > 0 ? id : null
})

function refresh() {
  if (activeId.value) {
    detail.value = loadReview(activeId.value)
    items.value = []
    if (!detail.value) message.value = `没有找到编号为 ${activeId.value} 的复核`
  } else {
    detail.value = null
    items.value = listReviews()
  }
}

function publish(decision: PublishDecision) {
  if (!detail.value) return
  const result = publishReview(detail.value.review.id, decision)
  message.value = result.message
  refresh()
}

function submitSupplement() {
  if (!detail.value) return
  const result = supplementReview(detail.value.review.id, { ...supplement.value })
  message.value = result.message
  refresh()
  if (result.ok && result.review) {
    supplement.value = { actualRequests: '', capturedEntries: '', supplement: '' }
    void router.push(`/slow-reviews/${result.review.id}`)
  }
}

function resetAll() {
  if (confirm('确定要重置复核与观察运行数据为初始示例吗？')) {
    resetReviewsModule()
    message.value = '复核数据已重置'
    refresh()
  }
}

watch(() => [props.reviewId, route.params.reviewId], refresh)
onMounted(refresh)
</script>
