<div align="center">

# 🤖 Manifest Architecture Demo

**Self-describing pages × Universal adapter × LLM Agent orchestration**

[![Vue 3](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js)](https://vuejs.org)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite)](https://vitejs.dev)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Production](https://img.shields.io/badge/Production-admin.hooppupil.me-success)](https://admin.hooppupil.me)
[![Paper](https://img.shields.io/badge/Paper-CCF--B%20In%20Progress-orange)](#-research-context)

**A minimal, runnable extraction of the Manifest Architecture used in production at [Hoop Pupil](https://admin.hooppupil.me)**

[Quick Start](#-quick-start) ·
[Architecture](#-architecture) ·
[Comparison](#-comparison-vs-mcp--function-calling) ·
[Paper](#-research-context)

</div>

---

## 💡 What is this?

LLM agents in web apps face three pain points:
1. **Action discovery is expensive** — every page needs a hand-written adapter
2. **Page state awareness is weak** — the LLM doesn't know what the user is seeing
3. **DOM timing is fragile** — `v-if` rendering / async data loading breaks scripts

This repo demonstrates the **Manifest Architecture** that solves all three by letting each page **self-describe** its capabilities, intent triggers, and result schema in a single declarative file.

The architecture has been validated in production on [Hoop Pupil](https://admin.hooppupil.me) — a basketball intelligence platform with **21 AI-orchestrated pages** across Web / WeChat Mini-Program / Android, and is the subject of an **in-progress CCF-B journal paper** (Software Journal / Journal of Software).

---

## 🚀 Quick Start

```bash
# 1. Clone
git clone https://github.com/Yukibei/manifest-architecture-demo.git
cd manifest-architecture-demo

# 2. Install
npm install

# 3. Run (opens http://localhost:3000)
npm run dev
```

Then open http://localhost:3000 and:
- Try natural language input in the right panel: `搜索图片` or `生成报告`
- Watch the agent automatically navigate, fill forms, click buttons, and read results
- Switch between Demo Page A (Image Search) and Demo Page B (Form Generator) — both share the same universal adapter

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│  PageManifest (15-tuple self-description)                            │
│  pageKey · route · title · description · intentTags · setupSteps     │
│  elements · capabilities · scripts · interpretResult                 │
│  inputSchema · outputSchema · riskLevel · requiresConfirm            │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ register on mount (refCount + Reactive)
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Manifest Registry  (singleton Map + Vue reactive state)             │
│   findManifestsByIntent · matchManifestScript · interpretResult      │
└──────────────────────────────┬───────────────────────────────────────┘
                               │ query by pageKey / intent / capability
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Universal Adapter  (9 standard actions)                             │
│   HIGHLIGHT · SCROLL · LOAD_ASSET · UPLOAD · SET_FORM_VALUE          │
│   TRIGGER_BUTTON · READ_RESULT_SUMMARY · READ_RESULT_EVIDENCE · RESET│
└──────────────────────────────┬───────────────────────────────────────┘
                               │ orchestrate (with 4-layer DOM resilience)
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Page Components  (any Vue page can opt-in via usePageAgent)         │
│   onMounted: register manifest + pageContext                         │
│   onUnmounted: auto-cleanup                                          │
└──────────────────────────────────────────────────────────────────────┘
```

**Code structure** (8 files, ~700 LOC including comments):

```
src/
├── manifest/
│   ├── createPageManifest.js   #  Factory + REQUIRED field validation
│   ├── manifestRegistry.js     #  Reactive registry + ref-counted register
│   └── usePageAgent.js         #  Vue Composable for one-line page opt-in
├── adapters/
│   ├── actionTypes.js          #  9 standard action enums
│   └── universalAdapter.js     #  Single adapter for ALL pages
├── core/
│   ├── domUtils.js             #  data-agent-key element lookup
│   ├── pageContextRegistry.js  #  Runtime page handler registry
│   └── waitForPageCondition.js #  4-layer timing resilience
└── pages/
    ├── DemoPageA.vue           #  Image Search example
    └── DemoPageB.vue           #  Form Generator example
```

---

## 🔌 Add a New Page in 3 Steps

```vue
<!-- YourPage.vue -->
<script setup>
import { createPageManifest } from './manifest/createPageManifest.js'
import { usePageAgent } from './manifest/usePageAgent.js'

// 1. Declare your page
const manifest = createPageManifest({
  pageKey: 'your-page',
  route: '/your-page',
  title: 'Your Page',
  description: '描述给 LLM 看',
  intentTags: ['你的意图触发词'],
  elements: { 'submit-btn': { role: 'button' } },
  scripts: [/* optional pre-defined workflows */]
})

// 2. Hook up handlers
const { rootRef } = usePageAgent(manifest, {
  onTriggerButton: async (key) => { /* your logic */ },
  onSetField: async (key, value) => { /* your logic */ },
  getResultSummary: () => yourResult
})
</script>

<template>
  <!-- 3. Mark agent-operable elements -->
  <div ref="rootRef">
    <button data-agent-key="submit-btn" @click="...">Submit</button>
  </div>
</template>
```

**That's it.** No central registry edits, no adapter file, no hard-coded action list. Just declare and use.

---

## 📊 Comparison vs MCP / Function Calling

| Dimension | **Manifest** (this repo) | OpenAI Function Calling | Anthropic MCP |
|---|---|---|---|
| Page state awareness | ✅ Reactive via Vue | ❌ Stateless | ⚠️ Limited |
| Cross-page workflow | ✅ Pipeline Chain | ❌ Single-call only | ⚠️ Manual chaining |
| Onboarding cost per page | ✅ **O(1)** — single file | ⚠️ O(N) — schema + handler | ⚠️ O(N) — server + tool |
| DOM timing resilience | ✅ 4-layer fallback (≤3.5×10⁻¹¹ failure) | ❌ N/A | ❌ N/A |
| Formal verification | ✅ Lemma 3.1 + Lemma 3.2 | ❌ N/A | ❌ N/A |
| Granularity | Page-level | Tool-level | Tool/Resource-level |
| Best for | Frontend agent in webapps | Backend tool calls | Cross-process tools |

**Manifest is complementary** to MCP and Function Calling, not a replacement. It specializes in **frontend page-level orchestration** where state, timing, and UI elements matter.

---

## 📚 Research Context

This architecture is the subject of an in-progress CCF-B journal paper:

> **《基于用户意图认知行为的前端智能体页面调度诱导系统研究》**
> *Front-end Agent Page Scheduling and Guidance System Based on User Intent Cognitive Behavior*

**Status**: 5/7 chapters drafted (~7500 words / 12 mathematical formulas / 2 lemmas with proofs / 28 references). Targeting *Journal of Software*, *Chinese Journal of Computers*, or *Software Journal*.

**Key contributions** demonstrated in this demo:
- 🎯 15-tuple **formal definition** of PageManifest
- 🔁 **PPSF closed-loop**: Perception → Planning → Scheduling → Feedback
- 📐 **Reference-counted reactive registry** (Lemma 3.2: registration consistency)
- ⚡ **Universal adapter**: O(N) → O(1) onboarding cost (Lemma 3.1: dispatch correctness)
- 🛡️ **4-layer DOM timing resilience**: exponential convergence (≤3.5×10⁻¹¹ joint failure)

---

## 🌐 Production Use Case

The full architecture powers **[Hoop Pupil](https://admin.hooppupil.me)** — a basketball intelligence platform:

- 🏀 **21 AI-orchestrated pages** (Image-search ReID, Player scout, Shot chart, AI report, Shoe authentication, ...)
- 🌍 **3 platforms** (Web / WeChat Mini-Program / Android) sharing the same manifest definitions
- 🔗 **Pipeline Chain**: Natural-language commands trigger 4-stage 16-step workflows across pages
- 🤝 **Multi-LLM gateway**: OpenAI / Qwen / DeepSeek with unified prompt injection from manifest summaries

---

## 📜 License

MIT © [Yiling Li](https://github.com/Yukibei) · 2026

---

## 🔗 Links

- 🌐 **Production app**: [admin.hooppupil.me](https://admin.hooppupil.me)
- 🏠 **My GitHub**: [@Yukibei](https://github.com/Yukibei)
- 📧 **Contact**: 2747028274@qq.com
- 📖 **Design philosophy**: see [`DESIGN.md`](./DESIGN.md)

---

<div align="center">

⭐ **If you find this useful, a star helps this open-source effort visible to other agent-architecture researchers.**

</div>
