# 设计文档

## 概述

Kiro Spec MCP 服务是一个基于 Model Context Protocol 的服务器实现，为 AI 助手提供规范驱动开发工作流的工具集。该服务通过标准的 MCP 协议暴露 12 个工具，支持创建、读取、更新和验证 Kiro 风格的规范文档（Requirements、Design、Tasks）。

服务采用 TypeScript 实现，使用 `@modelcontextprotocol/sdk` 作为 MCP 协议的基础框架，通过 stdio 传输层与 AI 助手通信。所有规范文档存储在用户工作空间的 `.kiro/specs/{feature-name}/` 目录下，使用 Markdown 格式。

**核心特性：**

- 完整的 Kiro spec 工作流支持（Requirements → Design → Tasks）
- EARS 语法和 INCOSE 规则验证
- 正确性属性生成和管理
- 任务列表状态跟踪
- 工作流程顺序验证
- 文档完整性检查

## 架构

### 系统架构图

```mermaid
graph TB
    AI[AI 助手] -->|MCP 协议| Server[MCP 服务器]
    Server -->|stdio| Transport[传输层]
    Server --> Tools[工具管理器]
    Tools --> Create[创建工具]
    Tools --> Read[读取工具]
    Tools --> Update[更新工具]
    Tools --> Validate[验证工具]
    Create --> FS[文件系统]
    Read --> FS
    Update --> FS
    Validate --> FS
    FS -->|.kiro/specs/| Workspace[工作空间]
```

### 分层架构

```mermaid
graph TD
    A[协议层 - MCP SDK] --> B[工具层 - 12个MCP工具]
    B --> C[业务逻辑层]
    C --> D[文档管理器]
    C --> E[验证器]
    C --> F[格式化器]
    C --> G[内容生成器]
    D --> H[存储层 - 文件系统]
    E --> H
    F --> H
    G --> H
```

**层次说明：**

1. **协议层**: 使用 `@modelcontextprotocol/sdk` 处理 MCP 协议通信
2. **工具层**: 实现 12 个 MCP 工具，每个工具对应一个特定功能
3. **业务逻辑层**: 包含文档管理、验证、格式化和内容生成的核心逻辑
4. **存储层**: 封装文件系统操作，处理 Markdown 文件的读写

## 组件和接口

### 1. MCP 服务器组件

**职责**: 初始化 MCP 服务器，注册工具，处理请求

```typescript
interface MCPServer {
    // 启动服务器
    start(): Promise<void>;

    // 注册工具
    registerTool(tool: Tool): void;

    // 处理工具调用
    handleToolCall(name: string, args: unknown): Promise<ToolResult>;

    // 获取服务器信息
    getServerInfo(): ServerInfo;
}

interface ServerInfo {
    name: string;
    version: string;
    protocolVersion: string;
    capabilities: {
        tools: boolean;
        resources: boolean;
        prompts: boolean;
    };
}
```

### 2. 工具接口

每个工具实现统一的接口：

```typescript
interface Tool {
    // 工具名称
    name: string;

    // 工具描述
    description: string;

    // 输入参数 schema (JSON Schema)
    inputSchema: JSONSchema;

    // 执行工具
    execute(args: unknown): Promise<ToolResult>;

    // 验证输入参数
    validateInput(args: unknown): ValidationResult;
}

interface ToolResult {
    // 是否成功
    success: boolean;

    // 返回数据
    data?: unknown;

    // 错误信息
    error?: string;

    // 警告信息
    warnings?: string[];
}
```

**12个MCP工具列表：**

1. **create_spec** - 创建新规范（需求文档）
2. **read_requirements** - 读取需求文档
3. **create_design** - 创建设计文档
4. **read_design** - 读取设计文档
5. **create_tasks** - 创建任务列表
6. **read_tasks** - 读取任务列表
7. **update_document** - 更新任何文档
8. **list_specs** - 列出所有规范
9. **validate_spec** - 验证规范完整性
10. **format_feature_name** - 格式化特性名称为 kebab-case
11. **validate_ears** - 验证 EARS 语法
12. **validate_incose** - 验证 INCOSE 规则

### 3. 文档管理器

**职责**: 处理规范文档的创建、读取、更新操作

```typescript
interface DocumentManager {
    // 创建文档
    createDocument(
        featureName: string,
        docType: "requirements" | "design" | "tasks",
        content: string,
    ): Promise<DocumentResult>;

    // 读取文档
    readDocument(
        featureName: string,
        docType: "requirements" | "design" | "tasks",
    ): Promise<DocumentContent>;

    // 更新文档
    updateDocument(
        featureName: string,
        docType: "requirements" | "design" | "tasks",
        content: string,
    ): Promise<DocumentResult>;

    // 检查文档是否存在
    documentExists(
        featureName: string,
        docType: "requirements" | "design" | "tasks",
    ): Promise<boolean>;

    // 获取文档路径
    getDocumentPath(
        featureName: string,
        docType: "requirements" | "design" | "tasks",
    ): string;

    // 获取规范目录路径
    getSpecDirectory(featureName: string): string;
}

interface DocumentResult {
    success: boolean;
    filePath: string;
    message: string;
    error?: string;
}
```

### 4. 验证器组件

**职责**: 验证规范文档的完整性和工作流程顺序

```typescript
interface SpecValidator {
    // 验证规范完整性
    validateSpec(featureName: string): Promise<ValidationResult>;

    // 验证工作流程顺序
    validateWorkflow(featureName: string): Promise<ValidationResult>;

    // 验证 EARS 语法
    validateEARS(content: string): Promise<ValidationResult>;

    // 验证 INCOSE 规则
    validateINCOSE(content: string): Promise<ValidationResult>;

    // 验证文档结构
    validateDocumentStructure(
        content: string,
        docType: "requirements" | "design" | "tasks",
    ): Promise<ValidationResult>;
}

interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
    warnings: ValidationWarning[];
    suggestions?: string[];
}

interface ValidationError {
    code: string;
    message: string;
    line?: number;
    column?: number;
    context?: string;
}

interface ValidationWarning {
    code: string;
    message: string;
    line?: number;
    suggestion?: string;
}
```

### 5. 格式化器组件

**职责**: 格式化和转换文档内容

```typescript
interface Formatter {
    // 转换为 kebab-case
    toKebabCase(input: string): string;

    // 格式化需求文档
    formatRequirements(content: string): string;

    // 格式化设计文档
    formatDesign(content: string): string;

    // 格式化任务列表
    formatTasks(content: string): string;

    // 解析任务状态
    parseTaskStatus(content: string): TaskStatistics;

    // 提取术语
    extractTerms(content: string): string[];

    // 提取需求引用
    extractRequirementReferences(content: string): string[];

    // 格式化 EARS 语句
    formatEARSStatement(statement: string, pattern: EARSPattern): string;
}

interface TaskStatistics {
    total: number;
    completed: number;
    pending: number;
    optional: number;
    completionRate: number;
}

enum EARSPattern {
    Ubiquitous = "ubiquitous",
    EventDriven = "event-driven",
    StateDriven = "state-driven",
    UnwantedEvent = "unwanted-event",
    OptionalFeature = "optional-feature",
    Complex = "complex",
}
```

### 6. 文件系统操作器

**职责**: 封装所有文件系统操作

```typescript
interface FileSystemOperator {
    // 读取文件
    readFile(path: string): Promise<string>;

    // 写入文件
    writeFile(path: string, content: string): Promise<void>;

    // 检查文件是否存在
    fileExists(path: string): Promise<boolean>;

    // 创建目录
    createDirectory(path: string): Promise<void>;

    // 列出目录内容
    listDirectory(path: string): Promise<string[]>;

    // 获取文件信息
    getFileInfo(path: string): Promise<FileInfo>;

    // 删除文件
    deleteFile(path: string): Promise<void>;
}

interface FileInfo {
    path: string;
    size: number;
    createdAt: Date;
    modifiedAt: Date;
    isDirectory: boolean;
}
```

### 7. 规范列表管理器

**职责**: 管理和查询规范列表

```typescript
interface SpecListManager {
    // 列出所有规范
    listSpecs(): Promise<FeatureSpec[]>;

    // 获取规范详情
    getSpecDetails(featureName: string): Promise<SpecDetails>;

    // 搜索规范
    searchSpecs(query: string): Promise<FeatureSpec[]>;

    // 获取规范统计
    getSpecStatistics(): Promise<SpecStatistics>;
}

interface SpecDetails {
    name: string;
    path: string;
    completeness: {
        hasRequirements: boolean;
        hasDesign: boolean;
        hasTasks: boolean;
    };
    metadata: {
        requirementsSize?: number;
        designSize?: number;
        tasksSize?: number;
        totalTasks?: number;
        completedTasks?: number;
    };
    createdAt?: Date;
    updatedAt?: Date;
}

interface SpecStatistics {
    totalSpecs: number;
    completeSpecs: number;
    incompleteSpecs: number;
    totalTasks: number;
    completedTasks: number;
}
```

### 8. 内容生成器

**职责**: 生成规范文档的初始内容

```typescript
interface ContentGenerator {
    // 生成需求文档模板
    generateRequirementsTemplate(
        featureName: string,
        userIdea: string,
    ): Promise<string>;

    // 生成设计文档模板
    generateDesignTemplate(
        featureName: string,
        requirements: string,
    ): Promise<string>;

    // 生成任务列表模板
    generateTasksTemplate(featureName: string, design: string): Promise<string>;

    // 生成术语表
    generateGlossary(terms: string[]): string;

    // 生成正确性属性
    generateCorrectnessProperties(
        acceptanceCriteria: AcceptanceCriterion[],
    ): CorrectnessProperty[];
}

interface AcceptanceCriterion {
    id: string;
    statement: string;
    pattern: EARSPattern;
    testable: boolean;
}

interface CorrectnessProperty {
    id: number;
    name: string;
    statement: string;
    requirementRefs: string[];
}
```

## 数据模型

### 特性规范

```typescript
interface FeatureSpec {
    // 特性名称（kebab-case）
    name: string;

    // 规范路径
    path: string;

    // 文档完整性
    completeness: {
        hasRequirements: boolean;
        hasDesign: boolean;
        hasTasks: boolean;
    };

    // 创建时间
    createdAt?: Date;

    // 最后修改时间
    updatedAt?: Date;
}
```

### 文档内容

```typescript
interface DocumentContent {
    // 文件路径
    filePath: string;

    // 文档内容
    content: string;

    // 文档类型
    type: "requirements" | "design" | "tasks";

    // 元数据
    metadata?: {
        size: number;
        lines: number;
        isEmpty: boolean;
    };
}
```

### 工具参数模型

```typescript
// 创建规范工具参数
interface CreateSpecArgs {
    featureName: string;
    userIdea: string;
}

// 读取文档工具参数
interface ReadDocumentArgs {
    featureName: string;
}

// 创建设计工具参数
interface CreateDesignArgs {
    featureName: string;
    designContent: string;
}

// 创建任务列表工具参数
interface CreateTasksArgs {
    featureName: string;
    tasksContent: string;
}

// 更新文档工具参数
interface UpdateDocumentArgs {
    featureName: string;
    docType: "requirements" | "design" | "tasks";
    content: string;
}

// 验证规范工具参数
interface ValidateSpecArgs {
    featureName: string;
}

// 格式化特性名称工具参数
interface FormatFeatureNameArgs {
    input: string;
}

// 验证 EARS 工具参数
interface ValidateEARSArgs {
    content: string;
}

// 验证 INCOSE 工具参数
interface ValidateINCOSEArgs {
    content: string;
}
```

### 需求文档结构

```typescript
interface RequirementsDocument {
    // 简介
    introduction: string;

    // 术语表
    glossary: GlossaryEntry[];

    // 需求列表
    requirements: Requirement[];
}

interface GlossaryEntry {
    term: string;
    definition: string;
}

interface Requirement {
    id: string;
    userStory: UserStory;
    acceptanceCriteria: AcceptanceCriterion[];
}

interface UserStory {
    role: string;
    feature: string;
    benefit: string;
}
```

### 设计文档结构

```typescript
interface DesignDocument {
    // 概述
    overview: string;

    // 架构
    architecture: string;

    // 组件和接口
    components: Component[];

    // 数据模型
    dataModels: DataModel[];

    // 正确性属性
    correctnessProperties: CorrectnessProperty[];

    // 错误处理
    errorHandling: string;

    // 测试策略
    testingStrategy: TestingStrategy;
}

interface Component {
    name: string;
    responsibility: string;
    interfaces: string[];
}

interface DataModel {
    name: string;
    fields: Field[];
}

interface Field {
    name: string;
    type: string;
    description: string;
    required: boolean;
}

interface TestingStrategy {
    unitTests: string[];
    propertyTests: PropertyTest[];
    integrationTests: string[];
}

interface PropertyTest {
    propertyId: number;
    propertyName: string;
    requirementRefs: string[];
}
```

### 任务列表结构

```typescript
interface TasksDocument {
    tasks: Task[];
}

interface Task {
    id: string;
    description: string;
    completed: boolean;
    optional: boolean;
    subtasks?: Subtask[];
    requirementRefs: string[];
}

interface Subtask {
    description: string;
    completed: boolean;
}
```

## 正确性属性

_属性是一个特征或行为，应该在系统的所有有效执行中保持为真——本质上是关于系统应该做什么的形式化陈述。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。_

### 属性反思

在定义正确性属性之前，我们需要识别和消除冗余：

**冗余分析：**

1. 文件创建属性（1.1, 4.1, 7.1）可以合并为一个通用的"文档创建"属性
2. 文件读取属性（3.1, 6.1, 9.1）可以合并为一个通用的"文档读取往返"属性
3. 文档结构验证属性（1.2, 4.2）可以合并为"文档包含必需章节"属性
4. 重复创建错误属性（1.4, 4.4, 7.5）可以合并为一个通用属性
5. 返回数据结构属性（3.5, 6.5, 9.5）可以合并为一个通用属性

**保留的独特属性：**

- 名称转换（1.3）- 独特的字符串转换逻辑
- EARS 语法验证（2.1, 2.2）- 特定的语法规则
- 术语表完整性（2.3, 2.4）- 独特的文档完整性检查
- INCOSE 自动修正（2.5）- 独特的自动修正逻辑
- 正确性属性格式（5.1-5.5）- 设计文档特有的要求
- Mermaid 图表保留（6.4）- 特殊内容处理
- 任务格式（7.2, 7.3）- 任务列表特有格式
- 需求引用（8.1-8.5）- 任务列表特有的引用系统
- 任务状态解析（9.3）- 任务列表特有的状态管理
- 文档更新（10.1, 10.2）- 更新操作的独特逻辑
- 目录扫描（11.1, 11.2）- 列表操作的独特逻辑
- 工作流程验证（12.1）- 独特的顺序验证逻辑

### 文档创建属性

Property 1: 文档创建路径正确性
*对于任何*有效的特性名称和文档类型（requirements、design、tasks），创建文档应该在路径 `.kiro/specs/{feature-name}/{docType}.md` 创建文件
**验证需求: Requirements 1.1, 4.1, 7.1**

Property 2: 文档包含必需章节
*对于任何*创建的文档，文档内容应该包含其文档类型所需的所有必需章节（需求文档需要简介、术语表、需求；设计文档需要概述、架构等；任务列表需要任务项）
**验证需求: Requirements 1.2, 4.2**

Property 3: 特性名称 kebab-case 转换
*对于任何*包含空格或特殊字符的输入字符串，转换后的特性名称应该符合 kebab-case 格式（小写字母、数字和连字符）
**验证需求: Requirements 1.3**

Property 4: 重复创建拒绝
*对于任何*已存在的规范文档，尝试再次创建相同文档应该返回错误而不覆盖现有文件
**验证需求: Requirements 1.4, 4.4, 7.5**

### 文档读取属性

Property 5: 文档读取往返一致性
*对于任何*创建的文档，读取该文档应该返回与写入时完全相同的内容
**验证需求: Requirements 3.1, 6.1, 9.1**

Property 6: 读取返回结构完整性
*对于任何*成功的文档读取操作，返回的数据应该包含文件路径、内容和元数据字段
**验证需求: Requirements 3.5, 6.5, 9.5**

Property 7: Mermaid 图表保留
*对于任何*包含 Mermaid 代码块的设计文档，读取后的内容应该保留原始的 Mermaid 语法不变
**验证需求: Requirements 6.4**

### EARS 和 INCOSE 属性

Property 8: EARS 模式合规性
*对于任何*生成的验收标准，每个标准应该匹配 EARS 六种模式之一（Ubiquitous、Event-driven、State-driven、Unwanted event、Optional feature、Complex）
**验证需求: Requirements 2.1**

Property 9: Complex 模式子句顺序
*对于任何*使用 Complex EARS 模式的验收标准，子句顺序应该严格遵循 WHERE → WHILE → WHEN/IF → THE → SHALL
**验证需求: Requirements 2.2**

Property 10: 术语表完整性
*对于任何*包含技术术语或系统名称的需求文档，所有术语和系统名称都应该在术语表部分有明确定义
**验证需求: Requirements 2.3, 2.4**

Property 11: INCOSE 规则自动修正
*对于任何*违反 INCOSE 质量规则的输入验收标准，系统应该自动修正为符合规则的表述（主动语态、无模糊术语、无逃避条款等）
**验证需求: Requirements 2.5**

### 正确性属性格式属性

Property 12: 正确性属性通用量化
*对于任何*设计文档中的正确性属性，每个属性应该包含明确的"for all"或"对于任何"通用量化语句
**验证需求: Requirements 5.1**

Property 13: 正确性属性需求引用
*对于任何*设计文档中的正确性属性，每个属性应该使用格式"**验证需求: Requirements X.Y**"引用至少一个原始需求
**验证需求: Requirements 5.2**

Property 14: 不可测试标准说明
*对于任何*标记为不可测试的验收标准，设计文档应该在正确性属性章节中明确说明该标准不适用于自动化测试
**验证需求: Requirements 5.3**

Property 15: 属性合并引用完整性
*对于任何*由多个验收标准合并而成的正确性属性，该属性应该引用所有相关的需求编号
**验证需求: Requirements 5.4**

Property 16: 正确性属性章节说明文本
*对于任何*包含正确性属性章节的设计文档，章节开头应该包含属性定义的标准说明文本
**验证需求: Requirements 5.5**

### 任务列表属性

Property 17: 任务复选框格式
*对于任何*任务列表中的任务项，每个任务应该使用 Markdown 复选框格式 `- [ ]` 或 `- [x]`
**验证需求: Requirements 7.2**

Property 18: 可选任务标记
*对于任何*标记为可选的任务，任务描述后应该包含 `*` 标记
**验证需求: Requirements 7.3**

Property 19: 任务需求引用格式
*对于任何*任务列表中的任务项，每个任务应该在子项中使用格式"_需求: X.Y_"引用至少一个相关需求
**验证需求: Requirements 8.1**

Property 20: 多需求引用格式
*对于任何*涉及多个需求的任务，需求引用应该列出所有相关需求编号，格式为"_需求: X.Y, A.B, C.D_"
**验证需求: Requirements 8.2**

Property 21: 测试任务属性引用
*对于任何*测试相关的可选任务，任务应该引用对应的正确性属性编号
**验证需求: Requirements 8.3**

Property 22: 检查点任务固定文本
*对于任何*检查点任务，任务描述应该使用固定文本"确保所有测试通过，如有问题请询问用户"
**验证需求: Requirements 8.4**

Property 23: 需求覆盖完整性
*对于任何*完整的任务列表，需求文档中的每个需求编号都应该至少被一个任务引用
**验证需求: Requirements 8.5**

Property 24: 任务状态解析准确性
*对于任何*包含不同状态任务的任务列表，系统应该正确识别和统计已完成（`- [x]`）和未完成（`- [ ]`）的任务数量
**验证需求: Requirements 9.3**

Property 25: 任务统计信息完整性
*对于任何*成功读取的任务列表，返回的数据应该包含总任务数、已完成数、待办数和可选任务数的统计信息
**验证需求: Requirements 9.5**

### 文档更新属性

Property 26: 文档更新覆盖一致性
*对于任何*现有文档，更新操作应该完全覆盖原有内容，读取更新后的文档应该返回新内容
**验证需求: Requirements 10.1**

Property 27: 文档类型路由正确性
*对于任何*文档类型（requirements、design、tasks），更新操作应该修改正确的 `.md` 文件
**验证需求: Requirements 10.2**

Property 28: 更新返回信息完整性
*对于任何*成功的更新操作，返回的数据应该包含确认信息和更新后的文件路径
**验证需求: Requirements 10.4**

### 规范列表和验证属性

Property 29: 规范列表完整性
*对于任何*包含规范子目录的 `.kiro/specs/` 目录，列出规范应该返回所有子目录的名称
**验证需求: Requirements 11.1, 11.2**

Property 30: 规范列表状态准确性
*对于任何*列出的规范，返回的数据应该准确反映该规范的文档完整性状态（是否包含 requirements、design、tasks）
**验证需求: Requirements 11.5**

Property 31: 工作流程顺序验证
*对于任何*规范，如果设计文档存在但需求文档不存在，或任务列表存在但设计文档不存在，验证应该返回工作流程顺序错误
**验证需求: Requirements 12.1**

Property 32: 规范验证摘要完整性
*对于任何*通过验证的完整规范，验证结果应该包含成功信息和所有三个文档的摘要信息
**验证需求: Requirements 12.5**

## 错误处理

### 错误类型

```typescript
enum ErrorCode {
    // 文件系统错误
    FILE_NOT_FOUND = "FILE_NOT_FOUND",
    FILE_ALREADY_EXISTS = "FILE_ALREADY_EXISTS",
    FILE_READ_ERROR = "FILE_READ_ERROR",
    FILE_WRITE_ERROR = "FILE_WRITE_ERROR",
    DIRECTORY_CREATE_ERROR = "DIRECTORY_CREATE_ERROR",

    // 验证错误
    INVALID_FEATURE_NAME = "INVALID_FEATURE_NAME",
    INVALID_CONTENT = "INVALID_CONTENT",
    INVALID_DOC_TYPE = "INVALID_DOC_TYPE",
    EMPTY_CONTENT = "EMPTY_CONTENT",

    // 工作流程错误
    WORKFLOW_VIOLATION = "WORKFLOW_VIOLATION",
    MISSING_REQUIREMENTS = "MISSING_REQUIREMENTS",
    MISSING_DESIGN = "MISSING_DESIGN",

    // 格式错误
    INVALID_EARS_SYNTAX = "INVALID_EARS_SYNTAX",
    INVALID_INCOSE_RULE = "INVALID_INCOSE_RULE",
    INVALID_MARKDOWN = "INVALID_MARKDOWN",

    // 通用错误
    UNKNOWN_ERROR = "UNKNOWN_ERROR",
}

interface MCPError {
    code: ErrorCode;
    message: string;
    details?: unknown;
}
```

### 错误处理策略

1. **文件系统错误**: 捕获并转换为友好的错误消息
    - 文件不存在：提示文件路径和建议操作
    - 文件已存在：提示使用更新操作而非创建
    - 权限错误：提示检查文件系统权限

2. **验证错误**: 提供详细的验证失败原因和修正建议
    - EARS 语法错误：指出具体的语法问题和正确模式
    - INCOSE 规则违反：说明违反的规则和修正方法
    - 文档结构错误：列出缺失的必需章节

3. **工作流程错误**: 明确指出违反的工作流程规则
    - 顺序错误：说明正确的文档创建顺序
    - 依赖缺失：指出需要先创建的文档

4. **格式错误**: 指出具体的格式问题位置和修正方法
    - Markdown 格式错误：指出行号和具体问题
    - 任务格式错误：说明正确的复选框格式

### 错误恢复机制

```typescript
interface ErrorRecovery {
    // 尝试自动修复
    attemptAutoFix(error: MCPError): Promise<FixResult>;

    // 提供修复建议
    suggestFix(error: MCPError): string[];

    // 回滚操作
    rollback(operation: string): Promise<void>;
}

interface FixResult {
    fixed: boolean;
    message: string;
    appliedFixes: string[];
}
```

## 测试策略

### 单元测试

使用 Jest 进行单元测试，覆盖以下模块：

1. **格式化器测试**
    - kebab-case 转换逻辑
    - 文档格式化功能
    - 任务状态解析
    - 术语提取
    - 需求引用提取

2. **验证器测试**
    - EARS 语法验证
    - INCOSE 规则验证
    - 工作流程顺序验证
    - 文档结构验证

3. **文档管理器测试**
    - 文档创建逻辑
    - 文档读取逻辑
    - 文档更新逻辑
    - 路径生成逻辑

4. **文件系统操作器测试**
    - 文件读写操作
    - 目录创建和列表
    - 文件存在性检查

5. **内容生成器测试**
    - 需求文档模板生成
    - 设计文档模板生成
    - 任务列表模板生成
    - 术语表生成
    - 正确性属性生成

### 基于属性的测试

使用 `fast-check` 库进行基于属性的测试，每个测试运行至少 100 次迭代。每个属性测试必须使用注释标记对应的设计文档属性：

```typescript
// **Feature: kiro-spec-mcp-service, Property 1: 文档创建路径正确性**
it("should create document at correct path", () => {
    fc.assert(
        fc.property(
            featureNameArbitrary,
            docTypeArbitrary,
            (featureName, docType) => {
                const result = await documentManager.createDocument(
                    featureName,
                    docType,
                    "test content",
                );
                const expectedPath = `.kiro/specs/${featureName}/${docType}.md`;
                expect(result.filePath).toBe(expectedPath);
                expect(await fs.fileExists(expectedPath)).toBe(true);
            },
        ),
        { numRuns: 100 },
    );
});
```

**属性测试覆盖：**

1. **文档创建属性测试** (Property 1-4)
    - Property 1: 文档创建路径正确性
    - Property 2: 文档包含必需章节
    - Property 3: 特性名称 kebab-case 转换
    - Property 4: 重复创建拒绝

2. **文档读取属性测试** (Property 5-7)
    - Property 5: 文档读取往返一致性
    - Property 6: 读取返回结构完整性
    - Property 7: Mermaid 图表保留

3. **EARS 和 INCOSE 属性测试** (Property 8-11)
    - Property 8: EARS 模式合规性
    - Property 9: Complex 模式子句顺序
    - Property 10: 术语表完整性
    - Property 11: INCOSE 规则自动修正

4. **正确性属性格式测试** (Property 12-16)
    - Property 12: 正确性属性通用量化
    - Property 13: 正确性属性需求引用
    - Property 14: 不可测试标准说明
    - Property 15: 属性合并引用完整性
    - Property 16: 正确性属性章节说明文本

5. **任务列表属性测试** (Property 17-25)
    - Property 17: 任务复选框格式
    - Property 18: 可选任务标记
    - Property 19: 任务需求引用格式
    - Property 20: 多需求引用格式
    - Property 21: 测试任务属性引用
    - Property 22: 检查点任务固定文本
    - Property 23: 需求覆盖完整性
    - Property 24: 任务状态解析准确性
    - Property 25: 任务统计信息完整性

6. **文档更新属性测试** (Property 26-28)
    - Property 26: 文档更新覆盖一致性
    - Property 27: 文档类型路由正确性
    - Property 28: 更新返回信息完整性

7. **规范列表和验证属性测试** (Property 29-32)
    - Property 29: 规范列表完整性
    - Property 30: 规范列表状态准确性
    - Property 31: 工作流程顺序验证
    - Property 32: 规范验证摘要完整性

### 集成测试

测试完整的工作流程：

1. **基本工作流程测试**
    - 创建需求 → 读取需求 → 验证规范
    - 创建需求 → 创建设计 → 读取设计 → 验证规范
    - 创建需求 → 创建设计 → 创建任务 → 读取任务 → 验证规范

2. **更新工作流程测试**
    - 创建规范 → 更新需求 → 读取需求 → 验证一致性
    - 创建完整规范 → 更新设计 → 验证正确性属性
    - 创建完整规范 → 更新任务 → 验证任务引用

3. **列表和搜索测试**
    - 创建多个规范 → 列出规范 → 验证列表完整性
    - 创建不同状态的规范 → 验证状态准确性
    - 创建规范 → 搜索规范 → 验证搜索结果

4. **错误处理测试**
    - 尝试创建重复规范 → 验证错误信息
    - 尝试读取不存在的文档 → 验证错误信息
    - 违反工作流程顺序 → 验证错误信息

5. **边界条件测试**
    - 空内容处理
    - 超长特性名称
    - 特殊字符处理
    - 大文件处理

### 测试数据生成器

为基于属性的测试创建智能生成器：

```typescript
// 生成有效的特性名称
const featureNameArbitrary = fc
    .string({
        minLength: 1,
        maxLength: 100,
    })
    .filter((s) => s.trim().length > 0);

// 生成包含特殊字符的字符串（用于测试 kebab-case 转换）
const specialCharsArbitrary = fc
    .string()
    .map((s) => s.replace(/[a-z0-9-]/gi, " "));

// 生成文档类型
const docTypeArbitrary = fc.constantFrom(
    "requirements" as const,
    "design" as const,
    "tasks" as const,
);

// 生成 EARS 模式的验收标准
const earsPatternArbitrary = fc.constantFrom(
    EARSPattern.Ubiquitous,
    EARSPattern.EventDriven,
    EARSPattern.StateDriven,
    EARSPattern.UnwantedEvent,
    EARSPattern.OptionalFeature,
    EARSPattern.Complex,
);

// 生成验收标准
const acceptanceCriterionArbitrary = fc.record({
    id: fc.string(),
    statement: fc.string({ minLength: 10 }),
    pattern: earsPatternArbitrary,
    testable: fc.boolean(),
});

// 生成任务列表内容
const taskListArbitrary = fc.array(
    fc.record({
        checked: fc.boolean(),
        optional: fc.boolean(),
        description: fc.string({ minLength: 5 }),
        requirements: fc.array(fc.string(), { minLength: 1, maxLength: 5 }),
    }),
    { minLength: 1, maxLength: 20 },
);

// 生成包含 Mermaid 图表的内容
const mermaidContentArbitrary = fc
    .string()
    .map(
        (content) =>
            `${content}\n\`\`\`mermaid\ngraph TD\n  A --> B\n\`\`\`\n${content}`,
    );

// 生成需求文档内容
const requirementsContentArbitrary = fc.record({
    introduction: fc.string({ minLength: 50 }),
    glossary: fc.array(
        fc.record({
            term: fc.string(),
            definition: fc.string(),
        }),
    ),
    requirements: fc.array(acceptanceCriterionArbitrary),
});
```

### 测试覆盖率目标

- **单元测试覆盖率**: 至少 80%
- **属性测试覆盖率**: 所有 32 个正确性属性
- **集成测试覆盖率**: 所有主要工作流程
- **边界条件测试**: 所有已知边界情况

## 技术栈

### 核心依赖

- **运行时**: Node.js 18+ (LTS)
- **语言**: TypeScript 5+
- **MCP SDK**: `@modelcontextprotocol/sdk` ^1.0.0
- **文件系统**: Node.js `fs/promises` (内置)
- **路径处理**: Node.js `path` (内置)

### 开发依赖

- **测试框架**: Jest ^29.0.0
- **属性测试**: fast-check ^3.0.0
- **类型定义**: @types/node, @types/jest
- **代码质量**: ESLint ^8.0.0, Prettier ^3.0.0
- **构建工具**: TypeScript Compiler (tsc)
- **打包工具**: esbuild (可选，用于优化打包)

### 项目结构

```bash
kiro-spec-mcp-server/
├── src/
│   ├── index.ts                 # 服务器入口
│   ├── server/
│   │   ├── mcp-server.ts       # MCP 服务器实现
│   │   └── tool-registry.ts    # 工具注册器
│   ├── tools/
│   │   ├── create-spec.ts      # 创建规范工具
│   │   ├── read-requirements.ts
│   │   ├── create-design.ts
│   │   ├── read-design.ts
│   │   ├── create-tasks.ts
│   │   ├── read-tasks.ts
│   │   ├── update-document.ts
│   │   ├── list-specs.ts
│   │   ├── validate-spec.ts
│   │   ├── format-feature-name.ts
│   │   ├── validate-ears.ts
│   │   └── validate-incose.ts
│   ├── core/
│   │   ├── document-manager.ts
│   │   ├── spec-validator.ts
│   │   ├── formatter.ts
│   │   ├── content-generator.ts
│   │   ├── file-system.ts
│   │   └── spec-list-manager.ts
│   ├── models/
│   │   ├── feature-spec.ts
│   │   ├── document.ts
│   │   ├── validation.ts
│   │   └── errors.ts
│   └── utils/
│       ├── kebab-case.ts
│       ├── markdown-parser.ts
│       └── ears-patterns.ts
├── tests/
│   ├── unit/
│   │   ├── formatter.test.ts
│   │   ├── validator.test.ts
│   │   └── document-manager.test.ts
│   ├── property/
│   │   ├── document-creation.test.ts
│   │   ├── document-reading.test.ts
│   │   ├── ears-incose.test.ts
│   │   ├── task-list.test.ts
│   │   └── workflow.test.ts
│   └── integration/
│       ├── full-workflow.test.ts
│       └── error-handling.test.ts
├── package.json
├── tsconfig.json
├── jest.config.js
├── .eslintrc.js
├── .prettierrc
└── README.md
```

## 部署和使用

### 安装

#### 从 npm 安装

```bash
npm install -g kiro-spec-mcp-server
```

#### 从源码构建

```bash
git clone https://github.com/your-org/kiro-spec-mcp-server.git
cd kiro-spec-mcp-server
npm install
npm run build
npm link
```

### 配置

#### MCP 客户端配置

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

#### 环境变量

- `WORKSPACE_PATH`: 工作空间根目录路径（必需）
- `LOG_LEVEL`: 日志级别（debug, info, warn, error），默认 info
- `SPECS_DIR`: 规范目录名称，默认 `.kiro/specs`

### 工具列表

#### 1. create_spec

创建新规范（需求文档）

**输入参数：**

```json
{
    "featureName": "user-authentication",
    "userIdea": "用户登录和注册功能"
}
```

**返回：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/requirements.md",
        "message": "需求文档创建成功"
    }
}
```

#### 2. read_requirements

读取需求文档

**输入参数：**

```json
{
    "featureName": "user-authentication"
}
```

**返回：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/requirements.md",
        "content": "# 需求文档\n\n...",
        "metadata": {
            "size": 1024,
            "lines": 50,
            "isEmpty": false
        }
    }
}
```

#### 3. create_design

创建设计文档

**输入参数：**

```json
{
    "featureName": "user-authentication",
    "designContent": "# 设计文档\n\n..."
}
```

#### 4. read_design

读取设计文档

**输入参数：**

```json
{
    "featureName": "user-authentication"
}
```

#### 5. create_tasks

创建任务列表

**输入参数：**

```json
{
    "featureName": "user-authentication",
    "tasksContent": "# 实现计划\n\n- [ ] 1. 实现用户模型\n..."
}
```

#### 6. read_tasks

读取任务列表

**输入参数：**

```json
{
    "featureName": "user-authentication"
}
```

**返回：**

```json
{
    "success": true,
    "data": {
        "filePath": ".kiro/specs/user-authentication/tasks.md",
        "content": "...",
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

#### 7. update_document

更新任何文档

**输入参数：**

```json
{
    "featureName": "user-authentication",
    "docType": "requirements",
    "content": "# 更新后的需求文档\n\n..."
}
```

#### 8. list_specs

列出所有规范

**输入参数：** 无

**返回：**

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
                    "hasTasks": false
                }
            }
        ],
        "statistics": {
            "totalSpecs": 5,
            "completeSpecs": 2,
            "incompleteSpecs": 3
        }
    }
}
```

#### 9. validate_spec

验证规范完整性

**输入参数：**

```json
{
    "featureName": "user-authentication"
}
```

**返回：**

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

#### 10. format_feature_name

格式化特性名称为 kebab-case

**输入参数：**

```json
{
    "input": "User Authentication Feature"
}
```

**返回：**

```json
{
    "success": true,
    "data": {
        "formatted": "user-authentication-feature"
    }
}
```

#### 11. validate_ears

验证 EARS 语法

**输入参数：**

```json
{
    "content": "WHEN 用户点击登录按钮 THEN 系统应当验证用户凭据"
}
```

**返回：**

```json
{
    "success": true,
    "data": {
        "valid": true,
        "pattern": "event-driven",
        "errors": [],
        "warnings": []
    }
}
```

#### 12. validate_incose

验证 INCOSE 规则

**输入参数：**

```json
{
    "content": "系统应当快速响应用户请求"
}
```

**返回：**

```json
{
    "success": false,
    "data": {
        "valid": false,
        "errors": [
            {
                "code": "VAGUE_TERM",
                "message": "使用了模糊术语 '快速'",
                "suggestion": "使用具体的时间要求，如 '在 2 秒内'"
            }
        ]
    }
}
```

### 使用示例

#### 完整工作流程

```typescript
// 1. 创建规范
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

// 3. 创建设计
await mcpClient.callTool("kiro-spec", "create_design", {
    featureName: "user-auth",
    designContent: generateDesign(requirements.data.content),
});

// 4. 创建任务
await mcpClient.callTool("kiro-spec", "create_tasks", {
    featureName: "user-auth",
    tasksContent: generateTasks(design.data.content),
});

// 5. 验证规范
const validation = await mcpClient.callTool("kiro-spec", "validate_spec", {
    featureName: "user-auth",
});

console.log("规范验证结果:", validation.data);
```

## 性能考虑

### 文件系统优化

1. **缓存策略**: 对频繁读取的文档内容进行内存缓存
2. **批量操作**: 支持批量读取多个文档
3. **异步 I/O**: 所有文件操作使用异步 API
4. **流式处理**: 对大文件使用流式读取

### 内存管理

1. **限制文档大小**: 单个文档最大 10MB
2. **及时释放**: 处理完成后及时释放大对象
3. **分页加载**: 对大型规范列表进行分页

### 响应时间目标

- 文档创建: < 500ms
- 文档读取: < 200ms
- 文档更新: < 500ms
- 列表操作: < 1s
- 验证操作: < 2s

## 安全考虑

### 路径安全

1. **路径验证**: 验证所有文件路径，防止路径遍历攻击
2. **工作空间限制**: 所有操作限制在配置的工作空间内
3. **文件名过滤**: 过滤危险的文件名字符

### 输入验证

1. **参数验证**: 使用 JSON Schema 验证所有输入参数
2. **内容过滤**: 过滤潜在的恶意内容
3. **大小限制**: 限制输入内容的大小

### 错误信息

1. **信息脱敏**: 错误信息不暴露敏感路径
2. **详细日志**: 详细错误记录到日志文件
3. **用户友好**: 向用户返回友好的错误提示

## 扩展性

### 插件系统

预留插件接口，支持：

- 自定义文档模板
- 自定义验证规则
- 自定义格式化器
- 自定义内容生成器

### 多语言支持

设计支持多语言的文档生成：

- 中文（默认）
- 英文
- 其他语言（通过配置）

### 自定义工作流

支持用户自定义工作流程：

- 自定义文档类型
- 自定义验证规则
- 自定义文档顺序

## 维护和监控

### 日志记录

```typescript
interface Logger {
    debug(message: string, context?: unknown): void;
    info(message: string, context?: unknown): void;
    warn(message: string, context?: unknown): void;
    error(message: string, error?: Error, context?: unknown): void;
}
```

### 监控指标

- 工具调用次数
- 平均响应时间
- 错误率
- 文档创建/更新频率
- 规范完成率

### 健康检查

提供健康检查端点：

- 文件系统可访问性
- 工作空间路径有效性
- 内存使用情况
- 服务运行时长
