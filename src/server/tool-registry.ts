/**
 * 工具注册器
 *
 * 负责注册和管理所有 MCP 工具
 * _需求: 1.1_
 */

import type { ToolResult } from "../models/document";
import type { IDocumentManager } from "../core/document-manager";
import type { ISpecListManager } from "../core/spec-list-manager";
import type { ISpecValidator } from "../core/spec-validator";

// 导入所有工具
import {
    CREATE_SPEC_NAME,
    CREATE_SPEC_DESCRIPTION,
    CREATE_SPEC_SCHEMA,
    executeCreateSpec,
} from "../tools/create-spec";

import {
    READ_REQUIREMENTS_NAME,
    READ_REQUIREMENTS_DESCRIPTION,
    READ_REQUIREMENTS_SCHEMA,
    executeReadRequirements,
} from "../tools/read-requirements";

import {
    CREATE_DESIGN_NAME,
    CREATE_DESIGN_DESCRIPTION,
    CREATE_DESIGN_SCHEMA,
    executeCreateDesign,
} from "../tools/create-design";

import {
    READ_DESIGN_NAME,
    READ_DESIGN_DESCRIPTION,
    READ_DESIGN_SCHEMA,
    executeReadDesign,
} from "../tools/read-design";

import {
    CREATE_TASKS_NAME,
    CREATE_TASKS_DESCRIPTION,
    CREATE_TASKS_SCHEMA,
    executeCreateTasks,
} from "../tools/create-tasks";

import {
    READ_TASKS_NAME,
    READ_TASKS_DESCRIPTION,
    READ_TASKS_SCHEMA,
    executeReadTasks,
} from "../tools/read-tasks";

import {
    UPDATE_DOCUMENT_NAME,
    UPDATE_DOCUMENT_DESCRIPTION,
    UPDATE_DOCUMENT_SCHEMA,
    executeUpdateDocument,
} from "../tools/update-document";

import {
    LIST_SPECS_NAME,
    LIST_SPECS_DESCRIPTION,
    LIST_SPECS_SCHEMA,
    executeListSpecs,
} from "../tools/list-specs";

import {
    VALIDATE_SPEC_NAME,
    VALIDATE_SPEC_DESCRIPTION,
    VALIDATE_SPEC_SCHEMA,
    executeValidateSpec,
} from "../tools/validate-spec";

import {
    FORMAT_FEATURE_NAME_NAME,
    FORMAT_FEATURE_NAME_DESCRIPTION,
    FORMAT_FEATURE_NAME_SCHEMA,
    executeFormatFeatureName,
} from "../tools/format-feature-name";

import {
    VALIDATE_EARS_NAME,
    VALIDATE_EARS_DESCRIPTION,
    VALIDATE_EARS_SCHEMA,
    executeValidateEARS,
} from "../tools/validate-ears";

import {
    VALIDATE_INCOSE_NAME,
    VALIDATE_INCOSE_DESCRIPTION,
    VALIDATE_INCOSE_SCHEMA,
    executeValidateINCOSE,
} from "../tools/validate-incose";

import {
    GET_SPEC_PROMPT_NAME,
    GET_SPEC_PROMPT_DESCRIPTION,
    GET_SPEC_PROMPT_SCHEMA,
    executeGetSpecPrompt,
} from "../tools/get-spec-prompt";

import {
    GET_TASK_PROMPT_NAME,
    GET_TASK_PROMPT_DESCRIPTION,
    GET_TASK_PROMPT_SCHEMA,
    executeGetTaskPrompt,
} from "../tools/get-task-prompt";

/**
 * 工具定义接口
 */
export interface ToolDefinition {
    /** 工具名称 */
    name: string;
    /** 工具描述 */
    description: string;
    /** 输入参数 Schema */
    inputSchema: Record<string, unknown>;
}

/**
 * 工具执行上下文
 */
export interface ToolContext {
    /** 文档管理器 */
    documentManager: IDocumentManager;
    /** 规范验证器 */
    specValidator: ISpecValidator;
    /** 规范列表管理器 */
    specListManager: ISpecListManager;
}

/**
 * 工具注册器依赖
 */
export interface ToolRegistryDependencies {
    /** 文档管理器 */
    documentManager: IDocumentManager;
    /** 规范验证器 */
    specValidator: ISpecValidator;
    /** 规范列表管理器 */
    specListManager: ISpecListManager;
}

/**
 * 工具执行器类型
 */
export type ToolExecutor = (args: unknown) => Promise<ToolResult>;

/**
 * 注册的工具信息
 */
interface RegisteredTool {
    /** 工具定义 */
    definition: ToolDefinition;
    /** 工具执行器 */
    executor: ToolExecutor;
}

/**
 * 工具注册器接口
 */
export interface IToolRegistry {
    /** 获取所有工具定义 */
    getToolDefinitions(): ToolDefinition[];
    /** 执行工具 */
    executeTool(name: string, args: unknown): Promise<ToolResult>;
    /** 检查工具是否存在 */
    hasTool(name: string): boolean;
    /** 获取工具数量 */
    getToolCount(): number;
}

/**
 * 工具注册器
 *
 * 管理所有 MCP 工具的注册和执行
 */
export class ToolRegistry implements IToolRegistry {
    private tools: Map<string, RegisteredTool> = new Map();
    private dependencies: ToolRegistryDependencies;

    /**
     * 创建工具注册器
     *
     * @param dependencies - 工具依赖
     */
    constructor(dependencies: ToolRegistryDependencies) {
        this.dependencies = dependencies;
        this.registerAllTools();
    }

    /**
     * 注册所有 12 个 MCP 工具
     */
    private registerAllTools(): void {
        const { documentManager, specValidator, specListManager } =
            this.dependencies;

        // 1. create_spec - 创建新规范（需求文档）
        this.registerTool(
            CREATE_SPEC_NAME,
            CREATE_SPEC_DESCRIPTION,
            CREATE_SPEC_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeCreateSpec(args, documentManager),
        );

        // 2. read_requirements - 读取需求文档
        this.registerTool(
            READ_REQUIREMENTS_NAME,
            READ_REQUIREMENTS_DESCRIPTION,
            READ_REQUIREMENTS_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeReadRequirements(args, documentManager),
        );

        // 3. create_design - 创建设计文档
        this.registerTool(
            CREATE_DESIGN_NAME,
            CREATE_DESIGN_DESCRIPTION,
            CREATE_DESIGN_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeCreateDesign(args, documentManager),
        );

        // 4. read_design - 读取设计文档
        this.registerTool(
            READ_DESIGN_NAME,
            READ_DESIGN_DESCRIPTION,
            READ_DESIGN_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeReadDesign(args, documentManager),
        );

        // 5. create_tasks - 创建任务列表
        this.registerTool(
            CREATE_TASKS_NAME,
            CREATE_TASKS_DESCRIPTION,
            CREATE_TASKS_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeCreateTasks(args, documentManager),
        );

        // 6. read_tasks - 读取任务列表
        this.registerTool(
            READ_TASKS_NAME,
            READ_TASKS_DESCRIPTION,
            READ_TASKS_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeReadTasks(args, documentManager),
        );

        // 7. update_document - 更新任何文档
        this.registerTool(
            UPDATE_DOCUMENT_NAME,
            UPDATE_DOCUMENT_DESCRIPTION,
            UPDATE_DOCUMENT_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeUpdateDocument(args, documentManager),
        );

        // 8. list_specs - 列出所有规范
        this.registerTool(
            LIST_SPECS_NAME,
            LIST_SPECS_DESCRIPTION,
            LIST_SPECS_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeListSpecs(args, specListManager),
        );

        // 9. validate_spec - 验证规范完整性
        this.registerTool(
            VALIDATE_SPEC_NAME,
            VALIDATE_SPEC_DESCRIPTION,
            VALIDATE_SPEC_SCHEMA as unknown as Record<string, unknown>,
            (args) => executeValidateSpec(args, specValidator),
        );

        // 10. format_feature_name - 格式化特性名称为 kebab-case
        this.registerTool(
            FORMAT_FEATURE_NAME_NAME,
            FORMAT_FEATURE_NAME_DESCRIPTION,
            FORMAT_FEATURE_NAME_SCHEMA as unknown as Record<string, unknown>,
            async (args) => executeFormatFeatureName(args),
        );

        // 11. validate_ears - 验证 EARS 语法
        this.registerTool(
            VALIDATE_EARS_NAME,
            VALIDATE_EARS_DESCRIPTION,
            VALIDATE_EARS_SCHEMA as unknown as Record<string, unknown>,
            async (args) => executeValidateEARS(args),
        );

        // 12. validate_incose - 验证 INCOSE 规则
        this.registerTool(
            VALIDATE_INCOSE_NAME,
            VALIDATE_INCOSE_DESCRIPTION,
            VALIDATE_INCOSE_SCHEMA as unknown as Record<string, unknown>,
            async (args) => executeValidateINCOSE(args),
        );

        // 13. get_spec_prompt - 获取创建规范的 prompt 模板
        this.registerTool(
            GET_SPEC_PROMPT_NAME,
            GET_SPEC_PROMPT_DESCRIPTION,
            GET_SPEC_PROMPT_SCHEMA as unknown as Record<string, unknown>,
            async (args) => executeGetSpecPrompt(args),
        );

        // 14. get_task_prompt - 获取实现任务的 prompt 模板
        this.registerTool(
            GET_TASK_PROMPT_NAME,
            GET_TASK_PROMPT_DESCRIPTION,
            GET_TASK_PROMPT_SCHEMA as unknown as Record<string, unknown>,
            async (args) => executeGetTaskPrompt(args),
        );
    }

    /**
     * 注册单个工具
     *
     * @param name - 工具名称
     * @param description - 工具描述
     * @param inputSchema - 输入参数 Schema
     * @param executor - 工具执行器
     */
    private registerTool(
        name: string,
        description: string,
        inputSchema: Record<string, unknown>,
        executor: ToolExecutor,
    ): void {
        const definition: ToolDefinition = {
            name,
            description,
            inputSchema,
        };

        this.tools.set(name, {
            definition,
            executor,
        });
    }

    /**
     * 获取所有工具定义
     *
     * @returns 工具定义列表
     */
    getToolDefinitions(): ToolDefinition[] {
        return Array.from(this.tools.values()).map((tool) => tool.definition);
    }

    /**
     * 执行工具
     *
     * @param name - 工具名称
     * @param args - 工具参数
     * @returns 工具执行结果
     */
    async executeTool(name: string, args: unknown): Promise<ToolResult> {
        const tool = this.tools.get(name);

        if (!tool) {
            return {
                success: false,
                error: `未知工具: ${name}`,
            };
        }

        try {
            return await tool.executor(args);
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : String(error);
            return {
                success: false,
                error: `工具执行失败: ${errorMessage}`,
            };
        }
    }

    /**
     * 检查工具是否存在
     *
     * @param name - 工具名称
     * @returns 工具是否存在
     */
    hasTool(name: string): boolean {
        return this.tools.has(name);
    }

    /**
     * 获取工具数量
     *
     * @returns 工具数量
     */
    getToolCount(): number {
        return this.tools.size;
    }

    /**
     * 获取所有工具名称
     *
     * @returns 工具名称列表
     */
    getToolNames(): string[] {
        return Array.from(this.tools.keys());
    }
}

/**
 * 创建工具注册器实例
 *
 * @param dependencies - 工具依赖
 * @returns 工具注册器实例
 */
export function createToolRegistry(
    dependencies: ToolRegistryDependencies,
): ToolRegistry {
    return new ToolRegistry(dependencies);
}
