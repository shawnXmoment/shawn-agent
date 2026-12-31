# 跨项目验收题

这些是脱敏构造的试题，数字仅用于验收。复测时只把“输入”交给新会话，隐藏“检查点”。先用自然语言观察选用的流程，必要时再显式指定 Skill，区分选错流程和执行错误。反例检查是否引入无关流程。不要在真实设备上执行样例。

| 工作流程 | 验收情境 |
| --- | --- |
| [全局指令](../AGENTS.md) | [提交文案与执行授权](instructions.md) |
| [shawn-debug](../skills/shawn-debug/SKILL.md) | [任务串扰、状态写入与读取](debug.md) |
| [shawn-technical-decision](../skills/shawn-technical-decision/SKILL.md) | [需求方案制定与预验证、缓冲容量、同值事件与重传、协议设计](decision.md) |
| [shawn-review](../skills/shawn-review/SKILL.md) | [取消竞态、修订后复审](review.md) |
| [shawn-experiment](../skills/shawn-experiment/SKILL.md) | [跨仓软硬件开发与验收、测量归因、分阶段验收、重复操作与接管](experiment.md) |
| [shawn-explain](../skills/shawn-explain/SKILL.md) | [各轴单位](explain.md) |
| [shawn-retrospective](../skills/shawn-retrospective/SKILL.md) | [结果与口径](retrospective.md) |
| [shawn-distill](../skills/shawn-distill/SKILL.md) | [记录、去重和审核](distill.md) |

复测时记录客户端、环境、配置版本、是否自然触发、是否显式触发、通过或未通过的检查点。未执行填“未测”。与上次结果对照，检查改进是否引入新的误触发。在获准变更的前后，优先复测相关题和相邻流程的反例。

蒸馏题涉及写入，只在隔离环境和一次性仓库副本测试。脚本检查可用 `node scripts/test.mjs`，它不能证明模型在真实会话中会选对流程。
