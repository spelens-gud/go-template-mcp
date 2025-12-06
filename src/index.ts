#!/usr/bin/env node

/**
 * Kiro Spec MCP 服务器入口
 *
 * 基于 Model Context Protocol 的规范驱动开发工具服务
 * _需求: 1.1_
 */

// 导出模型
export * from "./models";

// 导出核心组件（使用显式导出避免冲突）
export {
    FileSystemOperator,
    createFileSystemOperator,
    type IFileSystemOperator,
} from "./core/file-system";

export {
    DocumentManager,
    createDocumentManager,
    type IDocumentManager,
} from "./core/document-manager";

export {
    SpecListManager,
    createSpecListManager,
    type ISpecListManager,
} from "./core/spec-list-manager";

export {
    SpecValidator,
    createSpecValidator,
    INCOSE_ERROR_CODES,
    STRUCTURE_ERROR_CODES,
    WORKFLOW_ERROR_CODES,
    type ISpecValidator,
} from "./core/spec-validator";

export { Formatter } from "./core/formatter";

export {
    generateRequirementsTemplate,
    generateDesignTemplate,
    generateTasksTemplate,
} from "./core/content-generator";

// 导出日志记录器
export {
    Logger,
    ConsoleOutput,
    LogLevel,
    parseLogLevel,
    getLogger,
    setLogger,
    createLogger,
    createLoggerFromEnv,
    type ILogger,
    type LogContext,
    type LogEntry,
    type LogOutput,
    type LoggerConfig,
} from "./core/logger";

// 导出工具函数（使用显式导出避免冲突）
export { toKebabCase, isValidKebabCase } from "./utils/kebab-case";
export {
    validateEARSSyntax,
    identifyEARSPattern,
    validateComplexClauseOrder,
    EARS_PATTERNS,
} from "./utils/ears-patterns";

// 导出工具
export { ALL_TOOL_NAMES } from "./tools";

// 导出服务器组件
export {
    MCPServer,
    createMCPServer,
    getConfigFromEnv,
    startServer,
    ToolRegistry,
    createToolRegistry,
    type ServerConfig,
    type ServerInfo,
    type IMCPServer,
    type ToolRegistryDependencies,
} from "./server";

/**
 * 服务器版本信息
 */
export const VERSION = "1.0.0";

/**
 * 服务器名称
 */
export const SERVER_NAME = "kiro-spec-mcp-server";

/**
 * 协议版本
 */
export const PROTOCOL_VERSION = "1.0.0";

/**
 * 默认规范目录
 */
export const DEFAULT_SPECS_DIR = ".kiro/specs";

/**
 * 启动 MCP 服务器
 *
 * 读取环境变量配置，启动服务器
 */
export async function main(): Promise<void> {
    // 动态导入以避免循环依赖
    const { startServer } = await import("./server/mcp-server");
    await startServer();
}

// 如果直接运行此文件，启动服务器
// 注意：在 ESM 模块中，使用 process.argv 检测是否为主模块
const isMainModule =
    process.argv[1]?.endsWith("index.js") ||
    process.argv[1]?.endsWith("index.ts") ||
    false;
if (isMainModule) {
    main().catch((error) => {
        console.error("服务器启动失败:", error);
        process.exit(1);
    });
}
