# Kiro Spec MCP Server - 规范驱动开发工具

`kiro-spec-mcp-server` 是一个基于 Model Context Protocol (MCP) 的服务器，为 AI 助手提供 Kiro 风格的规范驱动开发工作流工具集。该服务支持创建、读取、更新和验证规范文档（Requirements、Design、Tasks），遵循 EARS 语法和 INCOSE 质量规则。

## 核心功能

### 1. 规范文档管理

支持完整的 Kiro spec 工作流（Requirements → Design → Tasks）：

- **需求文档 (Requirements)**: 使用 EARS 语法编写的用户故事和验收标准
- **设计文档 (Design)**: 包含架构、组件、数据模型和正确性属性的技术设计
- **任务列表 (Tasks)**: 基于设计的可执行实现任务清单

### 2. EARS 语法验证

支持 EARS (Easy Approach to Requirements Syntax) 六种模式：

- **Ubiquitous**: THE \<system\> SHALL \<response\>
- **Event-driven**: WHEN \<trigger\>, THE \<system\> SHALL \<response\>
- **State-driven**: WHILE \<condition\>, THE \<system\> SHALL \<response\>
- **Unwanted event**: IF \<condition\>, THEN THE \<system\> SHALL \<response\>
- **Optional feature**: WHERE \<option\>, THE \<system\> SHALL \<response\>
- **Complex**: 组合以上模式

### 3. INCOSE 规则验证

自动检查需求是否符合 INCOSE 质量规则：

- 主动语态检查
- 模糊术语检测
- 逃避条款识别
- 自动修正建议

### 4. 工作流程验证

确保文档创建遵循正确的顺序：

- 验证文档依赖关系
- 检查文档完整性
- 生成验证报告

## 安装

### 从 npm 安装

```bash
npm install -g kiro-spec-mcp-server
```

### 从源码构建

```bash
git clone https://github.com/Anniext/kiro-spec-mcp-server.git
cd kiro-spec-mcp-server
npm install
npm run build
npm link
```

## 配置

### MCP 客户端配置

在 MCP 客户端配置文件（如 `.kiro/settings/mcp.json`）中添加：

```json
{
    "mcpServers": {
        "kiro-spec": {
            "command": "kiro-spec-mcp-server",
            "args": [],
            "env": {
                "WORKSPACE_PATH": "/path/to/workspace",
                "LOG_LEVEL": "info"
            },
            "disabled": false,
            "autoApprove": [
                "read_requirements",
                "read_design",
                "read_tasks",
                "list_specs",
                "format_feature_name"
            ]
        }
    }
}
```

### 环境变量

| 环境变量         | 说明                                | 默认值      | 必填 |
| ---------------- | ----------------------------------- | ----------- | ---- |
| `WORKSPACE_PATH` | 工作空间根目录路径                  | 当前目录    | 否   |
| `LOG_LEVEL`      | 日志级别 (debug, info, warn, error) | info        | 否   |
| `SPECS_DIR`      | 规范目录名称                        | .kiro/specs | 否   |

## 工具列表

服务提供 14 个 MCP 工具：

| 工具名称              | 说明                                              |
| --------------------- | ------------------------------------------------- |
| `create_spec`         | 创建新规范（需求文档）                            |
| `read_requirements`   | 读取需求文档                                      |
| `create_design`       | 创建设计文档                                      |
| `read_design`         | 读取设计文档                                      |
| `create_tasks`        | 创建任务列表                                      |
| `read_tasks`          | 读取任务列表                                      |
| `update_document`     | 更新任何文档                                      |
| `list_specs`          | 列出所有规范                                      |
| `validate_spec`       | 验证规范完整性                                    |
| `format_feature_name` | 格式化特性名称为 kebab-case                       |
| `validate_ears`       | 验证 EARS 语法                                    |
| `validate_incose`     | 验证 INCOSE 规则                                  |
| `get_spec_prompt`     | 获取创建规范的 prompt 模板（kiro-for-codex 风格） |
| `get_task_prompt`     | 获取实现任务的 prompt 模板                        |

## 使用示例

### 基本工作流程

```typescript
// 1. 创建规范（需求文档）
await mcpClient.callTool("kiro-spec", "create_spec", {
    featureName: "user-auth",
    userIdea: "实现用户登录和注册功能",
});

// 2. 读取需求
const requirements = await mcpClient.callTool(
    "kiro-spec",
    "read_requirements",
    {
        featureName: "user-auth",
    },
);

// 3. 创建设计文档
await mcpClient.callTool("kiro-spec", "create_design", {
    featureName: "user-auth",
    designContent: "# 设计文档\n\n## 概述\n...",
});

// 4. 创建任务列表
await mcpClient.callTool("kiro-spec", "create_tasks", {
    featureName: "user-auth",
    tasksContent: "# 实现计划\n\n- [ ] 1. 实现用户模型\n...",
});

// 5. 验证规范完整性
const validation = await mcpClient.callTool("kiro-spec", "validate_spec", {
    featureName: "user-auth",
});
```

### 格式化特性名称

```typescript
const result = await mcpClient.callTool("kiro-spec", "format_feature_name", {
    input: "User Authentication Feature",
});
// 返回: { formatted: "user-authentication-feature" }
```

### 验证 EARS 语法

```typescript
const result = await mcpClient.callTool("kiro-spec", "validate_ears", {
    content: "WHEN 用户点击登录按钮 THEN 系统应当验证用户凭据",
});
// 返回: { valid: true, pattern: "event-driven", errors: [], warnings: [] }
```

### 验证 INCOSE 规则

```typescript
const result = await mcpClient.callTool("kiro-spec", "validate_incose", {
    content: "系统应当快速响应用户请求",
});
// 返回: { valid: false, errors: [{ code: "VAGUE_TERM", message: "使用了模糊术语 '快速'" }] }
```

### 列出所有规范

```typescript
const result = await mcpClient.callTool("kiro-spec", "list_specs", {});
// 返回规范列表和统计信息
```

### 获取规范创建 Prompt（kiro-for-codex 风格）

这是新增的核心功能，采用与 kiro-for-codex 相同的 prompt 模板驱动生成模式：

```typescript
// 获取完整的规范创建工作流 prompt
const result = await mcpClient.callTool("kiro-spec", "get_spec_prompt", {
    description: "实现用户登录和注册功能，支持邮箱和手机号登录",
    workspacePath: "/path/to/workspace",
    specBasePath: ".kiro/specs", // 可选，默认为 .kiro/specs
});

// 返回包含完整工作流指令的 prompt
// {
//   prompt: "...", // 包含系统指令、工作流定义、EARS 语法规范等
//   metadata: { id: "create-spec", name: "创建规范文档完整工作流", version: "1.0.0" },
//   instructions: "使用说明..."
// }
```

返回的 prompt 包含：

- 完整的规范创建工作流（Requirements → Design → Tasks）
- EARS 语法规范和示例
- 文档格式要求
- 迭代审批流程指导

### 获取任务实现 Prompt

```typescript
// 获取任务实现 prompt
const result = await mcpClient.callTool("kiro-spec", "get_task_prompt", {
    taskFilePath: ".kiro/specs/user-auth/tasks.md",
    taskDescription: "实现用户模型和验证逻辑",
    specBasePath: ".kiro/specs",
});

// 返回用于引导 AI 实现特定任务的 prompt
```

## 文档结构

规范文档存储在 `.kiro/specs/{feature-name}/` 目录下：

```
.kiro/
└── specs/
    └── user-auth/
        ├── requirements.md    # 需求文档
        ├── design.md          # 设计文档
        └── tasks.md           # 任务列表
```

### 需求文档结构

```markdown
# 需求文档

## 简介

[功能简介]

## 术语表

- **术语**: 定义

## 需求

### 需求 1

**用户故事:** 作为 [角色]，我希望 [功能]，以便 [收益]

#### 验收标准

1. WHEN [事件] THEN 系统应当 [响应]
2. WHILE [状态] THE 系统应当 [响应]
```

### 设计文档结构

```markdown
# 设计文档

## 概述

## 架构

## 组件和接口

## 数据模型

## 正确性属性

## 错误处理

## 测试策略
```

### 任务列表结构

```markdown
# 实现计划

- [ ]   1. 任务描述
    - 子任务详情
    - _需求: 1.1, 2.3_

- [ ]_ 1.1 可选任务（带 _ 标记）
    - **Property 1: 属性名称**
    - **验证需求: Requirements 1.1**
```

## 错误码

| 错误码                 | 说明             |
| ---------------------- | ---------------- |
| `FILE_NOT_FOUND`       | 文件未找到       |
| `FILE_ALREADY_EXISTS`  | 文件已存在       |
| `FILE_READ_ERROR`      | 文件读取错误     |
| `FILE_WRITE_ERROR`     | 文件写入错误     |
| `INVALID_FEATURE_NAME` | 无效的特性名称   |
| `INVALID_CONTENT`      | 无效的内容       |
| `INVALID_DOC_TYPE`     | 无效的文档类型   |
| `EMPTY_CONTENT`        | 空内容           |
| `WORKFLOW_VIOLATION`   | 工作流程违规     |
| `MISSING_REQUIREMENTS` | 缺少需求文档     |
| `MISSING_DESIGN`       | 缺少设计文档     |
| `INVALID_EARS_SYNTAX`  | 无效的 EARS 语法 |
| `INVALID_INCOSE_RULE`  | 违反 INCOSE 规则 |

## 设计原则

1. **规范驱动开发** - 遵循 Requirements → Design → Tasks 的工作流程
2. **EARS 语法合规** - 所有验收标准必须符合 EARS 六种模式之一
3. **INCOSE 质量规则** - 需求必须清晰、可测试、无歧义
4. **正确性属性** - 设计文档包含可用于属性测试的正确性属性
5. **工作流程验证** - 确保文档创建顺序正确

## 依赖项

- `@modelcontextprotocol/sdk` - MCP 协议 SDK
- `Node.js >= 18.0.0` - 运行时环境

## 开发

```bash
# 安装依赖
npm install

# 开发模式运行
npm run dev

# 构建
npm run build

# 运行测试
npm test

# 运行属性测试
npm run test:property

# 代码检查
npm run lint

# 类型检查
npm run typecheck
```

## 注意事项

1. **工作流程顺序** - 必须先创建需求文档，才能创建设计文档；必须先创建设计文档，才能创建任务列表
2. **特性名称格式** - 特性名称会自动转换为 kebab-case 格式
3. **文档覆盖** - 创建操作不会覆盖已存在的文档，需使用更新操作
4. **EARS 语法** - 验收标准必须遵循 EARS 语法模式
5. **环境变量** - 确保设置正确的 `WORKSPACE_PATH` 环境变量

## 许可证

MIT License

## 相关链接

- [Model Context Protocol](https://modelcontextprotocol.io/)
- [EARS 语法指南](https://www.iaria.org/conferences2013/filesICCGI13/ICCGI_2013_Tutorial_Terzakis.pdf)
- [INCOSE 需求质量规则](https://www.incose.org/)
