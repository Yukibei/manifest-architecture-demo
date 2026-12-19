import { createRouter, createWebHistory } from 'vue-router'
import DemoPageA from './pages/DemoPageA.vue'
import DemoPageB from './pages/DemoPageB.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/demo-a' },
    { path: '/demo-a', component: DemoPageA, meta: { title: 'Image Search Demo' } },
    { path: '/demo-b', component: DemoPageB, meta: { title: 'Form Generator Demo' } }
  ]
})
