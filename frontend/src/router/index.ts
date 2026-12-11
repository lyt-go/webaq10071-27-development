import { createRouter, createWebHistory } from 'vue-router'

import Overview from '@/views/Overview.vue'
import SlowReviewView from '@/views/SlowReviewView.vue'
import WorkbenchView from '@/views/WorkbenchView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'overview', component: Overview },
    { path: '/slow-reviews', name: 'slow-reviews', component: SlowReviewView, props: true },
    { path: '/slow-reviews/:reviewId', name: 'slow-review', component: SlowReviewView, props: true },
    { path: '/:moduleKey', name: 'module', component: WorkbenchView, props: true },
  ],
})

export default router
