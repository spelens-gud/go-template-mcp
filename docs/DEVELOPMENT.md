# 开发文档

本文档提供 Kiro Spec MCP Server 的开发指南，包括项目结构、开发环境设置、测试运行和贡献指南。

## 目录

- [项目结构](#项目结构)
- [开发环境设置](#开发环境设置)
- [构建和运行](#构建和运行)
- [测试](#测试)
- [代码规范](#代码规范)
- [贡献指南](#贡献指南)

---

## 项目结构

```text
kiro-spec-mcp-server/
├── src/                          # 源代码目录
│   ├── index.ts                  # 服务器入口和导出
│   ├── server/                   # MCP 服务器实现
│   │   ├── index.ts              # 服务器模块导出
│   │   ├── mcp-server.ts         # MCP 服务器核心实现
│   │   └── tool-registry.ts      # 工具注册器
│   ├── tools/                    # MCP 工具实现
│   │   ├── index.ts              # 工具模块导出
│   │   ├── create-spec.ts        # 创建规范工具
│   │   ├── read-requirements.ts  # 读取需求工具
│   │   ├── create-design.ts      # 创建设计工具
│   │   ├── read-design.ts        # 读取设计工具
│   │   ├── create-tasks.ts       # 创建任务工具
│   │   ├── read-tasks.ts         # 读取任务工具
│   │   ├── update-document.ts    # 更新文档工具
│   │   ├── list-specs.ts         # 列出规范工具
│   │   ├── validate-spec.ts      # 验证规范工具
│   │   ├── format-feature-name.ts # 格式化名称工具
│   │   ├── validate-ears.ts      # 验证 EARS 工具
│   │   └── validate-incose.ts    # 验证 INCOSE 工具
│   ├── core/                     # 核心业务逻辑
│   │   ├── index.ts              # 核心模块导出
│   │   ├── document-manager.ts   # 文档管理器
│   │   ├── spec-validator.ts     # 规范验证器
│   │   ├── spec-list-manager.ts  # 规范列表管理器
│   │   ├── formatter.ts          # 格式化器
│   │   ├── content-generator.ts  # 内容生成器
│   │   ├── file-system.ts        # 文件系统操作器
│   │   ├── error-recovery.ts     # 错误恢复机制
│   │   └── logger.ts             # 日志记录器
│   ├── models/                   # 数据模型定义
│   │   ├── index.ts              # 模型模块导出
│   │   ├── document.ts           # 文档相关类型
│   │   ├── document-structure.ts # 文档结构类型
│   │   ├── feature-spec.ts       # 特性规范类型
│   │   ├── tool-params.ts        # 工具参数类型和 Schema
│   │   ├── validation.ts         # 验证相关类型
│   │   └── errors.ts             # 错误类型和工厂方法
│   └── utils/                    # 工具函数
│       ├── index.ts              # 工具模块导出
│       ├── kebab-case.ts         # kebab-case 转换
│       ├── ears-patterns.ts      # EARS 模式验证
│       └── markdown-parser.ts    # Markdown 解析
├── tests/                        # 测试目录
│   ├── unit/                     # 单元测试
│   ├── property/                 # 属性测试
│   └── integration/              # 集成测试
├── docs/                         # 文档目录
│   ├── API.md                    # API 文档
│   └── DEVELOPMENT.md            # 开发文档
├── dist/                         # 编译输出目录
├── coverage/                     # 测试覆盖率报告
├── package.json                  # 项目配置
├── tsconfig.json                 # TypeScript 配置
├── jest.config.mjs               # Jest 测试配置
├── eslint.config.mts             # ESLint 配置
├── .prettierrc                   # Prettier 配置
└── README.md                     # 项目说明
```

### 目录说明

#### src/server/

MCP 服务器的核心实现，负责：

- 初始化 MCP 服务器实例
- 注册所有工具
- 处理工具调用请求
- 管理 stdio 传输层

#### src/tools/

12 个 MCP 工具的实现，每个工具包含：

- 工具名称和描述常量
- 参数 Schema 定义
- 参数验证函数
- 执行函数

#### src/core/

核心业务逻辑组件：

- `document-manager.ts` - 文档的创建、读取、更新操作
- `spec-validator.ts` - EARS、INCOSE 和工作流程验证
- `spec-list-manager.ts` - 规范列表和统计管理
- `formatter.ts` - 文档格式化和任务状态解析
- `content-generator.ts` - 文档模板生成
- `file-system.ts` - 基础文件系统操作封装
- `cached-file-system.ts` - 带缓存的文件系统操作器
- `optimized-file-system.ts` - 优化的文件系统操作器（整合缓存、流式和批量操作）
- `batch-operations.ts` - 批量文件操作（并发控制）
- `stream-operations.ts` - 流式文件操作（大文件处理）
- `cache.ts` - LRU 缓存实现
- `error-recovery.ts` - 错误恢复机制
- `logger.ts` - 日志记录

#### src/models/

TypeScript 类型定义和数据模型：

- 文档类型和结构
- 工具参数接口和 JSON Schema
- 验证结果类型
- 错误类型和工厂方法

#### src/utils/

通用工具函数：

- kebab-case 字符串转换
- EARS 模式识别和验证
- Markdown 解析辅助

---

## 开发环境设置

### 系统要求

- Node.js >= 18.0.0
- npm >= 9.0.0 或 pnpm >= 8.0.0
- Git

### 安装步骤

1. **克隆仓库**

```bash
git clone https://github.com/Anniext/kiro-spec-mcp-server.git
cd kiro-spec-mcp-server
```

2. **安装依赖**

```bash
npm install
# 或使用 pnpm
pnpm install
```

3. **验证安装**

```bash
# 运行类型检查
npm run typecheck

# 运行测试
npm test

# 运行代码检查
npm run lint
```

### 推荐的 IDE 设置

#### VS Code

推荐安装以下扩展：

- ESLint
- Prettier - Code formatter
- TypeScript and JavaScript Language Features

`.vscode/settings.json` 推荐配置：

```json
{
    "editor.formatOnSave": true,
    "editor.defaultFormatter": "esbenp.prettier-vscode",
    "editor.codeActionsOnSave": {
        "source.fixAll.eslint": "explicit"
    },
    "typescript.tsdk": "node_modules/typescript/lib"
}
```

---

## 构建和运行

### 开发模式

使用 tsx 进行热重载开发：

```bash
npm run dev
```

### 构建

编译 TypeScript 到 JavaScript：

```bash
npm run build
```

编译输出到 `dist/` 目录。

### 运行

```bash
# 直接运行编译后的代码
npm start

# 或者
node dist/index.js
```

### 环境变量

| 变量名           | 说明         | 默认值      |
| ---------------- | ------------ | ----------- |
| `WORKSPACE_PATH` | 工作空间路径 | 当前目录    |
| `LOG_LEVEL`      | 日志级别     | info        |
| `SPECS_DIR`      | 规范目录名   | .kiro/specs |

---

## 测试

### 测试框架

- **Jest** - 测试运行器
- **fast-check** - 属性测试库

### 运行测试

```bash
# 运行所有测试
npm test

# 监听模式
npm run test:watch

# 生成覆盖率报告
npm run test:cov

# 仅运行属性测试
npm run test:property
```

### 测试目录结构

```text
tests/
├── unit/           # 单元测试
│   └── *.test.ts
├── property/       # 属性测试
│   └── *.test.ts
└── integration/    # 集成测试
    └── *.test.ts
```

### 编写测试

#### 单元测试示例

```typescript
// tests/unit/formatter.test.ts
import { Formatter } from "../../src/core/formatter";

describe("Formatter", () => {
    let formatter: Formatter;

    beforeEach(() => {
        formatter = new Formatter();
    });

    describe("parseTaskStatus", () => {
        it("should correctly count completed tasks", () => {
            const content = `
- [x] Task 1
- [ ] Task 2
- [x] Task 3
`;
            const result = formatter.parseTaskStatus(content);
            expect(result.statistics.completed).toBe(2);
            expect(result.statistics.pending).toBe(1);
        });
    });
});
```

#### 属性测试示例

```typescript
// tests/property/kebab-case.test.ts
import * as fc from "fast-check";
import { toKebabCase, isValidKebabCase } from "../../src/utils/kebab-case";

describe("kebab-case Property Tests", () => {
    // **Feature: kiro-spec-mcp-service, Property 3: 特性名称 kebab-case 转换**
    it("should always produce valid kebab-case output", () => {
        fc.assert(
            fc.property(
                fc.string({ minLength: 1, maxLength: 100 }),
                (input) => {
                    const result = toKebabCase(input);
                    // 结果应该是有效的 kebab-case 或空字符串
                    return result === "" || isValidKebabCase(result);
                },
            ),
            { numRuns: 100 },
        );
    });
});
```

### 测试覆盖率

目标覆盖率：

- 语句覆盖率：>= 80%
- 分支覆盖率：>= 75%
- 函数覆盖率：>= 80%

查看覆盖率报告：

```bash
npm run test:cov
# 报告生成在 coverage/ 目录
# 打开 coverage/lcov-report/index.html 查看详细报告
```

---

## 代码规范

### TypeScript 规范

- 使用 TypeScript 严格模式
- 所有导出的函数和类必须有 JSDoc 注释
- 使用接口定义数据结构
- 避免使用 `any` 类型

### 代码风格

使用 Prettier 进行代码格式化：

```bash
# 检查格式
npm run lint

# 自动修复
npm run lint:fix
```

### 命名规范

| 类型     | 规范                  | 示例                  |
| -------- | --------------------- | --------------------- |
| 文件名   | kebab-case            | `document-manager.ts` |
| 类名     | PascalCase            | `DocumentManager`     |
| 接口名   | PascalCase，以 I 开头 | `IDocumentManager`    |
| 函数名   | camelCase             | `createDocument`      |
| 常量     | UPPER_SNAKE_CASE      | `DEFAULT_SPECS_DIR`   |
| 类型别名 | PascalCase            | `DocumentType`        |

### 注释规范

````typescript
/**
 * 创建文档
 *
 * @param featureName - 特性名称
 * @param docType - 文档类型
 * @param content - 文档内容
 * @returns 创建结果
 * @throws MCPError 如果创建失败
 *
 * @example
 * ```typescript
 * const result = await createDocument("user-auth", "requirements", content);
 * ```
 */
export async function createDocument(
    featureName: string,
    docType: DocumentType,
    content: string,
): Promise<DocumentResult> {
    // 实现...
}
````

### Git 提交规范

使用 Conventional Commits 格式：

```text
<type>(<scope>): <description>

[optional body]

[optional footer]
```

类型：

- `feat` - 新功能
- `fix` - 修复 bug
- `docs` - 文档更新
- `style` - 代码格式（不影响功能）
- `refactor` - 重构
- `test` - 测试相关
- `chore` - 构建/工具相关

示例：

```text
feat(tools): add validate_ears tool

Implement EARS syntax validation with support for all six patterns.

Closes #123
```

---

## 贡献指南

### 贡献流程

1. **Fork 仓库**

在 GitHub 上 Fork 本仓库到你的账户。

2. **创建分支**

```bash
git checkout -b feature/your-feature-name
# 或
git checkout -b fix/your-bug-fix
```

3. **开发和测试**

```bash
# 开发
npm run dev

# 运行测试
npm test

# 检查代码
npm run lint
npm run typecheck
```

4. **提交更改**

```bash
git add .
git commit -m "feat(scope): description"
```

5. **推送分支**

```bash
git push origin feature/your-feature-name
```

6. **创建 Pull Request**

在 GitHub 上创建 Pull Request，描述你的更改。

### Pull Request 要求

- [ ] 代码通过所有测试
- [ ] 代码通过 lint 检查
- [ ] 代码通过类型检查
- [ ] 新功能有对应的测试
- [ ] 更新了相关文档
- [ ] 提交信息符合规范

### 报告问题

在 GitHub Issues 中报告问题时，请包含：

1. 问题描述
2. 复现步骤
3. 期望行为
4. 实际行为
5. 环境信息（Node.js 版本、操作系统等）

### 功能请求

提交功能请求时，请描述：

1. 功能需求
2. 使用场景
3. 期望的 API 设计（如果有）

---

## 发布流程

### 版本号规范

遵循语义化版本 (Semantic Versioning)：

- `MAJOR.MINOR.PATCH`
- MAJOR - 不兼容的 API 更改
- MINOR - 向后兼容的功能添加
- PATCH - 向后兼容的 bug 修复

### 发布步骤

1. 更新版本号

```bash
npm version patch  # 或 minor, major
```

2. 构建

```bash
npm run build
```

3. 发布

```bash
npm publish
```

### 更新日志

使用 git-cliff 生成更新日志：

```bash
git cliff --output CHANGELOG.md
```

---

## 常见问题

### Q: 如何调试 MCP 服务器？

A: 设置 `LOG_LEVEL=debug` 环境变量，然后查看控制台输出。

```bash
LOG_LEVEL=debug npm run dev
```

### Q: 测试失败怎么办？

A:

1. 确保依赖已正确安装：`npm install`
2. 检查 Node.js 版本：`node --version`（需要 >= 18）
3. 清除缓存：`npm run clean && npm test`

### Q: 如何添加新工具？

A:

1. 在 `src/tools/` 创建新工具文件
2. 在 `src/models/tool-params.ts` 添加参数类型和 Schema
3. 在 `src/tools/index.ts` 导出新工具
4. 在 `src/server/tool-registry.ts` 注册新工具
5. 编写测试
6. 更新文档

---

## 文件 I/O 优化

本项目实现了多层次的文件 I/O 优化，以提高性能和可靠性。

### 优化架构

```text
┌─────────────────────────────────────────────────────────────┐
│                OptimizedFileSystemOperator                   │
│  (整合缓存、流式操作和批量操作的高级文件系统操作器)           │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │  LRUCache   │  │ StreamOperation │  │ BatchOperation  │  │
│  │  (内存缓存)  │  │   Manager       │  │   Manager       │  │
│  │             │  │  (流式处理)      │  │  (批量操作)     │  │
│  └─────────────┘  └─────────────────┘  └─────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                    FileSystemOperator                        │
│                    (基础文件系统操作)                         │
└─────────────────────────────────────────────────────────────┘
```

### 1. 异步 I/O

所有文件操作都使用 Node.js 的 `fs/promises` API，确保非阻塞的异步执行：

```typescript
import * as fs from "fs/promises";

// 异步读取文件
const content = await fs.readFile(filePath, "utf-8");

// 异步写入文件
await fs.writeFile(filePath, content, "utf-8");
```

### 2. 批量操作

`BatchOperationManager` 提供带并发控制的批量文件操作：

```typescript
import { createOptimizedFileSystemOperator } from "./core";

const fs = createOptimizedFileSystemOperator("/workspace");

// 批量读取文件（并发控制，默认 10 个并发）
const results = await fs.batchRead(["file1.md", "file2.md", "file3.md"]);

// 批量写入文件
const writeResults = await fs.batchWrite([
    { path: "file1.md", content: "content1" },
    { path: "file2.md", content: "content2" },
]);

// 批量检查文件是否存在
const existsMap = await fs.batchExists(["file1.md", "file2.md"]);

// 批量删除文件
const deleteResults = await fs.batchDelete(["file1.md", "file2.md"]);

// 批量复制文件
const copyResults = await fs.batchCopy([
    { source: "src/file1.md", destination: "dest/file1.md" },
]);

// 并行执行自定义操作
const customResults = await fs.parallel([
    () => someAsyncOperation1(),
    () => someAsyncOperation2(),
]);
```

**配置选项：**

```typescript
const fs = createOptimizedFileSystemOperator("/workspace", {
    batch: {
        concurrency: 10, // 并发数限制
        continueOnError: true, // 遇到错误时继续
        timeout: 30000, // 单个操作超时时间（毫秒）
    },
});
```

### 3. 大文件流式处理

`StreamOperationManager` 提供大文件的流式处理功能：

```typescript
const fs = createOptimizedFileSystemOperator("/workspace");

// 流式读取大文件
const content = await fs.streamRead("large-file.md");

// 流式写入大文件
await fs.streamWrite("large-file.md", largeContent);

// 流式追加内容
await fs.streamAppend("log-file.md", "new log entry\n");

// 读取文件的指定范围
const partialContent = await fs.streamReadRange("file.md", 0, 1024);

// 流式复制文件
await fs.streamCopy("source.md", "destination.md");

// 逐行读取文件
await fs.readLines("file.md", (line, lineNumber) => {
    console.log(`Line ${lineNumber}: ${line}`);
});

// 计算文件行数
const lineCount = await fs.countLines("file.md");

// 检查是否为大文件
const isLarge = await fs.isLargeFile("file.md");
```

**智能读写：**

`OptimizedFileSystemOperator` 会根据文件大小自动选择普通读写或流式读写：

```typescript
const fs = createOptimizedFileSystemOperator("/workspace", {
    largeFileThreshold: 1024 * 1024, // 1 MB
    enableSmartRead: true, // 启用智能读取
    enableSmartWrite: true, // 启用智能写入
});

// 自动选择最优读取方式
const content = await fs.readFile("file.md");
```

### 4. 缓存机制

`LRUCache` 提供内存缓存，减少重复读取：

```typescript
const fs = createOptimizedFileSystemOperator("/workspace", {
    cache: {
        maxSize: 50 * 1024 * 1024, // 最大缓存大小 50 MB
        maxEntries: 1000, // 最大缓存条目数
        ttl: 5 * 60 * 1000, // 缓存过期时间 5 分钟
    },
    updateCacheOnWrite: true, // 写入后更新缓存
    validateMtime: true, // 读取时验证文件修改时间
});

// 获取缓存统计
const stats = fs.getCacheStats();
console.log(`命中率: ${stats.hitRate}`);

// 清空缓存
fs.clearCache();

// 使指定文件的缓存失效
fs.invalidateCache("file.md");

// 使匹配模式的缓存失效
fs.invalidateCachePattern(/\.md$/);

// 预热缓存
await fs.warmupCache(["file1.md", "file2.md", "file3.md"]);
```

### 性能建议

1. **批量操作优先**：当需要处理多个文件时，使用批量操作而非循环单个操作
2. **合理设置并发数**：根据系统资源调整并发数，避免过高导致资源竞争
3. **利用缓存**：对于频繁读取的文件，确保缓存配置合理
4. **大文件使用流式处理**：超过 1 MB 的文件建议使用流式操作
5. **预热缓存**：在应用启动时预热常用文件的缓存

---

## 相关资源

- [Model Context Protocol 文档](https://modelcontextprotocol.io/)
- [TypeScript 文档](https://www.typescriptlang.org/docs/)
- [Jest 文档](https://jestjs.io/docs/getting-started)
- [fast-check 文档](https://fast-check.dev/)
