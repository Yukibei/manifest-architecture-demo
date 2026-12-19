# Manifest Architecture Demo

从[智瞳篮途（Hoop Pupil）](https://github.com/Yukibei/HoopPupil)抽出的 Vue 页面调度示例。通过图片搜索和表单生成两个页面，观察一句输入如何匹配页面能力、触发动作并读取结果。

## 运行示例

在安装了 Node.js 和 npm 的环境中执行以下命令。

~~~bash
git clone https://github.com/Yukibei/manifest-architecture-demo.git
cd manifest-architecture-demo
npm ci
npm run dev
~~~

打开 [本地演示](http://localhost:3000)，在右侧输入「搜索图片」或「生成报告」，对照日志查看命中的能力和动作。示例使用本地意图匹配，演示结果不代表真实模型推理。

## 从输入到结果

~~~mermaid
flowchart LR
    Page[页面挂载] --> Registry[注册页面能力]
    Input[用户输入] --> Match[匹配意图与脚本]
    Registry --> Match
    Match --> Adapter[通用适配器]
    Adapter --> Handler[页面处理函数]
    Handler --> Result[结果摘要]
~~~

| 阅读顺序 | 关注点 |
| --- | --- |
| [图片搜索](src/pages/DemoPageA.vue) 与 [表单生成](src/pages/DemoPageB.vue) | 比较两个页面各自声明的元素、动作和处理函数 |
| [页面注册](src/manifest/usePageAgent.js) | 页面生命周期如何影响可用能力 |
| [注册表](src/manifest/manifestRegistry.js) | 输入如何匹配能力和脚本 |
| [调度入口](src/App.vue) 与 [通用适配器](src/adapters/universalAdapter.js) | 如何把动作分派给当前页面 |
| [等待条件](src/core/waitForPageCondition.js) | 页面异步渲染时如何等待目标就绪 |

## 与智瞳篮途的关系

主项目在管理 Web 的 [ai-agent 组件目录](https://github.com/Yukibei/HoopPupil/tree/main/ballshow-front/BallShow/src/components/ai-agent) 下实现页面能力注册与动作适配。此示例可独立运行，无需篮球业务数据库、模型权重或外部 API 密钥。

[设计说明](DESIGN.md) · [MIT 许可](LICENSE)
