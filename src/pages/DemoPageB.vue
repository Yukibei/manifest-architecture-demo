<script setup>
/**
 * Demo Page B — Form Generator
 *
 * 演示带表单字段的 manifest 页面，AI Agent 可：
 * 1. 设置表单字段值（setFormValue）
 * 2. 触发提交按钮（triggerButton）
 * 3. 读取生成结果（readResultSummary）
 */
import { ref, computed } from 'vue'
import { createPageManifest } from '../manifest/createPageManifest.js'
import { usePageAgent } from '../manifest/usePageAgent.js'

const formData = ref({
  topic: '',
  style: 'professional',
  length: 'medium'
})
const generating = ref(false)
const generatedContent = ref(null)

const manifest = createPageManifest({
  pageKey: 'form-generator',
  route: '/demo-b',
  title: 'Form Generator',
  description: '基于表单参数生成内容，演示 setFormValue + triggerButton 双 action 配合',
  intentTags: ['generate', 'create', '生成', '生成报告', '创建', 'form'],
  elements: {
    'topic-input': { role: 'input', label: '主题输入' },
    'style-select': { role: 'select', label: '风格选择' },
    'length-select': { role: 'select', label: '长度选择' },
    'generate-btn': { role: 'button', label: '生成按钮' }
  },
  capabilities: {
    forms: ['topic-input', 'style-select', 'length-select'],
    buttons: ['generate-btn']
  },
  inputSchema: { required: ['topic'], optional: ['style', 'length'] },
  outputSchema: { fields: ['content', 'wordCount'] },
  scripts: [
    {
      key: 'auto-generate-report',
      goal: '自动填表并生成一份示例报告',
      triggers: [['生成', '报告'], 'generate report', 'create report'],
      steps: [
        { action: 'setFormValue', payload: { fieldKey: 'topic-input', value: 'Manifest Architecture Design' } },
        { action: 'setFormValue', payload: { fieldKey: 'style-select', value: 'professional' } },
        { action: 'setFormValue', payload: { fieldKey: 'length-select', value: 'long' } },
        { action: 'triggerButton', payload: { buttonKey: 'generate-btn' } },
        { action: 'readResultSummary', payload: {} }
      ]
    }
  ],
  interpretResult: (data) => {
    if (!data) return '无生成结果'
    return `已生成 ${data.wordCount} 字 (${data.style} 风格)`
  },
  riskLevel: 'low'
})

const { rootRef } = usePageAgent(manifest, {
  getResultSummary: () => generatedContent.value,

  onSetField: async (fieldKey, value) => {
    if (fieldKey === 'topic-input') formData.value.topic = value
    if (fieldKey === 'style-select') formData.value.style = value
    if (fieldKey === 'length-select') formData.value.length = value
  },

  onTriggerButton: async (buttonKey) => {
    if (buttonKey === 'generate-btn') {
      await generateContent()
    }
  },

  onReset: async () => {
    formData.value = { topic: '', style: 'professional', length: 'medium' }
    generatedContent.value = null
  },

  isReady: () => !generating.value
})

async function generateContent() {
  if (!formData.value.topic) {
    alert('请填写主题')
    return
  }
  generating.value = true
  await new Promise(r => setTimeout(r, 800))

  const lengthMap = { short: 80, medium: 240, long: 720 }
  const wordCount = lengthMap[formData.value.length]
  generatedContent.value = {
    title: formData.value.topic,
    content: `[${formData.value.style.toUpperCase()}] ${formData.value.topic}\n\n` +
      `This is a mock generated content of ${wordCount} words. ` +
      `In real applications, this would be replaced by an LLM API call. `.repeat(Math.floor(wordCount / 30)),
    style: formData.value.style,
    wordCount,
    generatedAt: new Date().toISOString()
  }
  generating.value = false
}

const summary = computed(() => {
  if (!generatedContent.value) return null
  return manifest.interpretResult(generatedContent.value)
})
</script>

<template>
  <div ref="rootRef">
    <h2 class="section-title">📝 Form Generator Demo</h2>
    <p style="color: #64748b; margin-bottom: 1.5rem;">
      填写表单 → 生成内容。试试在右侧 Agent Console 输入「生成报告」让 AI 自动完成整个流程。
    </p>

    <div class="section">
      <div class="field-row">
        <label>Topic *</label>
        <input
          data-agent-key="topic-input"
          v-model="formData.topic"
          placeholder="e.g. Manifest Architecture Design"
        />
      </div>
      <div class="field-row">
        <label>Style</label>
        <select data-agent-key="style-select" v-model="formData.style">
          <option value="professional">Professional</option>
          <option value="casual">Casual</option>
          <option value="academic">Academic</option>
        </select>
      </div>
      <div class="field-row">
        <label>Length</label>
        <select data-agent-key="length-select" v-model="formData.length">
          <option value="short">Short (~80 words)</option>
          <option value="medium">Medium (~240 words)</option>
          <option value="long">Long (~720 words)</option>
        </select>
      </div>
    </div>

    <div class="section">
      <button
        data-agent-key="generate-btn"
        class="btn-primary"
        :disabled="!formData.topic || generating"
        @click="generateContent"
      >
        {{ generating ? '🔄 Generating...' : '✨ Generate' }}
      </button>
    </div>

    <div class="section">
      <h3 style="font-size: 1rem; margin-bottom: 0.75rem;">📄 Generated Content</h3>
      <div v-if="!generatedContent" style="color: #94a3b8; font-size: 0.875rem;">
        等待生成...
      </div>
      <div v-else class="result-card">
        <div style="font-weight: 600; margin-bottom: 0.5rem;">{{ summary }}</div>
        <pre>{{ generatedContent.content }}</pre>
      </div>
    </div>

    <div style="margin-top: 2rem; padding: 1rem; background: #dbeafe; border-radius: 8px; font-size: 0.8125rem;">
      <strong>🧠 Pipeline Chain 类比：</strong><br />
      在 Hoop Pupil 生产环境，多个 manifest 页面可被串联成跨页面流水线，
      例如「识别球员 → 球探对标 → 生成报告 → 分享社区」(4 阶段 16 步)。
      此 demo 仅展示单页 manifest 调度，但<strong>架构能力是相同的</strong>。
    </div>
  </div>
</template>
