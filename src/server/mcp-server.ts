/**
 * MCP 服务器实现
 *
 * 负责初始化 MCP 服务器，注册工具，处理请求
 * _需求: 1.1_
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import {
    ToolRegistry,
    createToolRegistry,
    type ToolRegistryDependencies,
} from "./tool-registry";
import { createDocumentManager } from "../core/document-manager";
import { createSpecValidator } from "../core/spec-validator";
import { SpecListManager } from "../core/spec-list-manager";
import { createFileSystemOperator } from "../core/file-system";
import {
    createLogger,
    parseLogLevel,
    setLogger,
    type ILogger,
    LogLevel,
} from "../core/logger";
import { VERSION, SERVER_NAME, PROTOCOL_VERSION } from "../index";

/**
 * 服务器配置接口
 */
export interface ServerConfig {
    /** 工作空间路径 */
    workspacePath: string;
    /** 日志级别 */
    logLevel?: "debug" | "info" | "warn" | "error";
    /** 规范目录名称 */
    specsDir?: string;
}

/**
 * 服务器信息接口
 */
export interface ServerInfo {
    /** 服务器名称 */
    name: string;
    /** 服务器版本 */
    version: string;
    /** 协议版本 */
    protocolVersion: string;
    /** 服务器能力 */
    capabilities: {
        tools: boolean;
        resources: boolean;
        prompts: boolean;
    };
}

/**
 * MCP 服务器接口
 */
export interface IMCPServer {
    /** 启动服务器 */
    start(): Promise<void>;
    /** 获取服务器信息 */
    getServerInfo(): ServerInfo;
    /** 获取工具数量 */
    getToolCount(): number;
}

/**
 * MCP 服务器实现
 *
 * 基于 @modelcontextprotocol/sdk 实现的 MCP 服务器
 */
export class MCPServer implements IMCPServer {
    private readonly server: Server;
    private readonly toolRegistry: ToolRegistry;
    private readonly config: ServerConfig;
    private readonly logger: ILogger;

    /**
     * 创建 MCP 服务器
     *
     * @param config - 服务器配置
     */
    constructor(config: ServerConfig) {
        this.config = config;

        // 创建日志记录器并设置为全局
        const logLevel = config.logLevel
            ? parseLogLevel(config.logLevel)
            : LogLevel.INFO;
        this.logger = createLogger({ level: logLevel });
        setLogger(this.logger);

        this.logger.debug("初始化 MCP 服务器", {
            operation: "constructor",
            workspacePath: config.workspacePath,
            logLevel: config.logLevel,
        });

        // 创建 MCP 服务器实例
        this.server = new Server(
            {
                name: SERVER_NAME,
                version: VERSION,
            },
            {
                capabilities: {
                    tools: {},
                },
            },
        );

        // 创建核心组件
        const fileSystem = createFileSystemOperator(config.workspacePath);
        const documentManager = createDocumentManager(fileSystem, this.logger);
        const specValidator = createSpecValidator(
            fileSystem,
            config.specsDir,
            this.logger,
        );
        const specListManager = new SpecListManager(fileSystem);

        // 创建工具依赖
        const dependencies: ToolRegistryDependencies = {
            documentManager,
            specValidator,
            specListManager,
        };

        // 创建工具注册器
        this.toolRegistry = createToolRegistry(dependencies);

        this.logger.info("MCP 服务器初始化完成", {
            operation: "constructor",
            toolCount: this.toolRegistry.getToolCount(),
        });

        // 设置请求处理器
        this.setupRequestHandlers();
    }

    /**
     * 设置请求处理器
     */
    private setupRequestHandlers(): void {
        // 处理工具列表请求
        this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            this.logger.debug("收到工具列表请求", {
                operation: "listTools",
            });
            const definitions = this.toolRegistry.getToolDefinitions();
            this.logger.debug("返回工具列表", {
                operation: "listTools",
                toolCount: definitions.length,
            });
            return {
                tools: definitions,
            };
        });

        // 处理工具调用请求
        this.server.setRequestHandler(
            CallToolRequestSchema,
            async (request) => {
                const { name, arguments: args } = request.params;

                this.logger.debug("收到工具调用请求", {
                    operation: "callTool",
                    toolName: name,
                });

                // 检查工具是否存在
                if (!this.toolRegistry.hasTool(name)) {
                    this.logger.warn("工具不存在", {
                        operation: "callTool",
                        toolName: name,
                    });
                    return {
                        content: [
                            {
                                type: "text" as const,
                                text: JSON.stringify({
                                    success: false,
                                    error: `未知工具: ${name}`,
                                }),
                            },
                        ],
                        isError: true,
                    };
                }

                // 执行工具
                const result = await this.toolRegistry.executeTool(name, args);

                if (result.success) {
                    this.logger.info("工具执行成功", {
                        operation: "callTool",
                        toolName: name,
                    });
                } else {
                    this.logger.error(
                        "工具执行失败",
                        new Error(result.error || "未知错误"),
                        {
                            operation: "callTool",
                            toolName: name,
                        },
                    );
                }

                // 返回结果
                return {
                    content: [
                        {
                            type: "text" as const,
                            text: JSON.stringify(result, null, 2),
                        },
                    ],
                    isError: !result.success,
                };
            },
        );
    }

    /**
     * 启动服务器
     */
    async start(): Promise<void> {
        this.logger.debug("正在启动服务器", {
            operation: "start",
        });

        // 创建 stdio 传输层
        const transport = new StdioServerTransport();

        // 连接服务器
        await this.server.connect(transport);

        this.logger.info("服务器已启动", {
            operation: "start",
            serverName: SERVER_NAME,
            version: VERSION,
            workspacePath: this.config.workspacePath,
            toolCount: this.toolRegistry.getToolCount(),
        });
    }

    /**
     * 获取服务器信息
     *
     * @returns 服务器信息
     */
    getServerInfo(): ServerInfo {
        return {
            name: SERVER_NAME,
            version: VERSION,
            protocolVersion: PROTOCOL_VERSION,
            capabilities: {
                tools: true,
                resources: false,
                prompts: false,
            },
        };
    }

    /**
     * 获取工具数量
     *
     * @returns 工具数量
     */
    getToolCount(): number {
        return this.toolRegistry.getToolCount();
    }
}

/**
 * 创建 MCP 服务器实例
 *
 * @param config - 服务器配置
 * @returns MCP 服务器实例
 */
export function createMCPServer(config: ServerConfig): MCPServer {
    return new MCPServer(config);
}

/**
 * 从环境变量获取服务器配置
 *
 * @returns 服务器配置
 */
export function getConfigFromEnv(): ServerConfig {
    const workspacePath = process.env.WORKSPACE_PATH || process.cwd();
    const logLevel = (process.env.LOG_LEVEL ||
        "info") as ServerConfig["logLevel"];
    const specsDir = process.env.SPECS_DIR || ".kiro/specs";

    return {
        workspacePath,
        logLevel,
        specsDir,
    };
}

/**
 * 启动 MCP 服务器（主入口）
 *
 * 从环境变量读取配置并启动服务器
 */
export async function startServer(): Promise<void> {
    // 创建临时日志记录器用于启动阶段
    const startupLogger = createLogger({
        level: parseLogLevel(process.env.LOG_LEVEL || "info"),
    });

    try {
        startupLogger.info("正在读取服务器配置", {
            operation: "startServer",
        });

        const config = getConfigFromEnv();

        startupLogger.debug("服务器配置", {
            operation: "startServer",
            workspacePath: config.workspacePath,
            logLevel: config.logLevel,
            specsDir: config.specsDir,
        });

        const server = createMCPServer(config);
        await server.start();
    } catch (error) {
        startupLogger.error(
            "服务器启动失败",
            error instanceof Error ? error : new Error(String(error)),
            {
                operation: "startServer",
            },
        );
        process.exit(1);
    }
}
