# Shawn 的个人 Agent 配置

只在这个仓库维护个人通用规则和专业工作流程。日常修改 [AGENTS.md](AGENTS.md) 或 [skills/](skills/README.md) 下对应的 `SKILL.md`，再部署到使用的环境。Windows 和 WSL 各保留一份共享文件，一端离线时另一端仍可使用。配置更新不会随 Git 拉取自动部署。

[shawn.md](shawn.md) 保存个人画像和判断案例，供复盘使用。安装程序只管理个人指令、本仓库的 `shawn-*` 技能、本机仓库定位文件和部署备份。不修改项目文件、模型、账号、代理、记忆或其他 Skill。

## 持续蒸馏

在已加载新规则的会话中，遇到值得保留的做法，接着说“这条记入个人偏好”“这个流程值得沉淀”或“这个问题记入反例”。Agent 会将可跨项目复用的内容脱敏，写入[候选清单](distillation/candidates.md)并返回编号。普通工作不需要额外操作。

建议先正常使用两周，再手动执行一次。以下用 Codex 的显式调用方式，Claude Code 可用 `/shawn-distill`。

```text
$shawn-distill 蒸馏最近两周的工作和对话
```

需要先看建议时加上“只读预览”。明确执行蒸馏时只保存脱敏报告、候选和已核对范围。按编号给出审核决定后，再按授权范围更新正式规则和验收题。未启用定时任务，也不会自动采纳、提交或推送。详见[增量起点、覆盖与维护方式](distillation/index.md)。

每端的 `~/.agents/shawn-agent-root.txt` 由安装器生成，指向执行安装的个人仓库。用 `--both` 从同一份仓库部署后，Windows 和 WSL 的候选写到一起。只记录候选无需重新部署。仓库离线时，已安装的工程流程依然可用，登记失败会说明未保存。仓库迁移后从新位置重新部署。避免从一次性解压目录向日常用户环境执行安装。

## 本机日常更新

从 WSL 进入仓库根目录，编辑 `AGENTS.md` 后运行以下命令。需要两端都有 Node.js 18 或以上版本，以及可用的 WSL 互操作。无需安装 npm 依赖。

```sh
cd ~/git-proj/shawn-agent
./scripts/install.sh install --both
./scripts/install.sh check --both
```

首次提交前用 `git diff -- AGENTS.md` 查看工作区变化，`git diff --cached -- AGENTS.md` 查看暂存内容。部署读取当前工作区的文件。只改画像无需部署。

Windows PowerShell 在本地仓库中可运行 `.\scripts\install.ps1 install --both`。如果仓库通过 WSL 网络路径打开，直接运行 `node scripts/install.mjs install --both`，无需修改 PowerShell 执行策略。从 Windows 调用 WSL 时使用默认发行版，含多个发行版时建议在目标 WSL 内执行。

## 各端如何共用规则

每个环境的 `~` 都指向当地的用户主目录。脚本会为四种客户端准备入口，不安装客户端。当前没有安装相应客户端的机器也可以预先配置。

| 客户端 | 默认入口 | 读取方式 |
| --- | --- | --- |
| DeepSeek Harness | `~/.agents/AGENTS.md` | DSH 内置指令模块直接读取共享文件，不创建 `~/.dsh/AGENTS.md` |
| [Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | `~/.codex/AGENTS.md` | 符号链接指向共享文件 |
| [Claude Code](https://code.claude.com/docs/en/memory) | `~/.claude/CLAUDE.md` | 仅写入一行 `@~/.agents/AGENTS.md` |
| [OpenCode](https://opencode.ai/docs/rules/) | `~/.config/opencode/AGENTS.md` | 符号链接指向共享文件 |

如果无法创建符号链接，脚本会改用副本并记录该方式，以后部署时一并更新。不要直接编辑任何已部署入口，修改链接内容会同时改变共享文件。

脚本遵循 `CODEX_HOME`、`CLAUDE_CONFIG_DIR` 和 `XDG_CONFIG_HOME`。自定义路径需为绝对路径。非默认的 `DSH_AGENTS_HOME` 或非空的 `AGENTS.override.md` 会阻止安装，避免误报成功。客户端另行设置的读取选项、插件和启动环境需独立核对。

## 个人 Skill

[全局指令](AGENTS.md#按工作目标选流程)写共同责任和选用入口。[三组十类工作](skills/README.md#日常工作分类)逐项说明 Agent 的目标和完成依据，供查阅和维护。总表留在仓库，部署后的十四个 Skill 按需提供具体方法。开发自测判断能否提测，联调验收判断哪些交付条件已有证据。[重构](skills/shawn-refactor/SKILL.md)与[性能优化](skills/shawn-performance/SKILL.md)同属第七类工作，可分别选用。[工程工具与自动化](skills/shawn-tooling/SKILL.md)负责把重复工作做成可独立使用、可验证、能恢复的工具。客户端可按任务选用，也可以显式指定。

- [Codex](https://developers.openai.com/codex/skills/)、DSH 和 [OpenCode](https://opencode.ai/docs/skills/) 通过 `~/.agents/skills/<名称>/SKILL.md` 发现个人 Skill。[Claude Code](https://code.claude.com/docs/en/skills) 在个人 `skills/<名称>/SKILL.md` 入口链接到同一文件，默认位于 `~/.claude`。无链接权限时使用受管副本。
- 仅同步 `skills/shawn-*/SKILL.md`。每个目录只放这一个文件，文件头依次写 `name`、单行 `description`。名称与目录同名。不要把项目资料、运行脚本或本机路径放入个人 Skill。新增资源类型前需同步扩展安装器。
- 增删流程后先用 `check` 看待部署列表。删除仓库中的一个技能目录会在下次安装时撤下已托管的两个入口，保留空目录和无关文件。空的技能集合会阻止部署。遇到其他来源的同名文件、目录链接或本地编辑时停止，不用 `--replace` 强制接管技能。
- 新开会话确认技能列表，用[验收题](evaluations/README.md)检查是否选对工作流程。仅靠安装检查不能判断模型是否会自动选中。

### 如何查阅和积累个人项目记录

[shawn-archive](skills/shawn-archive/SKILL.md)先从当前工程、问题和机制定位记录。查看 [工作记录用法](records.md) 和 [记录模板](templates/record.md)。例如“之前处理过重复下发吗，先查原因和验证边界”只读历史。“把这次排障和最小复验工具归档”更新私有项目资料，重建索引并用问题反查。首次归档核实所属项目后建立入口或绑定已有副本。核验后由 [`finish`](records.md#归档后的本地-git) 增量提交本次文字到独立的本地记录库。受限项目、工具、证据和本机绑定留在本机，业务与配置仓库不随归档提交。

记录库默认位于本仓库同级的 `shawn-records`，可独立备份和管理访问权限。安装、更新或回滚配置不读取、同步或覆盖私有记录。Windows 和 WSL 可直接读取同一份私有数据。单独更新记录、模板或检索脚本无需部署。全局规则和 Skill 更新后仍需重新部署。

### 如何复用工程经验

[案例索引](cases/README.md)按机制列出少量脱敏经验及其验证范围。每个案例单独保存，收录时可沿用[案例模板](cases/README.md#案例模板)。想知道一个做法能否沿用，可以说“上次我们给批量查询建了索引，这次每批只有一次查询，还值得吗？”[shawn-case](skills/shawn-case/SKILL.md)会比较条件、反例和验证方法。想看原理用 [shawn-explain](skills/shawn-explain/SKILL.md)，总结阶段得失用 [shawn-retrospective](skills/shawn-retrospective/SKILL.md)。三者都不会自动改变个人规则。

案例随 Git 仓库迁移，不复制到客户端目录。已安装的案例流程按需通过仓库定位文件查索引并读取相关案例。仅更新案例无需重新部署，修改全局指令和 Skill 后要重新部署。仓库离线时仍可用已安装的方法分析当前材料。

### 如何复查一次改进

[工程复盘](skills/shawn-retrospective/SKILL.md)可按需整理周报、OKR 与交接，评价决策和贡献，复查流程、个人实践或 AI 协作的效果。例如在两次任务中分别提出以下请求。

- “最近几次接口问题都到联调才发现。帮我核对是不是同一种原因，设计一个小范围试验，先别改流程。”
- “这是上次的试行方案和本轮记录。比较相近任务，算上额外耗时，判断哪些检查值得保留。”

想练习时可以说“先评价我的设计推理，只给我一个能自己验证的反例”。日常委托继续按授权完成。复盘沿用已有项目记录或本次提供的材料，不自动采集、登记候选或建立个人成长档案。

## 检查和回滚

以下命令适用于 Windows 和 Linux。单环境操作时去掉 `--both`。

| 命令 | 效果 |
| --- | --- |
| `node scripts/install.mjs check --both` | 只读检查两端。返回 0 表示一致，1 表示待部署，2 表示冲突或执行错误。 |
| `node scripts/install.mjs install --both` | 先检查两端，备份后写入，再验证结果。两端均一致时跳过写入。 |
| `node scripts/install.mjs rollback --both` | 恢复上一次成对部署前的指令、Skill 和仓库定位。只允许撤销批次匹配的最新部署。仓库里的候选和报告保留。 |
| `node scripts/test-records.mjs` | 在隔离目录验证私有库、绑定、检索、链接、增量提交和失败保护。WSL 内追加 `--both` 可实测 Windows 客户端访问 WSL 记录库，需要两端的 Node.js 和 WSL 互操作。 |
| `node scripts/test.mjs` | 在临时目录测试安装、技能增删、旧版迁移、冲突、链接回退、恢复、定位、候选登记和去重。 |

- 本机编辑或已有不同规则会触发保护。先核对并合并需要保留的内容。确认全部受管文件可以替换后，才在相应环境单独运行 `node scripts/install.mjs install --replace`。它会备份再整体替换，不能与 `--both` 同用。未知链接不会被覆盖。
- 双端部署后如果单独更新过一端，先在那一端单独回滚，或分别检查两端再部署。回滚不修改仓库源码。若想永久退回旧规则，还需调整仓库版本。
- 备份位于各端 `~/.agents/shawn-agent-backups/`，含本机原始内容，仅留本机。旧版 `~/.codex/shawn-agent-backups/` 保持原样。首次从旧版迁移时，仓库规则与已部署的 Codex 文件一致即可自动接管。
- 双端写入无法保证跨系统断电原子性。遇到意外中断，分别检查两端状态和备份，避免盲目强制覆盖。
- `check` 验证文件内容、链接和 Claude 导入语句。新开对话后可询问“我说生成 commit 时，你默认会做什么？”检查行为。预期仅给提交信息。Claude Code 还可用 `/memory` 查看加载来源。

## 迁移到其他机器

从自己的私有 Git 仓库克隆，或解压离线 ZIP。进入仓库根目录，运行以下命令。已有私有远端并提交改动后，其他机器可先用 `git pull --ff-only` 更新。

```sh
node scripts/test.mjs
node scripts/install.mjs install
node scripts/install.mjs check
```

如需携带 Git 历史，完成本地提交后可创建离线包，目标机使用 `git clone shawn-agent.bundle shawn-agent` 克隆。ZIP 不含 Git 历史，可用 Git 初始化解压后的目录。仓库和离线包都包含个人画像和已纳入版本管理的蒸馏记录，请控制分享范围。跨机器更新时先核对并合并各自的新候选和覆盖范围，避免覆盖本地记录。

```sh
git bundle create ../shawn-agent.bundle --all
git bundle verify ../shawn-agent.bundle
```

私有工作记录没有包含在配置仓库或部署备份中。需要携带时另按[私有库迁移和恢复](records.md#迁移和恢复)核对存储权限、附件与映射。

部署记录和第二阶段基线见 [CHANGELOG.md](CHANGELOG.md)。
