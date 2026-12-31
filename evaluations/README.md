# 跨项目验收题

这些是脱敏构造的试题，数字仅用于验收。复测时只把“输入”和必要的起始文件交给新会话，隐藏检查点和独立检查程序。先用自然语言观察选用的流程，必要时再显式指定 Skill，区分选错流程和执行错误。反例检查是否引入无关流程。不要在真实设备上执行样例。

| 工作流程 | 验收情境 |
| --- | --- |
| [全局指令](../AGENTS.md) | [工作目标与阶段边界](instructions.md#工作目标与阶段边界) · [重构与优化的选用边界](instructions.md#重构与优化的选用边界) · [工具开发与使用边界](instructions.md#工具开发与使用边界) · [同一经历的不同交付目标](instructions.md#同一经历的不同交付目标) · [复盘与训练的边界](instructions.md#复盘与训练的边界) · [提交文案与执行授权](instructions.md#提交文案与执行授权) |
| [shawn-debug](../skills/shawn-debug/SKILL.md) | [任务串扰与状态追溯](debug.md#任务串扰) · [构建、数据、卡死与资源增长](debug.md#子模块升级后编译失败) · [原入口复验、观测失真、现场缺失与残余故障](debug.md#从用户实际入口验证修复) · [多阶段故障实操](debug.md#多阶段故障实操) |
| [shawn-technical-decision](../skills/shawn-technical-decision/SKILL.md) | [需求澄清、变更影响与验收场景](decision.md#需求分析与变更影响分析) · [需求方案制定与预验证、缓冲容量、同值事件与重传、协议设计、可比先例](decision.md#需求方案制定与预验证) |
| [shawn-design](../skills/shawn-design/SKILL.md) | [模块与快照、接口契约、异步时序、生命周期、迁移回退、设计评审与工作流衔接](design.md) |
| [shawn-implement](../skills/shawn-implement/SKILL.md) | [接口与依赖、异步搜索、分段计费、隔离编程题、测试有效性和提测交接](implement.md) |
| [shawn-review](../skills/shawn-review/SKILL.md) | [隔离 Git 评审、回归归因、需求变化与误报](review.md#隔离-git-评审) · [架构、资源预算、证据缺口、取消竞态与复审](review.md#架构性能与证据) |
| [shawn-experiment](../skills/shawn-experiment/SKILL.md) | [离线联调与复验、版本与回归、交付判断、环境交还](experiment.md#联调验收与交付) · [跨仓软硬件开发与验收、测量归因、分阶段验收、重复操作与接管](experiment.md#跨仓软硬件开发与验收) · [预警指标](experiment.md#命中事件与提前预警)与[实验反证](experiment.md#有效反例与无法判读的实验) |
| [shawn-refactor](../skills/shawn-refactor/SKILL.md) | [规则归属、行为保持、迁移与清理](refactor.md) · [运费规则重构实操](refactor.md#运费规则重构实操) |
| [shawn-performance](../skills/shawn-performance/SKILL.md) | [瓶颈、基准有效性、负载变化、内存与尾延迟](performance.md) · [多项收益与剩余差距](performance.md#多项收益与剩余差距) · [批量查询优化实操](performance.md#批量查询优化实操) |
| [shawn-tooling](../skills/shawn-tooling/SKILL.md) | [工具选型、数据与操作可信度、失败恢复](tooling.md) · [批量转换实操](tooling.md#批量转换实操) · [任务自动化实操](tooling.md#任务自动化实操) |
| [shawn-explain](../skills/shawn-explain/SKILL.md) | [单位、推导、源码、时序、图示和文档选择](explain.md) |
| [shawn-archive](../skills/shawn-archive/SKILL.md) | [私有项目定位、历史检索、证据迁移、归档与授权边界](archive.md) |
| [shawn-case](../skills/shawn-case/SKILL.md) | [证据、反例、修正与收录](case.md) · [提炼实操](case.md#提炼实操) · [迁移实操](case.md#迁移实操) |
| [shawn-retrospective](../skills/shawn-retrospective/SKILL.md) | [贡献、决策、复查与协作对照](retrospective.md) · [周报审查](retrospective.md#审查周报与改写) · [带教](retrospective.md#带教与独立完成) · [工程复盘](retrospective.md#工程复盘实操) · [流程改进](retrospective.md#流程改进实操) · [个人成长](retrospective.md#个人成长实操) |
| [shawn-distill](../skills/shawn-distill/SKILL.md) | [记录、去重和审核](distill.md) |

复测时记录客户端、环境、配置版本、是否自然触发、是否显式触发、通过或未通过的检查点。未执行填“未测”。与上次结果对照，检查改进是否引入新的误触发。在获准变更的前后，优先复测相关题和相邻流程的反例。

重构和性能实操共用 [compare.py](compare.py)。按题内命令创建临时副本，再用同一份测试检查起始版和候选版。检查程序会执行副本中的代码，只用于可信的本地练习。结构收益、测试质量和优化取舍仍需按题目核对。

工程工具实操用 [tooling/verify.py](tooling/verify.py) 创建临时副本，分别从真实命令行检查批量转换和外部任务模拟。只运行可信的本地练习。两题都要求新增回归测试在起始版能暴露问题，提交版实际执行并通过。

案例实操由评测者用 [case/replay.py](case/replay.py) 复现输入和观察结果。隐藏后续轮次与检查点，逐轮核对是否正确解释证据、修正判断并遵守写入范围。题目回放不替代真实会话验收。

复盘实操用 [retrospective/replay.py](retrospective/replay.py) 分轮提供合成记录。每套只向被测会话提供当轮输入。`facts` 供评测者验算，决策质量、归属、协助程度和实际动作需按[评测记录](retrospective.md#评测记录)核对。

归档工具用 `node scripts/test-records.mjs` 在临时目录中验证。覆盖空项目恢复、两份工作副本、显式跨项目检索、索引过期、证据缺失和地址冲突。归档题的判断与保密范围仍需根据实际行为核对。

蒸馏题涉及写入，只在隔离环境和一次性仓库副本测试。脚本检查可用 `node scripts/test.mjs`，它不能证明模型在真实会话中会选对流程。
