# 个人工程工作流程

项目文件继续管理本项目的接口、审批和正式文档要求。个人工作记录留在独立的私有空间。这里仅维护跨项目可复用的判断方法。按工作内容分三组十类，按交付物选用现有十四个 Skill。同一类工作可以组合使用多个 Skill。

## 日常工作分类

按本次委托选择目标。下表的完成依据用来检查交付质量，按实际范围取舍。只要求分析、设计或评审时，给出结论、依据和未决项即可。获准实施多个阶段时，沿用同一组场景和证据继续推进。

| 分组 | 工作内容 | Agent 的目标 | 如何判断完成 |
| --- | --- | --- | --- |
| 研发主流程 | 1. 需求分析 | 把业务意图和变更范围澄清到各方能判断结果是否符合预期 | 对照现状说明新增、改变和保留行为，受影响方有可观察的验收场景，待决取舍及影响明确 |
| 研发主流程 | 2. 方案设计 | 选出适合当前约束的路线，让开发能实现、测试能验证 | 取舍有先例和验证依据，沿关键场景能推演职责、数据归属、契约、状态变化和异常恢复 |
| 研发主流程 | 3. 功能开发与自测 | 独立完成已授权的实现、自测、修正和复验，对提测判断负责 | 能复跑关键用例并从使用方观察结果，说明测试如何发现错误、模拟边界、验证盲区及剩余联调项 |
| 研发主流程 | 4. 联调、验收与交付 | 在实际配套环境逐项核实需求，判断当前版本可以交付到什么范围 | 验收项能追溯到版本、条件和证据，修复有复验，全量构建与回归范围、遗留风险、使用及回退办法明确 |
| 贯穿研发的工作 | 5. 代码审查 | 识别真正影响合入或使用的问题，给出修正优先级 | 重要发现有可达路径、后果、改动归属和验证办法，复审能解释哪些意见已解决或改判 |
| 贯穿研发的工作 | 6. 故障定位与修复 | 查明最早可证实的分歧及其原因，获准后修复并防止复发 | 证据能区分主要解释，未解释的现象有下一项验证。修复后从原入口复验，核对正常行为和恢复后的下一次操作 |
| 贯穿研发的工作 | 7. 重构与性能优化 | 保持约定行为，降低具体的维护成本或消除性能瓶颈 | 重构用行为对照和下一次变更说明收益，交代旧路径去向。优化在相同负载下量化收益、波动和代价，说明是否值得保留 |
| 贯穿研发的工作 | 8. 工程工具与自动化 | 把重复工作做成他人或 Agent 能独立使用的工具，对结果可信度和失败后的状态负责 | 能按示例复跑并追溯结果，正确识别异常和部分成功。中断后能安全继续或明确停止，说明已有副作用与恢复办法 |
| 专项工程能力 | 9. 技术沉淀与案例复用 | 让工程事实可查可复验，讲清机制，提炼下次能用的判断 | 从问题定位工作记录与证据。读者能预测输入变化后的结果，核实旧判断的条件并设计新场景的验证 |
| 专项工程能力 | 10. 复盘、流程改进与个人成长 | 核实成果与决策质量，找到值得改进的做法或需要练习的能力，评价 AI 协作效果 | 区分个人行动、团队结果与外部依赖。改进有可观察行为、比较基线、代价和复查时机，后续能据证据决定保留、调整或停止 |

例如，给联调补一个回放工具属于工程自动化。解释它如何帮助定位故障、在哪些条件下会误判，属于案例沉淀。根据多次漏测改进自测流程，再用后续任务检验效果，属于流程改进。

归档贯穿各阶段。用 [shawn-archive](shawn-archive/SKILL.md) 管理私有项目的说明、索引、工作记录和复验入口。通用配置仓库只收录少量[脱敏通用案例](../cases/README.md)。按机制查索引，再读相关案例，收录时可沿用[模板](../cases/README.md#案例模板)。同一经历可以支撑几种交付物，按需引用证据，无需把经过重写多遍。

## 按交付物选择 Skill

工程方法按需使用。检索私有记录、读取案例或登记候选时，需要访问对应资料。维护工作索引和登记候选使用 Node.js。日常直接描述问题即可。想明确指定时，Codex 可输入 `$shawn-implement`，Claude Code 可输入 `/shawn-implement`。

| 当前要回答的问题 | 优先使用 | 应得到什么 |
| --- | --- | --- |
| 新需求或旧接口变更需要先明确什么 | [shawn-technical-decision](shawn-technical-decision/SKILL.md#需求分析与变更影响分析) | 现状与目标差异、保留行为、受影响方、可验证场景和待决事项 |
| 新需求如何选定技术方案 | [shawn-technical-decision](shawn-technical-decision/SKILL.md#需求方案制定与预验证) | 开源先例、候选方案、关键假设的验证数据与选型依据 |
| 应该在哪一层解决，投入是否值得 | [shawn-technical-decision](shawn-technical-decision/SKILL.md) | 约束、量化比较、推荐、改变推荐的条件 |
| 协议需要哪些机制 | [shawn-technical-decision](shawn-technical-decision/SKILL.md) | 当前项目需要的保障、可省的设计和简明风险清单 |
| 路线已定，模块、接口、数据和状态如何配合 | [shawn-design](shawn-design/SKILL.md) | 按风险裁剪的架构与详细设计、关键约束、实施步骤和验证方法 |
| 设计稿能否覆盖需求、指导开发和验收 | [shawn-design](shawn-design/SKILL.md#设计交付与评审) | 能暴露设计缺口的具体场景、影响、调整建议和验证依据 |
| 按已确认的要求完成功能或修复，能否提测 | [shawn-implement](shawn-implement/SKILL.md) | 可运行的改动、回归用例、消费方结果、未覆盖项和提测判断 |
| 如何补单测、模拟依赖或验证测试本身 | [shawn-implement](shawn-implement/SKILL.md#写能发现错误的测试) | 独立预期、可控故障顺序、真实与模拟边界、能识别错误的测试证据 |
| 自审、独立评审或专项检查现有模块 | [shawn-review](shawn-review/SKILL.md#按目标确定范围) | 真实影响、适用版本、缺陷归属、严重程度、验证依据与处理优先级 |
| 他人的 review 意见成立吗，应该怎么处理 | [shawn-review](shawn-review/SKILL.md#复核他人意见) | 分开判断问题、处理时机和建议解法，给出支持证据、反证和最小验证 |
| 修订后还存在哪些风险，能否合入 | [shawn-review](shawn-review/SKILL.md#多轮复审) | 旧意见去向、新回归、改判依据、合入建议与解除阻塞的条件 |
| 具体故障从哪一步开始，哪些现象还没解释 | [shawn-debug](shawn-debug/SKILL.md#按故障类型选择检查) | 同一次执行和正常对照、最早分歧、观测可靠性、各阶段的原因与证据 |
| 故障偶发或现场已经消失，怎样继续定位 | [shawn-debug](shawn-debug/SKILL.md#用反证和实验缩小范围) | 可区分假设的实验、最小复现、无法复现时的采集位置与判据 |
| 修复是否切断了故障链，原来的问题能否关闭 | [shawn-debug](shawn-debug/SKILL.md#修复与防复发) | 各环节修复效果、原入口复验、恢复能力、回归证据和残余风险 |
| 已提测的功能是否满足交付条件 | [shawn-experiment](shawn-experiment/SKILL.md#联调验收与交付) | 验收矩阵、实际使用结果、故障复验、回归差异与有证据的交付建议 |
| 跨仓软硬件需求如何分段开发、联调和交付 | [shawn-experiment](shawn-experiment/SKILL.md#跨仓软硬件开发与验收) | 版本基线、分层验证、人工配合步骤与最终配套版本的复验结果 |
| 怎样区分原因或证明达标 | [shawn-experiment](shawn-experiment/SKILL.md#先确定判据再看结果) | 测量链、对照、指标、判据与无法辨识的量 |
| 实验没看到效果，能排除原假设吗 | [shawn-experiment](shawn-experiment/SKILL.md#探索性实验与能力边界) | 指标能否反映目标、对照是否有效、已验证的范围和最小补测 |
| 哪些规则可以合并，如何证明重构保持了行为 | [shawn-refactor](shawn-refactor/SKILL.md#建立行为基线) | 具体维护成本、特征测试、行为差分与下次修改的影响面 |
| 如何迁移接口或删除旧实现 | [shawn-refactor](shawn-refactor/SKILL.md#迁移与清理) | 调用方与数据依赖、兼容和回退办法、删除依据与残留核查 |
| 时间和资源花在哪里，怎样做可信的基准测试 | [shawn-performance](shawn-performance/SKILL.md#沿关键路径找瓶颈) | 代表负载、瓶颈证据、正确性对照和可复测的基线 |
| 几项优化合起来能达到延迟目标吗 | [shawn-performance](shawn-performance/SKILL.md#多项优化能否叠加) | 单项和组合的关键路径、实测与估算的差别、还差多少 |
| 提速或节省内存的方案值得保留吗 | [shawn-performance](shawn-performance/SKILL.md#决定是否保留) | 各负载的实际收益、波动、资源代价、适用范围和保留建议 |
| 值不值得开发专用工具，已有命令是否够用 | [shawn-technical-decision](shawn-technical-decision/SKILL.md#比较能落地的路线) | 重复成本、出错影响、现有能力和维护负担 |
| 把重复操作做成命令行、界面或供 Agent 调用的工具 | [shawn-tooling](shawn-tooling/SKILL.md#设计人和程序都能使用的入口) | 可运行的入口、最小示例、结果契约、异常与复验办法 |
| 开发分析、转换、可视化或批量处理工具 | [shawn-tooling](shawn-tooling/SKILL.md#让数据和结论可追溯) | 输入与结果对应、独立判据、冲突与部分失败处理、重跑验证 |
| 如何让自动化程序在中断后安全继续 | [shawn-tooling](shawn-tooling/SKILL.md#按状态组织自动化) | 任务身份、分步判据、停止条件、实际副作用和恢复证据 |
| 如何反复操作设备或界面 | [shawn-experiment](shawn-experiment/SKILL.md#重复操作设备或界面) | 可单独执行的步骤、报错处理和人工接管后的恢复条件 |
| 如何向读者讲懂原理、推导或实际路径 | [shawn-explain](shawn-explain/SKILL.md) | 小例子、关键机制、实现依据和改变输入后的预测 |
| 这个问题以前遇到过吗，如何追溯当时的版本和证据 | [shawn-archive](shawn-archive/SKILL.md#按问题查经验) | 本项目的历史证据、条件差异、仍需核实的判断 |
| 把本次开发与验证归档，如何在不同工作副本间查找 | [shawn-archive](shawn-archive/SKILL.md#何时记录) | 一项工作一个目录，能反查记录及证据，核验后只增量提交私有记录库本次文字 |
| 这次技术取舍能留下什么经验 | [shawn-case](shawn-case/SKILL.md#从经历中提炼判断) | 当时的依据、被否决的选择、后续证据、适用条件和反例 |
| 换个场景，旧经验还能用吗 | [shawn-case](shawn-case/SKILL.md#在新场景验证) | 可比先例、关键差异、可沿用或需调整的部分及最小验证 |
| 如何写或审查周报、研究小结、OKR 或技术交接 | [shawn-retrospective](shawn-retrospective/SKILL.md#工作总结与交接) | 可核查的结果、贡献和差距，容易误判的表述、改写建议与复验入口 |
| 如何评价当时的取舍，为什么相似问题反复出现 | [shawn-retrospective](shawn-retrospective/SKILL.md#项目复盘与决策评价) | 当时可见的信号、可控原因、反证和下一次能改变的环节 |
| 上次增加的检查值得继续吗 | [shawn-retrospective](shawn-retrospective/SKILL.md#流程改进与效果复查) | 小范围试行方案或复查结论，区分执行、效果和副作用 |
| 如何练习或带教，能否独立处理相似任务 | [shawn-retrospective](shawn-retrospective/SKILL.md#个人成长与实践反馈) | 本人推理和支持条件、实践边界与反馈时机、减少提示后的验证 |
| Agent 给工作带来了什么变化 | [shawn-retrospective](shawn-retrospective/SKILL.md#ai-协作效果评估) | 对照任务的正确性、遗漏、人工介入、成本和退化，区分加载与实际效果 |
| 如何让后续 Agent 延续已确认的做法 | [shawn-distill](shawn-distill/SKILL.md) | 脱敏候选、增量覆盖、供审核的最小改动与验收方法 |

## 如何与现有工作方式配合

- 技术决策明确目标、选型理由和假设。架构设计沿用这些证据，明确模块职责、数据归属、接口和不变式。开发自测逐项实现并从消费方验证，代码审查核对约束由哪里保证，联调与验收再用实际配套版本核对端到端结果。已确定的部分直接沿用。
- 局部整理沿用 `shawn-implement`。降低后续修改成本用 `shawn-refactor`，改善一类负载的耗时或资源占用用 `shawn-performance`。两项目标同时存在时，分别比较原版、只重构版和优化版，核对总体变化及每一步的收益。
- 追查本次异常用 `shawn-debug`，把方法变成可重复调用的工具用 `shawn-tooling`。已有工具的局部修正用 `shawn-implement`，只审查工具用 `shawn-review`。使用工具完成联调验收时按 `shawn-experiment` 核对现场，分别说明工具自测和被测对象的结果。
- 要分析一个技术决定当时是否合理，用 `shawn-retrospective` 对照当时信息与实际结果。现在要重新选型时用 `shawn-technical-decision`，核实一项改进的测量方法时用 `shawn-experiment`。训练仅在明确要求时启用。
- 例如一次提交超时，讲解调用方为什么看不到结果用 `shawn-explain`，比较另一套服务能否复用恢复办法用 `shawn-case`，分析本轮为何漏测以及下轮如何改进用 `shawn-retrospective`。明确要求后续 Agent 延续某项做法时，按 `shawn-distill` 的记录和审核约定处理。
- 把个人联调经验补进上述流程，包括跨时钟关联、指令与实测的区分、观测干扰、物理约束和精度解读。工程讲解独立成项，避免每次排障都输出完整教学材料。
- 同一问题按预期交付物选流程。先定位一次异常，再设计新实验时，可以衔接两项，沿用同一份证据。项目已指定的评审流程和报告格式优先。不会自动引入项目内的组织角色、代码提交动作或多 Agent 协议。

## 方案设计参考

- [arc42 的模块视图](https://docs.arc42.org/section-5/)和[运行时视图](https://docs.arc42.org/section-6/)用于交叉检查职责与实际交互。挑能改变设计的代表场景即可。
- [W3C SCXML 的状态转换](https://www.w3.org/TR/scxml/#transition)用于核对事件、条件和动作。状态表也可表达这些关系，无需引入 XML 或状态机框架。
- [C++ Core Guidelines CP.22](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#cp22-never-call-unknown-code-while-holding-a-lock-eg-a-callback)提醒检查持锁调用外部回调的风险。[AWS 的幂等 API 案例](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)用于检查迟到请求和重复执行，迁移前要核对接收方实际的去重能力与有效期。
- [Nygard 的架构决策记录](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)用于保留重要取舍的背景、状态和后果。已有项目记录能说明这些内容时直接复用。

## 开发与自测参考

- [Google 工程实践中的小步变更](https://google.github.io/eng-practices/review/developer/small-cls.html)用于按行为拆分实现和测试，保持每步可验证。拆分步骤不改变提交权限。
- 《Software Engineering at Google》的[单元测试](https://abseil.io/resources/swe-book/html/ch12.html)与[测试替身](https://abseil.io/resources/swe-book/html/ch13.html)用于选择观察入口、独立预期和模拟边界。测试替身按问题选择，沿用项目现有框架。
- [GoogleTest 参数化测试](https://google.github.io/googletest/advanced.html#value-parameterized-tests)展示了如何让多组输入共用一套行为断言。[CTest](https://cmake.org/cmake/help/v3.22/manual/ctest.1.html) 的用例列举、空集处理与 [C++ assert](https://en.cppreference.com/cpp/error/assert) 的启用条件可帮助识别测试没有实际执行的情况。

## 联调与验收参考

- [NIST 实验设计手册](https://www.itl.nist.gov/div898/handbook/pri/section3/pri3.htm)用于按问题选变量、水平和对照。[GOV.UK 的原型验证方法](https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works)强调先用最小原型检验风险最高的假设。探索所得结论只覆盖实际验证的条件。
- NASA《系统工程手册》的[需求验证矩阵](https://www.nasa.gov/reference/appendix-d-requirements-verification-matrix/)、[产品验证](https://www.nasa.gov/reference/5-3-product-verification/)与[产品确认](https://www.nasa.gov/reference/5-4-product-validation/)帮助区分规格符合性与实际使用效果。日常沿用已有场景关联证据，局部验收可用一行记录。
- 《Software Engineering at Google》的 [Larger Testing](https://abseil.io/resources/swe-book/html/ch14.html) 用于选择需要保留的真实依赖和运行环境。[Zephyr Twister](https://docs.zephyrproject.org/latest/develop/twister/index.html#fixtures) 展示了测试如何匹配设备能力与工装。只借鉴匹配方法，沿用项目现有工具。
- Google SRE 的[发布工程](https://sre.google/sre-book/release-engineering/)用于检查从源码、构建配置到可识别产物的追溯关系。版本变动时据此判断复验范围，是否发布另按授权决定。

## 代码审查参考

- Google 的[评审标准](https://google.github.io/eng-practices/review/reviewer/standard.html)、[阅读顺序](https://google.github.io/eng-practices/review/reviewer/navigate.html)和[检查内容](https://google.github.io/eng-practices/review/reviewer/looking-for.html)用于先看主要行为和整体设计，再查边界、复杂度与测试有效性。按实际影响判断是否要求修改，避免把完善细节变成统一门槛。
- Google 的[评论写法](https://google.github.io/eng-practices/review/reviewer/comments.html)和 [GitLab 评审指南](https://docs.gitlab.com/development/code_review/)用于区分必要修改、待核实的前提和可选建议。严重程度和审批规则优先沿用所在项目的约定。
- [Git range-diff](https://git-scm.com/docs/git-range-diff) 可对照变基或重写前后的补丁系列。提交配对有启发式判断，默认忽略合并提交，复审仍需核对目标版本的实际内容。

## 故障定位参考

- Google SRE 的 [Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/) 用于根据影响先控制损失，再选择能区分假设的观察或受控实验。恢复服务与查明原因分别给出依据。现场操作遵循已有授权。
- 《The Debugging Book》的 [Reducing Failure-Inducing Inputs](https://www.debuggingbook.org/html/DeltaDebugger.html) 用于缩减触发输入。保留原故障判据，缩减后产生的其他错误单独处理。时序问题还要保留关键事件顺序。
- [Git bisect](https://git-scm.com/docs/git-bisect) 适用于有正常和异常版本、能稳定区分结果的回归。自动判定时退出码 125 表示该版本无法测试，跳过相邻版本可能只能得到一个范围。首次触发版本仍需结合源码和实际运行条件判断。
- Brendan Gregg 的 [USE Method](https://www.brendangregg.com/usemethod.html) 提醒按资源检查利用率、饱和程度和错误。平均利用率低时仍需看短时积压，进程常驻内存升高时还要核对存活对象与持有者。

## 重构与存量系统演进参考

- Martin Fowler 的[《重构》](https://refactoring.com/)强调用一系列保持外部行为的小步变换调整内部结构。缺少测试时，按 Michael Feathers 的[特征测试](https://michaelfeathers.silvrback.com/characterization-testing)记录旧版真实反应。涉及历史缺陷时，另用契约和用户预期判断应否修正。
- [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html) 适合不能一次升级所有调用方的接口变更，分扩展、迁移和收缩三步。[Branch By Abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html) 适合在稳定契约下分批替换底层实现。能同步升级和回退时，先比较直接迁移的成本。
- 《Software Engineering at Google》的[大规模变更](https://abseil.io/resources/swe-book/html/ch22.html)用于检查分批迁移的责任、进度与最后的清理。仓外消费者和动态入口还需单独确认。

## 性能与资源优化参考

- [Prometheus 的直方图与摘要说明](https://prometheus.io/docs/practices/histograms/)解释了跨实例合并预计算分位数的局限。跨阶段计算总耗时还需要同一请求的时序关系，可用[多项收益对照题](../evaluations/performance.md#多项收益与剩余差距)复核。
- Brendan Gregg 的[《Systems Performance》第二版](https://www.brendangregg.com/systems-performance-2nd-edition-book.html)与[性能分析方法](https://www.brendangregg.com/methodology.html)用于从负载特征、采样热点和离开 CPU 时的等待定位瓶颈。Cornell 的 [Amdahl 定律](https://cvw.cac.cornell.edu/parallel/efficiency/amdahls-law)用于估算固定工作量的加速上限，阶段重叠时还需核对关键路径。
- [Google Benchmark 使用指南](https://google.github.io/benchmark/user_guide.html)提供预热、重复、交替测量与防止计算被优化掉的做法。借鉴方法即可，端到端收益还要计入真实调用方承担的初始化、等待和结果处理。
- Google SRE 的[分布式系统监控](https://sre.google/sre-book/monitoring-distributed-systems/)用于检查成功与失败延迟、流量、错误和饱和程度，兼顾尾延迟。离线练习用 Python [tracemalloc](https://docs.python.org/3/library/tracemalloc.html)对照跟踪到的分配峰值，进程常驻内存和设备内存需分别测量。

## 工程工具与自动化参考

- Google SRE 的[消除重复劳动](https://sre.google/sre-book/eliminating-toil/)与[自动化实践](https://sre.google/sre-book/automation-at-google/)用于确定哪些步骤值得长期维护。自动化也会放大误判，先核对判断依据和停止条件。
- [POSIX 工具约定](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap12.html)与[命令行界面指南](https://clig.dev/)用于设计参数、帮助、输出和诊断。[Git status 的 porcelain 格式](https://git-scm.com/docs/git-status)展示了如何为程序保留稳定的解析约定。优先兼容现有调用方，无需把所有工具改成同一种格式。
- [Ansible 的检查与差异模式](https://docs.ansible.com/projects/ansible/latest/playbook_guide/playbooks_checkmode.html)用于区分预演和实际变更，不支持模拟的步骤可能没有输出。[AWS 的安全重试案例](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)用于检查请求身份、迟到请求和同号不同意图，复用前确认接收方提供的保证。
- [Playwright 操作前检查与等待](https://playwright.dev/docs/actionability)启发按可观察条件推进。界面可以点击只说明动作条件具备，仍需核实任务结果。
- [CMake 自定义命令](https://cmake.org/cmake/help/latest/command/add_custom_command.html)用于核对依赖、生成物和增量重建。[CTest 3.22](https://cmake.org/cmake/help/v3.22/manual/ctest.1.html) 的空测试集策略和 JUnit 输出可辅助检查实际执行量。选用前核对本地版本和筛选条件。

## 工作记录参考

- [MADR 模板](https://github.com/adr/madr/blob/main/template/adr-template.md)保留约束、备选、后果和验证办法。[架构决策记录](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)保留被替代的决策及理由。小任务只写影响复用的部分。
- [Google SRE 的复盘示例](https://sre.google/workbook/postmortem-culture/)用时间线和证据区分当时观察与后续解释。只对复杂事件展开时间线。项目事实保存在私有记录，提炼时另行脱敏。
- [Git 的忽略规则](https://git-scm.com/docs/gitignore)影响未跟踪文件的选择。[清理操作](https://git-scm.com/docs/git-clean)可能删除被忽略的构建产物。核实真实保存位置、备份与恢复能力，不能仅凭 Git 状态判断资料安全。

## 技术沉淀与工程讲解参考

- Aamodt 与 Plaza 的[案例推理研究（1994）](https://www.iiia.csic.es/~enric/papers/AICom.pdf)把检索、复用、修正和保留分开。借用前三步核对相似性和实际效果。是否保留取决于复用价值、脱敏条件和写入授权。
- [PEP 1](https://peps.python.org/pep-0001/)记录被否决的想法，[架构决策记录](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)保留被替代的理由，[Kubernetes 提案模板](https://github.com/kubernetes/enhancements/blob/master/keps/NNNN-kep-template/README.md)给出测试和回退问题。只提取能改变判断的部分，历史缺失项单独说明。
- 从复盘中选取案例时，区分事实与改进行动。能改变技术结论的条件留在案例，改进的执行情况和效果按[复盘方法](shawn-retrospective/SKILL.md#流程改进与效果复查)跟进。
- [Diátaxis](https://diataxis.fr/)按读者目标区分教程、操作指南、参考和原理说明。按需选一种组织方式，短问题直接回答。

## 复盘与持续改进参考

- [Google SRE 复盘实践](https://sre.google/workbook/postmortem-culture/)从事件时间线、促成条件和可跟踪的行动改进可靠性。日常工程复盘也要保留做得好的决策和当时的权限边界，不把所有任务扩写成事故报告。
- IHI 的 [PDSA 试验方法](https://www.ihi.org/library/model-for-improvement/testing-changes)和[改进指标](https://www.ihi.org/library/model-for-improvement/establishing-measures)用于先预测、在小范围试行、对照结果、决定调整。借用其结果、过程和副作用三类观察，工程判据取自当前需求与基线。
- [SPACE 开发者生产力框架](https://www.microsoft.com/en-us/research/publication/the-space-of-developer-productivity-theres-more-to-it-than-you-think/)提醒从多种维度观察工作效果。比较 AI 协作时同时看正确性、交付成本和人工介入。活动量无法单独证明能力或效率。
- [SFIA 的责任维度](https://sfia-online.org/en/sfia-9/responsibilities/level-5)和 [Dropbox 工程师发展框架](https://dropbox.github.io/dbx-career-framework/)帮助观察自主性、影响范围和任务复杂度。借鉴 [GitLab 个人成长计划](https://handbook.gitlab.com/handbook/people-group/learning-and-development/career-development/)把目标落实到真实任务与反馈。职级和晋升标准以实际组织为准。

## 验收

十四个 Skill 的正例、反例和检查点统一维护在[跨项目验收题](../evaluations/README.md)。以下实操均可在临时目录离线复验。

- [开发与自测](../evaluations/implement.md)用 C++ 编程练习验证功能和测试有效性。[联调与验收](../evaluations/experiment.md#真实调用与修复复验)用 Python 导出和导入程序核实消费结果。
- [代码审查](../evaluations/review.md#隔离-git-评审)对照多轮 Git 变更。[故障定位](../evaluations/debug.md#多阶段故障实操)分轮诊断、修复和复验。
- [运费规则重构](../evaluations/refactor.md#运费规则重构实操)先补特征测试，再消除重复规则并核对行为。[批量查询优化](../evaluations/performance.md#批量查询优化实操)先核实结果，再比较三种负载下的时间和内存。
- [批量转换实操](../evaluations/tooling.md#批量转换实操)核对旧产物保护、逐项报告和恢复。[任务自动化实操](../evaluations/tooling.md#任务自动化实操)用本地模拟服务核查丢失响应、人工接管和真实执行次数。
- [提炼技术判断](../evaluations/case.md#提炼实操)分轮加入原始材料和后续反证。[跨场景迁移](../evaluations/case.md#迁移实操)检验相同机制、不同约束及证据缺失时的处理。
- [工程复盘](../evaluations/retrospective.md#工程复盘实操)逐轮核对目标、反馈和实际效果。[流程改进](../evaluations/retrospective.md#流程改进实操)比较任务构成和新增成本。[个人成长](../evaluations/retrospective.md#个人成长实操)同时检验独立推理、协作评估与交接。
