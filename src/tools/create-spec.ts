/**
 * create_spec 工具
 *
 * 创建新规范（需求文档）
 * _需求: 1.1, 1.2, 1.3, 1.4, 1.5_
 */

import type { ToolResult } from "../models/document";
import type { CreateSpecArgs, JSONSchema } from "../models/tool-params";
import { createSpecSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { IDocumentManager } from "../core/document-manager";
import { generateRequirementsTemplate } from "../core/content-generator";
import { toKebabCase } from "../utils/kebab-case";

/**
 * create_spec 工具名称
 */
export const CREATE_SPEC_NAME = "create_spec";

/**
 * create_spec 工具描述
 */
export const CREATE_SPEC_DESCRIPTION =
    "创建新规范（需求文档）。在 .kiro/specs/{feature-name}/ 目录下创建 requirements.md 文件。";

/**
 * create_spec 工具 Schema
 */
export const CREATE_SPEC_SCHEMA: JSONSchema = createSpecSchema;

/**
 * create_spec 工具返回数据
 */
export interface CreateSpecResult {
    /** 文件路径 */
    filePath: string;
    /** 格式化后的特性名称 */
    featureName: string;
    /** 操作消息 */
    message: string;
}

/**
 * 验证 create_spec 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateCreateSpecArgs(args: unknown): CreateSpecArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 featureName 和 userIdea",
        );
    }

    const { featureName, userIdea } = args as Record<string, unknown>;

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

    // 验证 userIdea
    if (!userIdea || typeof userIdea !== "string") {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：userIdea 必须是非空字符串",
        );
    }

    const trimmedUserIdea = userIdea.trim();
    if (trimmedUserIdea.length === 0) {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：userIdea 不能为空",
        );
    }

    return {
        featureName: trimmedFeatureName,
        userIdea: trimmedUserIdea,
    };
}

/**
 * 执行 create_spec 工具
 *
 * @param args - 工具参数
 * @param documentManager - 文档管理器
 * @returns 工具执行结果
 */
export async function executeCreateSpec(
    args: unknown,
    documentManager: IDocumentManager,
): Promise<ToolResult<CreateSpecResult>> {
    try {
        // 验证参数
        const validatedArgs = validateCreateSpecArgs(args);

        // 转换特性名称为 kebab-case
        const formattedFeatureName = toKebabCase(validatedArgs.featureName);

        // 生成需求文档内容
        const content = generateRequirementsTemplate(
            formattedFeatureName,
            validatedArgs.userIdea,
        );

        // 创建文档
        const result = await documentManager.createDocument(
            formattedFeatureName,
            "requirements",
            content,
        );

        return {
            success: true,
            data: {
                filePath: result.filePath,
                featureName: formattedFeatureName,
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
            error: `创建规范失败: ${String(error)}`,
        };
    }
}
