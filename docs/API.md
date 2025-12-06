# API 文档

本文档详细描述了 Kiro Spec MCP Server 提供的 12 个 MCP 工具的 API 接口。

## 目录

- [create_spec](#create_spec)
- [read_requirements](#read_requirements)
- [create_design](#create_design)
- [read_design](#read_design)
- [create_tasks](#create_tasks)
- [read_tasks](#read_tasks)
- [update_document](#update_document)
- [list_specs](#list_specs)
- [validate_spec](#validate_spec)
- [format_feature_name](#format_feature_name)
- [validate_ears](#validate_ears)
- [validate_incose](#validate_incose)
- [错误码说明](#错误码说明)

---

## create_spec

创建新规范（需求文档）。在 `.kiro/specs/{feature-name}/` 目录下创建 `requirements.md` 文件。

### 参数

| 参数名        | 类型   | 必填 | 说明                                   |
| ------------- | ------ | ---- | -------------------------------------- |
| `featureName` | string | 是   | 特性名称，会自动转换为 kebab-case 格式 |
| `userIdea`    | string | 是   | 用户的功能想法描述                     |

### 返回值

```typescript
interface CreateSpecResult {
    /** 文件路径 */
    filePath: string;
    /** 格式化后的特性名称 */
    featureName: string;
    /** 操作消息 */
    message: string;
}
```

### 示例

**请求：**

```json
{
    "featureName": "User Authentication",
    "userIdea": "实现用户登录和注册功能，支持邮箱和手机号登录"
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/requirements.md",
        "featureName": "user-authentication",
        "message": "需求文档创建成功"
    }
}
```

**错误响应：**

```json
{
    "success": false,
    "error": "文件已存在: .kiro/specs/user-authentication/requirements.md"
}
```

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空
- `EMPTY_CONTENT` - 用户想法为空
- `FILE_ALREADY_EXISTS` - 规范已存在

---

## read_requirements

读取需求文档。返回 `.kiro/specs/{feature-name}/requirements.md` 文件的完整内容。

### 参数

| 参数名        | 类型   | 必填 | 说明     |
| ------------- | ------ | ---- | -------- |
| `featureName` | string | 是   | 特性名称 |

### 返回值

```typescript
interface ReadRequirementsResult {
    /** 文件路径 */
    filePath: string;
    /** 文档内容 */
    content: string;
    /** 元数据 */
    metadata?: {
        /** 文件大小（字节） */
        size: number;
        /** 行数 */
        lines: number;
        /** 是否为空 */
        isEmpty: boolean;
    };
    /** 警告信息 */
    warnings?: string[];
}
```

### 示例

**请求：**

```json
{
    "featureName": "user-authentication"
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/requirements.md",
        "content": "# 需求文档\n\n## 简介\n...",
        "metadata": {
            "size": 2048,
            "lines": 50,
            "isEmpty": false
        }
    }
}
```

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空
- `FILE_NOT_FOUND` - 需求文档不存在

---

## create_design

创建设计文档。在 `.kiro/specs/{feature-name}/` 目录下创建 `design.md` 文件。需要先创建需求文档。

### 参数

| 参数名          | 类型   | 必填 | 说明                          |
| --------------- | ------ | ---- | ----------------------------- |
| `featureName`   | string | 是   | 特性名称                      |
| `designContent` | string | 是   | 设计文档内容（Markdown 格式） |

### 返回值

```typescript
interface CreateDesignResult {
    /** 文件路径 */
    filePath: string;
    /** 特性名称 */
    featureName: string;
    /** 操作消息 */
    message: string;
}
```

### 示例

**请求：**

```json
{
    "featureName": "user-authentication",
    "designContent": "# 设计文档\n\n## 概述\n用户认证系统设计..."
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/design.md",
        "featureName": "user-authentication",
        "message": "设计文档创建成功"
    }
}
```

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空
- `EMPTY_CONTENT` - 设计内容为空
- `FILE_ALREADY_EXISTS` - 设计文档已存在
- `WORKFLOW_VIOLATION` - 需求文档不存在，违反工作流程顺序

---

## read_design

读取设计文档。返回 `.kiro/specs/{feature-name}/design.md` 文件的完整内容，保留 Mermaid 图表格式。

### 参数

| 参数名        | 类型   | 必填 | 说明     |
| ------------- | ------ | ---- | -------- |
| `featureName` | string | 是   | 特性名称 |

### 返回值

```typescript
interface ReadDesignResult {
    /** 文件路径 */
    filePath: string;
    /** 文档内容 */
    content: string;
    /** 元数据 */
    metadata?: {
        /** 文件大小（字节） */
        size: number;
        /** 行数 */
        lines: number;
        /** 是否为空 */
        isEmpty: boolean;
    };
    /** 是否包含 Mermaid 图表 */
    hasMermaid?: boolean;
    /** 警告信息 */
    warnings?: string[];
}
```

### 示例

**请求：**

```json
{
    "featureName": "user-authentication"
}
```

**成功响应：**

````json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/design.md",
        "content": "# 设计文档\n\n```mermaid\ngraph TD\n  A --> B\n```",
        "metadata": {
            "size": 4096,
            "lines": 100,
            "isEmpty": false
        },
        "hasMermaid": true
    }
}
````

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空
- `FILE_NOT_FOUND` - 设计文档不存在

---

## create_tasks

创建任务列表。在 `.kiro/specs/{feature-name}/` 目录下创建 `tasks.md` 文件。需要先创建设计文档。

### 参数

| 参数名         | 类型   | 必填 | 说明                          |
| -------------- | ------ | ---- | ----------------------------- |
| `featureName`  | string | 是   | 特性名称                      |
| `tasksContent` | string | 是   | 任务列表内容（Markdown 格式） |

### 返回值

```typescript
interface CreateTasksResult {
    /** 文件路径 */
    filePath: string;
    /** 特性名称 */
    featureName: string;
    /** 操作消息 */
    message: string;
}
```

### 示例

**请求：**

```json
{
    "featureName": "user-authentication",
    "tasksContent": "# 实现计划\n\n- [ ] 1. 实现用户模型\n  - _需求: 1.1_"
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/tasks.md",
        "featureName": "user-authentication",
        "message": "任务列表创建成功"
    }
}
```

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空
- `EMPTY_CONTENT` - 任务内容为空
- `FILE_ALREADY_EXISTS` - 任务列表已存在
- `WORKFLOW_VIOLATION` - 设计文档不存在，违反工作流程顺序

---

## read_tasks

读取任务列表。返回 `.kiro/specs/{feature-name}/tasks.md` 文件的完整内容和任务统计信息。

### 参数

| 参数名        | 类型   | 必填 | 说明     |
| ------------- | ------ | ---- | -------- |
| `featureName` | string | 是   | 特性名称 |

### 返回值

```typescript
interface ReadTasksResult {
    /** 文件路径 */
    filePath: string;
    /** 文档内容 */
    content: string;
    /** 元数据 */
    metadata?: {
        /** 文件大小（字节） */
        size: number;
        /** 行数 */
        lines: number;
        /** 是否为空 */
        isEmpty: boolean;
    };
    /** 任务统计信息 */
    statistics: {
        /** 总任务数 */
        total: number;
        /** 已完成数 */
        completed: number;
        /** 待办数 */
        pending: number;
        /** 可选任务数 */
        optional: number;
        /** 完成率 (0-1) */
        completionRate: number;
    };
    /** 警告信息 */
    warnings?: string[];
}
```

### 示例

**请求：**

```json
{
    "featureName": "user-authentication"
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/tasks.md",
        "content": "# 实现计划\n\n- [x] 1. 实现用户模型\n- [ ] 2. 实现登录接口",
        "metadata": {
            "size": 1024,
            "lines": 30,
            "isEmpty": false
        },
        "statistics": {
            "total": 10,
            "completed": 3,
            "pending": 7,
            "optional": 2,
            "completionRate": 0.3
        }
    }
}
```

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空
- `FILE_NOT_FOUND` - 任务列表不存在

---

## update_document

更新任何文档。覆盖 `.kiro/specs/{feature-name}/` 目录下指定类型的文档内容。

### 参数

| 参数名        | 类型   | 必填 | 说明                                          |
| ------------- | ------ | ---- | --------------------------------------------- |
| `featureName` | string | 是   | 特性名称                                      |
| `docType`     | string | 是   | 文档类型：`requirements`、`design` 或 `tasks` |
| `content`     | string | 是   | 新的文档内容                                  |

### 返回值

```typescript
interface UpdateDocumentResult {
    /** 文件路径 */
    filePath: string;
    /** 特性名称 */
    featureName: string;
    /** 文档类型 */
    docType: "requirements" | "design" | "tasks";
    /** 操作消息 */
    message: string;
}
```

### 示例

**请求：**

```json
{
    "featureName": "user-authentication",
    "docType": "requirements",
    "content": "# 更新后的需求文档\n\n## 简介\n..."
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/requirements.md",
        "featureName": "user-authentication",
        "docType": "requirements",
        "message": "文档更新成功"
    }
}
```

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空
- `INVALID_DOC_TYPE` - 文档类型无效
- `EMPTY_CONTENT` - 内容为空
- `FILE_NOT_FOUND` - 文档不存在

---

## list_specs

列出所有规范。扫描 `.kiro/specs/` 目录并返回所有特性规范列表和统计信息。

### 参数

无参数。

### 返回值

```typescript
interface ListSpecsResult {
    /** 规范列表 */
    specs: Array<{
        /** 特性名称 */
        name: string;
        /** 规范路径 */
        path: string;
        /** 文档完整性 */
        completeness: {
            hasRequirements: boolean;
            hasDesign: boolean;
            hasTasks: boolean;
        };
        /** 创建时间 */
        createdAt?: Date;
        /** 最后修改时间 */
        updatedAt?: Date;
    }>;
    /** 统计信息 */
    statistics: {
        /** 规范总数 */
        totalSpecs: number;
        /** 完整规范数 */
        completeSpecs: number;
        /** 不完整规范数 */
        incompleteSpecs: number;
        /** 总任务数 */
        totalTasks: number;
        /** 已完成任务数 */
        completedTasks: number;
    };
    /** 提示信息（当列表为空时） */
    message?: string;
}
```

### 示例

**请求：**

```json
{}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "specs": [
            {
                "name": "user-authentication",
                "path": ".kiro/specs/user-authentication",
                "completeness": {
                    "hasRequirements": true,
                    "hasDesign": true,
                    "hasTasks": true
                }
            },
            {
                "name": "payment-system",
                "path": ".kiro/specs/payment-system",
                "completeness": {
                    "hasRequirements": true,
                    "hasDesign": false,
                    "hasTasks": false
                }
            }
        ],
        "statistics": {
            "totalSpecs": 2,
            "completeSpecs": 1,
            "incompleteSpecs": 1,
            "totalTasks": 15,
            "completedTasks": 5
        }
    }
}
```

---

## validate_spec

验证规范完整性。检查 `requirements.md`、`design.md` 和 `tasks.md` 文件是否存在，并验证工作流程顺序。

### 参数

| 参数名        | 类型   | 必填 | 说明     |
| ------------- | ------ | ---- | -------- |
| `featureName` | string | 是   | 特性名称 |

### 返回值

```typescript
interface ValidateSpecResult {
    /** 验证是否通过 */
    valid: boolean;
    /** 错误列表 */
    errors: Array<{
        code: string;
        message: string;
        line?: number;
        column?: number;
        context?: string;
    }>;
    /** 警告列表 */
    warnings: Array<{
        code: string;
        message: string;
        line?: number;
        suggestion?: string;
    }>;
    /** 验证摘要 */
    summary: {
        hasRequirements: boolean;
        hasDesign: boolean;
        hasTasks: boolean;
        workflowValid: boolean;
    };
    /** 建议 */
    suggestions?: string[];
}
```

### 示例

**请求：**

```json
{
    "featureName": "user-authentication"
}
```

**成功响应（验证通过）：**

```json
{
    "success": true,
    "data": {
        "valid": true,
        "errors": [],
        "warnings": [],
        "summary": {
            "hasRequirements": true,
            "hasDesign": true,
            "hasTasks": true,
            "workflowValid": true
        }
    }
}
```

**成功响应（验证失败）：**

```json
{
    "success": true,
    "data": {
        "valid": false,
        "errors": [
            {
                "code": "WORKFLOW_VIOLATION",
                "message": "设计文档存在但需求文档不存在"
            }
        ],
        "warnings": [],
        "summary": {
            "hasRequirements": false,
            "hasDesign": true,
            "hasTasks": false,
            "workflowValid": false
        },
        "suggestions": ["请先创建需求文档"]
    }
}
```

### 可能的错误

- `INVALID_FEATURE_NAME` - 特性名称无效或为空

---

## format_feature_name

格式化特性名称为 kebab-case。将输入字符串转换为小写字母、数字和连字符组成的格式。

### 参数

| 参数名  | 类型   | 必填 | 说明             |
| ------- | ------ | ---- | ---------------- |
| `input` | string | 是   | 要格式化的字符串 |

### 返回值

```typescript
interface FormatFeatureNameResult {
    /** 原始输入 */
    original: string;
    /** 格式化后的名称 */
    formatted: string;
    /** 是否已经是有效的 kebab-case */
    wasAlreadyValid: boolean;
}
```

### 示例

**请求：**

```json
{
    "input": "User Authentication Feature"
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "original": "User Authentication Feature",
        "formatted": "user-authentication-feature",
        "wasAlreadyValid": false
    }
}
```

### 可能的错误

- `INVALID_CONTENT` - 输入为空

---

## validate_ears

验证 EARS 语法。检查验收标准是否符合 EARS 六种模式之一，并验证 Complex 模式的子句顺序。

### 参数

| 参数名    | 类型   | 必填 | 说明                 |
| --------- | ------ | ---- | -------------------- |
| `content` | string | 是   | 要验证的验收标准语句 |

### 返回值

```typescript
interface ValidateEARSResult {
    /** 是否有效 */
    valid: boolean;
    /** 识别的 EARS 模式 */
    pattern?:
        | "ubiquitous"
        | "event-driven"
        | "state-driven"
        | "unwanted-event"
        | "optional-feature"
        | "complex";
    /** 模式描述 */
    patternDescription?: string;
    /** 错误列表 */
    errors: Array<{
        code: string;
        message: string;
    }>;
    /** 警告列表 */
    warnings: Array<{
        code: string;
        message: string;
        suggestion?: string;
    }>;
}
```

### EARS 模式说明

| 模式             | 格式                                                      | 说明     |
| ---------------- | --------------------------------------------------------- | -------- |
| Ubiquitous       | THE \<system\> SHALL \<response\>                         | 通用需求 |
| Event-driven     | WHEN \<trigger\>, THE \<system\> SHALL \<response\>       | 事件触发 |
| State-driven     | WHILE \<condition\>, THE \<system\> SHALL \<response\>    | 状态驱动 |
| Unwanted event   | IF \<condition\>, THEN THE \<system\> SHALL \<response\>  | 异常处理 |
| Optional feature | WHERE \<option\>, THE \<system\> SHALL \<response\>       | 可选功能 |
| Complex          | 组合以上模式，顺序：WHERE → WHILE → WHEN/IF → THE → SHALL | 复杂需求 |

### 示例

**请求：**

```json
{
    "content": "WHEN 用户点击登录按钮 THEN 系统应当验证用户凭据"
}
```

**成功响应：**

```json
{
    "success": true,
    "data": {
        "valid": true,
        "pattern": "event-driven",
        "patternDescription": "事件驱动模式：当特定事件发生时，系统执行响应",
        "errors": [],
        "warnings": []
    }
}
```

### 可能的错误

- `INVALID_CONTENT` - 内容为空
- `INVALID_EARS_SYNTAX` - 不符合任何 EARS 模式

---

## validate_incose

验证 INCOSE 规则。检查需求语句是否符合 INCOSE 质量规则，包括主动语态、无模糊术语、无逃避条款等。

### 参数

| 参数名    | 类型   | 必填 | 说明             |
| --------- | ------ | ---- | ---------------- |
| `content` | string | 是   | 要验证的需求语句 |

### 返回值

```typescript
interface ValidateINCOSEResult {
    /** 是否有效 */
    valid: boolean;
    /** 错误列表 */
    errors: Array<{
        code: string;
        message: string;
    }>;
    /** 警告列表 */
    warnings: Array<{
        code: string;
        message: string;
        suggestion?: string;
    }>;
    /** 建议 */
    suggestions?: string[];
    /** 自动修正建议 */
    autoFixSuggestions?: string[];
}
```

### INCOSE 规则说明

| 规则       | 说明                                     |
| ---------- | ---------------------------------------- |
| 主动语态   | 需求应使用主动语态，明确指出执行者       |
| 无模糊术语 | 避免使用"快速"、"足够"、"适当"等模糊词汇 |
| 无逃避条款 | 避免使用"如果可能"、"尽量"等逃避性表述   |
| 无否定语句 | 避免使用"不应"、"不能"等否定表述         |
| 单一思想   | 每个需求只表达一个思想                   |
| 可测量     | 条件和标准应明确可测量                   |
| 一致术语   | 使用一致的、已定义的术语                 |
| 无代词     | 避免使用"它"、"他们"等代词               |
| 无绝对词   | 避免使用"永远"、"总是"、"100%"等绝对词   |

### 示例

**请求：**

```json
{
    "content": "系统应当快速响应用户请求"
}
```

**成功响应（验证失败）：**

```json
{
    "success": true,
    "data": {
        "valid": false,
        "errors": [
            {
                "code": "VAGUE_TERM",
                "message": "使用了模糊术语 '快速'"
            }
        ],
        "warnings": [],
        "suggestions": ["使用具体的时间要求，如 '在 2 秒内'"],
        "autoFixSuggestions": ["将 '快速' 替换为具体的时间要求"]
    }
}
```

### 可能的错误

- `INVALID_CONTENT` - 内容为空

---

## 错误码说明

### 文件系统错误

| 错误码                   | 说明         | 建议操作                      |
| ------------------------ | ------------ | ----------------------------- |
| `FILE_NOT_FOUND`         | 文件未找到   | 检查文件路径，确认文件已创建  |
| `FILE_ALREADY_EXISTS`    | 文件已存在   | 使用 update_document 更新文件 |
| `FILE_READ_ERROR`        | 文件读取错误 | 检查文件权限                  |
| `FILE_WRITE_ERROR`       | 文件写入错误 | 检查目录和文件权限            |
| `DIRECTORY_CREATE_ERROR` | 目录创建错误 | 检查父目录权限                |
| `PERMISSION_ERROR`       | 权限错误     | 检查文件系统权限              |

### 验证错误

| 错误码                 | 说明           | 建议操作                       |
| ---------------------- | -------------- | ------------------------------ |
| `INVALID_FEATURE_NAME` | 无效的特性名称 | 使用 format_feature_name 转换  |
| `INVALID_CONTENT`      | 无效的内容     | 检查内容格式                   |
| `INVALID_DOC_TYPE`     | 无效的文档类型 | 使用 requirements/design/tasks |
| `EMPTY_CONTENT`        | 空内容         | 提供有效的文档内容             |
| `INVALID_PARAMETER`    | 无效的参数     | 检查参数值                     |

### 工作流程错误

| 错误码                 | 说明         | 建议操作                 |
| ---------------------- | ------------ | ------------------------ |
| `WORKFLOW_VIOLATION`   | 工作流程违规 | 遵循 需求→设计→任务 顺序 |
| `MISSING_REQUIREMENTS` | 缺少需求文档 | 先创建需求文档           |
| `MISSING_DESIGN`       | 缺少设计文档 | 先创建设计文档           |
| `MISSING_TASKS`        | 缺少任务列表 | 先创建任务列表           |

### 格式错误

| 错误码                       | 说明                 | 建议操作                  |
| ---------------------------- | -------------------- | ------------------------- |
| `INVALID_EARS_SYNTAX`        | 无效的 EARS 语法     | 使用 validate_ears 检查   |
| `INVALID_INCOSE_RULE`        | 违反 INCOSE 规则     | 使用 validate_incose 检查 |
| `INVALID_MARKDOWN`           | 无效的 Markdown 格式 | 检查 Markdown 语法        |
| `INVALID_DOCUMENT_STRUCTURE` | 文档结构错误         | 添加缺失的章节            |

### 通用错误

| 错误码                | 说明       | 建议操作           |
| --------------------- | ---------- | ------------------ |
| `UNKNOWN_ERROR`       | 未知错误   | 检查错误详情并重试 |
| `OPERATION_CANCELLED` | 操作已取消 | 重新执行操作       |

---

## 通用响应格式

所有工具的响应都遵循以下格式：

### 成功响应

```typescript
{
    success: true,
    data: T  // 具体的返回数据类型
}
```

### 错误响应

```typescript
{
    success: false,
    error: string  // 错误消息
}
```
