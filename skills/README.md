# 个人工程工作流程

项目文件继续管理本项目的接口、审批和归档要求。这里仅维护跨项目可复用的判断方法。六项工程流程均可独立使用。持续蒸馏另需能访问个人仓库，登记候选时使用 Node.js。日常直接描述问题即可。想明确指定时，Codex 可输入 `$shawn-debug`，Claude Code 可输入 `/shawn-debug`。

| 当前要回答的问题 | 优先使用 | 应得到什么 |
| --- | --- | --- |
| 哪一步开始与预期不同 | [shawn-debug](shawn-debug/SKILL.md) | 同一次执行的证据、最早分歧、能排除其他解释的检查 |
| 新需求如何选定技术方案 | [shawn-technical-decision](shawn-technical-decision/SKILL.md#需求方案制定与预验证) | 开源先例、候选方案、关键假设的验证数据与选型依据 |
| 应该在哪一层解决，投入是否值得 | [shawn-technical-decision](shawn-technical-decision/SKILL.md) | 约束、量化比较、推荐、改变推荐的条件 |
| 协议需要哪些机制 | [shawn-technical-decision](shawn-technical-decision/SKILL.md) | 当前项目需要的保障、可省的设计和简明风险清单 |
| 这个改动或 review 意见成立吗 | [shawn-review](shawn-review/SKILL.md) | 可达的触发路径、影响、责任归属、最小修正和回归场景 |
| 跨仓软硬件需求如何分段开发、联调和交付 | [shawn-experiment](shawn-experiment/SKILL.md#跨仓软硬件开发与验收) | 版本基线、分层验证、人工配合步骤与最终配套版本的复验结果 |
| 怎样区分原因或证明达标 | [shawn-experiment](shawn-experiment/SKILL.md) | 测量链、对照、指标、判据与无法辨识的量 |
| 如何反复操作设备或界面 | [shawn-experiment](shawn-experiment/SKILL.md) | 可单独执行的步骤、报错处理和人工接管后的恢复条件 |
| 为什么这样运行或算出这个值 | [shawn-explain](shawn-explain/SKILL.md) | 可手算的例子、关键关系和实际实现之间的对应 |
| 这段时间交付了什么，如何向他人交接 | [shawn-retrospective](shawn-retrospective/SKILL.md) | 有证据的结果、未完成项、取舍和下一步 |
| 如何让后续 Agent 延续已确认的做法 | [shawn-distill](shawn-distill/SKILL.md) | 脱敏候选、增量覆盖、供审核的最小改动与验收方法 |

## 如何与现有工作方式配合

- 工程评审中对契约、生命周期、回滚和真实触发条件的检查，分别放到技术决策、故障定位和代码审查里。
- 研发管理中对结果、基线、关键假设、投入和责任的判断，分别放到实验设计、技术决策和复盘里。
- 把个人联调经验补进上述流程，包括跨时钟关联、指令与实测的区分、观测干扰、物理约束和精度解读。工程讲解独立成项，避免每次排障都输出完整教学材料。
- 同一问题按预期交付物选流程。先定位一次异常，再设计新实验时，可以衔接两项，沿用同一份证据。项目已指定的评审流程和报告格式优先。不会自动引入项目内的组织角色、代码提交动作或多 Agent 协议。

## 验收

七项流程的正例、反例和检查点统一维护在[跨项目验收题](../evaluations/README.md)。
