<script setup>
/**
 * Demo Page A — Image Search
 *
 * 演示一个完整的 manifest 自描述页面：
 * - 用户上传图片
 * - 点击"开始搜索"按钮触发处理
 * - 显示搜索结果
 *
 * AI Agent 通过 manifest 可以：
 * 1. 自动加载演示图片（loadBuiltinAsset）
 * 2. 高亮上传区域（highlight）
 * 3. 点击搜索按钮（triggerButton）
 * 4. 读取搜索结果（readResultSummary）
 */
import { ref, computed } from 'vue'
import { createPageManifest } from '../manifest/createPageManifest.js'
import { usePageAgent } from '../manifest/usePageAgent.js'

// ── 页面状态 ──
const uploadedFile = ref(null)
const searching = ref(false)
const searchResult = ref(null)

// ── manifest 自描述声明 ──
const manifest = createPageManifest({
  pageKey: 'image-search',
  route: '/demo-a',
  title: 'Image Search',
  description: '图片搜索功能：上传图片 → 检索相似图片 → 返回 Top-K 结果',
  intentTags: ['image search', 'search image', '搜索图片', '图搜', '相似图片'],
  elements: {
    'upload-zone': { role: 'upload', label: '上传区域' },
    'search-btn': { role: 'button', label: '搜索按钮' },
    'result-area': { role: 'result', label: '结果区域' }
  },
  capabilities: {
    upload: true,
    buttons: ['search-btn'],
    results: ['top-k-similar']
  },
  inputSchema: { required: ['image'], optional: ['top-k'] },
  outputSchema: { fields: ['similarPlayers', 'confidence'] },
  scripts: [
    {
      key: 'image-search-demo',
      goal: '演示完整的图片搜索流程',
      triggers: [['搜索', '图片'], 'demo search', 'image search'],
      steps: [
        { action: 'highlight', payload: { elementKey: 'upload-zone' } },
        { action: 'loadBuiltinAsset', payload: { assetKey: 'sample-player' } },
        { action: 'triggerButton', payload: { buttonKey: 'search-btn' } },
        { action: 'readResultSummary', payload: {} }
      ]
    }
  ],
  interpretResult: (data) => {
    if (!data) return '无搜索结果'
    return `找到 ${data.similarPlayers?.length || 0} 个相似结果，置信度 ${(data.confidence * 100).toFixed(1)}%`
  },
  riskLevel: 'low'
})

// ── 页面操作回调（提供给 manifest）──
const { rootRef } = usePageAgent(manifest, {
  getResultSummary: () => searchResult.value,

  getResultEvidence: () => searchResult.value
    ? { result: searchResult.value, file: uploadedFile.value?.name }
    : null,

  onUpload: async (file) => {
    uploadedFile.value = file
    searchResult.value = null
  },

  onLoadAsset: async (file, assetKey) => {
    uploadedFile.value = file
    searchResult.value = null
  },

  onTriggerButton: async (buttonKey) => {
    if (buttonKey === 'search-btn') {
      await performSearch()
    }
  },

  onReset: async () => {
    uploadedFile.value = null
    searchResult.value = null
  },

  isReady: () => !searching.value
})

// ── 业务逻辑 ──
function handleFileChange(e) {
  const file = e.target.files?.[0]
  if (file) {
    uploadedFile.value = file
    searchResult.value = null
  }
}

async function performSearch() {
  if (!uploadedFile.value) {
    alert('请先上传图片')
    return
  }
  searching.value = true
  // 模拟搜索 1.2s
  await new Promise(r => setTimeout(r, 1200))
  searchResult.value = {
    similarPlayers: [
      { id: 'P-0042', score: 0.94 },
      { id: 'P-0156', score: 0.89 },
      { id: 'P-0237', score: 0.82 }
    ],
    confidence: 0.94,
    timestamp: Date.now()
  }
  searching.value = false
}

const summary = computed(() => {
  if (!searchResult.value) return null
  return manifest.interpretResult(searchResult.value)
})
</script>

<template>
  <div ref="rootRef">
    <h2 class="section-title">📷 Image Search Demo</h2>
    <p style="color: #64748b; margin-bottom: 1.5rem;">
      上传图片或加载演示素材，搜索相似图片。试试在右侧 Agent Console 输入「搜索图片」自动执行整个流程。
    </p>

    <div class="section">
      <label
        data-agent-key="upload-zone"
        class="upload-zone"
        :class="{ 'has-file': uploadedFile }"
      >
        <input type="file" accept="image/*" @change="handleFileChange" hidden />
        <div v-if="!uploadedFile">
          <div style="font-size: 2.5rem;">📷</div>
          <div style="margin-top: 0.5rem;">点击或拖入图片</div>
          <div style="font-size: 0.75rem; color: #94a3b8; margin-top: 0.25rem;">
            data-agent-key="upload-zone"
          </div>
        </div>
        <div v-else>
          <div style="font-size: 2.5rem;">✅</div>
          <div style="margin-top: 0.5rem;">{{ uploadedFile.name }}</div>
          <div style="font-size: 0.75rem; color: #64748b;">
            {{ Math.round(uploadedFile.size / 1024) }} KB
          </div>
        </div>
      </label>
    </div>

    <div class="section">
      <button
        data-agent-key="search-btn"
        class="btn-primary"
        :disabled="!uploadedFile || searching"
        @click="performSearch"
      >
        {{ searching ? '🔄 Searching...' : '🔍 Start Search' }}
      </button>
      <span style="margin-left: 1rem; font-size: 0.75rem; color: #94a3b8;">
        data-agent-key="search-btn"
      </span>
    </div>

    <div class="section" data-agent-key="result-area">
      <h3 style="font-size: 1rem; margin-bottom: 0.75rem;">📊 Result</h3>
      <div v-if="!searchResult" style="color: #94a3b8; font-size: 0.875rem;">
        等待搜索...
      </div>
      <div v-else class="result-card">
        <div style="font-weight: 600; margin-bottom: 0.5rem;">{{ summary }}</div>
        <pre>{{ JSON.stringify(searchResult, null, 2) }}</pre>
      </div>
    </div>

    <div style="margin-top: 2rem; padding: 1rem; background: #fef3c7; border-radius: 8px; font-size: 0.8125rem;">
      <strong>💡 这个页面如何被 AI Agent 操控：</strong><br />
      此页面在 mount 时通过 <code>usePageAgent(manifest, handlers)</code> 自动注册到全局 manifest 注册表。
      AI Agent 通过 manifest 中声明的 9 种标准 action（高亮 / 上传 / 触发 / 读取等）即可远程操作页面，
      <strong>无需为本页面单独编写 adapter</strong>。
    </div>
  </div>
</template>
