/**
 * read_tasks 工具
 *
 * 读取任务列表
 * _需求: 9.1, 9.2, 9.3, 9.4, 9.5_
 */

import type {
    ToolResult,
    DocumentContent,
    TaskStatistics,
} from "../models/document";
import type { ReadTasksArgs, JSONSchema } from "../models/tool-params";
import { readTasksSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { IDocumentManager } from "../core/document-manager";
import { Formatter } from "../core/formatter";

/**
 * read_tasks 工具名称
 */
export const READ_TASKS_NAME = "read_tasks";

/**
 * read_tasks 工具描述
 */
export const READ_TASKS_DESCRIPTION =
    "读取任务列表。返回 .kiro/specs/{feature-name}/tasks.md 文件的完整内容和任务统计信息。";

/**
 * read_tasks 工具 Schema
 */
export const READ_TASKS_SCHEMA: JSONSchema = readTasksSchema;

/**
 * read_tasks 工具返回数据
 */
export interface ReadTasksResult {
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
    statistics: TaskStatistics;
    /** 警告信息 */
    warnings?: string[];
}

/**
 * 验证 read_tasks 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateReadTasksArgs(args: unknown): ReadTasksArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 featureName",
        );
    }

    const { featureName } = args as Record<string, unknown>;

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

    return {
        featureName: trimmedFeatureName,
    };
}

/**
 * 执行 read_tasks 工具
 *
 * @param args - 工具参数
 * @param documentManager - 文档管理器
 * @param formatter - 格式化器（可选）
 * @returns 工具执行结果
 */
export async function executeReadTasks(
    args: unknown,
    documentManager: IDocumentManager,
    formatter?: Formatter,
): Promise<ToolResult<ReadTasksResult>> {
    try {
        // 验证参数
        const validatedArgs = validateReadTasksArgs(args);

        // 读取文档
        const document: DocumentContent = await documentManager.readDocument(
            validatedArgs.featureName,
            "tasks",
        );

        // 解析任务状态
        const taskFormatter = formatter || new Formatter();
        const taskParseResult = taskFormatter.parseTaskStatus(document.content);

        // 构建返回结果
        const result: ReadTasksResult = {
            filePath: document.filePath,
            content: document.content,
            metadata: document.metadata,
            statistics: taskParseResult.statistics,
        };

        // 检查是否为空内容
        if (document.metadata?.isEmpty) {
            result.warnings = ["任务列表内容为空"];
        }

        return {
            success: true,
            data: result,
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
            error: `读取任务列表失败: ${String(error)}`,
        };
    }
}
