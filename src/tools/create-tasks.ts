/**
 * create_tasks 工具
 *
 * 创建任务列表
 * _需求: 7.1, 7.2, 7.3, 7.4, 7.5_
 */

import type { ToolResult } from "../models/document";
import type { CreateTasksArgs, JSONSchema } from "../models/tool-params";
import { createTasksSchema } from "../models/tool-params";
import { MCPError, ErrorCode, workflowViolationError } from "../models/errors";
import type { IDocumentManager } from "../core/document-manager";

/**
 * create_tasks 工具名称
 */
export const CREATE_TASKS_NAME = "create_tasks";

/**
 * create_tasks 工具描述
 */
export const CREATE_TASKS_DESCRIPTION =
    "创建任务列表。在 .kiro/specs/{feature-name}/ 目录下创建 tasks.md 文件。需要先创建设计文档。";

/**
 * create_tasks 工具 Schema
 */
export const CREATE_TASKS_SCHEMA: JSONSchema = createTasksSchema;

/**
 * create_tasks 工具返回数据
 */
export interface CreateTasksResult {
    /** 文件路径 */
    filePath: string;
    /** 特性名称 */
    featureName: string;
    /** 操作消息 */
    message: string;
}

/**
 * 验证 create_tasks 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateCreateTasksArgs(args: unknown): CreateTasksArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 featureName 和 tasksContent",
        );
    }

    const { featureName, tasksContent } = args as Record<string, unknown>;

    // 验证 featureName
    if (!featureName || typeof featureName !== "string") {
        throw new MCPError(
            ErrorCode.INVALID_FEATURE_NAME,
            "参数无效：featureName 必须是非空字符串",
        );
    }

    const trimmedFeatureName = featureName.trim();
    if (trimmedFeatureName.length === 0) {
        throw new MCPError(
            ErrorCode.INVALID_FEATURE_NAME,
            "参数无效：featureName 不能为空",
        );
    }

    // 验证 tasksContent
    if (!tasksContent || typeof tasksContent !== "string") {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：tasksContent 必须是非空字符串",
        );
    }

    const trimmedTasksContent = tasksContent.trim();
    if (trimmedTasksContent.length === 0) {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：tasksContent 不能为空",
        );
    }

    return {
        featureName: trimmedFeatureName,
        tasksContent: trimmedTasksContent,
    };
}

/**
 * 执行 create_tasks 工具
 *
 * @param args - 工具参数
 * @param documentManager - 文档管理器
 * @returns 工具执行结果
 */
export async function executeCreateTasks(
    args: unknown,
    documentManager: IDocumentManager,
): Promise<ToolResult<CreateTasksResult>> {
    try {
        // 验证参数
        const validatedArgs = validateCreateTasksArgs(args);

        // 检查设计文档是否存在（工作流程验证）
        const designExists = await documentManager.documentExists(
            validatedArgs.featureName,
            "design",
        );

        if (!designExists) {
            throw workflowViolationError(
                "工作流程错误：需要先创建设计文档 (design.md)",
            );
        }

        // 创建任务列表
        const result = await documentManager.createDocument(
            validatedArgs.featureName,
            "tasks",
            validatedArgs.tasksContent,
        );

        return {
            success: true,
            data: {
                filePath: result.filePath,
                featureName: validatedArgs.featureName,
                message: result.message,
            },
        };
    } catch (error) {
        if (error instanceof MCPError) {
            return {
                success: false,
                error: error.message,
            };
        }
        return {
            success: false,
            error: `创建任务列表失败: ${String(error)}`,
        };
    }
}
