/**
 * read_requirements 工具
 *
 * 读取需求文档
 * _需求: 3.1, 3.2, 3.3, 3.4, 3.5_
 */

import type { ToolResult, DocumentContent } from "../models/document";
import type { ReadRequirementsArgs, JSONSchema } from "../models/tool-params";
import { readRequirementsSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { IDocumentManager } from "../core/document-manager";

/**
 * read_requirements 工具名称
 */
export const READ_REQUIREMENTS_NAME = "read_requirements";

/**
 * read_requirements 工具描述
 */
export const READ_REQUIREMENTS_DESCRIPTION =
    "读取需求文档。返回 .kiro/specs/{feature-name}/requirements.md 文件的完整内容。";

/**
 * read_requirements 工具 Schema
 */
export const READ_REQUIREMENTS_SCHEMA: JSONSchema = readRequirementsSchema;

/**
 * read_requirements 工具返回数据
 */
export interface ReadRequirementsResult {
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

/**
 * 验证 read_requirements 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateReadRequirementsArgs(
    args: unknown,
): ReadRequirementsArgs {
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
 * 执行 read_requirements 工具
 *
 * @param args - 工具参数
 * @param documentManager - 文档管理器
 * @returns 工具执行结果
 */
export async function executeReadRequirements(
    args: unknown,
    documentManager: IDocumentManager,
): Promise<ToolResult<ReadRequirementsResult>> {
    try {
        // 验证参数
        const validatedArgs = validateReadRequirementsArgs(args);

        // 读取文档
        const document: DocumentContent = await documentManager.readDocument(
            validatedArgs.featureName,
            "requirements",
        );

        // 构建返回结果
        const result: ReadRequirementsResult = {
            filePath: document.filePath,
            content: document.content,
            metadata: document.metadata,
        };

        // 检查是否为空内容
        if (document.metadata?.isEmpty) {
            result.warnings = ["需求文档内容为空"];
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
            error: `读取需求文档失败: ${String(error)}`,
        };
    }
}
