/**
 * create_design 工具
 *
 * 创建设计文档
 * _需求: 4.1, 4.2, 4.3, 4.4, 4.5_
 */

import type { ToolResult } from "../models/document";
import type { CreateDesignArgs, JSONSchema } from "../models/tool-params";
import { createDesignSchema } from "../models/tool-params";
import { MCPError, ErrorCode, workflowViolationError } from "../models/errors";
import type { IDocumentManager } from "../core/document-manager";

/**
 * create_design 工具名称
 */
export const CREATE_DESIGN_NAME = "create_design";

/**
 * create_design 工具描述
 */
export const CREATE_DESIGN_DESCRIPTION =
    "创建设计文档。在 .kiro/specs/{feature-name}/ 目录下创建 design.md 文件。需要先创建需求文档。";

/**
 * create_design 工具 Schema
 */
export const CREATE_DESIGN_SCHEMA: JSONSchema = createDesignSchema;

/**
 * create_design 工具返回数据
 */
export interface CreateDesignResult {
    /** 文件路径 */
    filePath: string;
    /** 特性名称 */
    featureName: string;
    /** 操作消息 */
    message: string;
}

/**
 * 验证 create_design 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateCreateDesignArgs(args: unknown): CreateDesignArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 featureName 和 designContent",
        );
    }

    const { featureName, designContent } = args as Record<string, unknown>;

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

    // 验证 designContent
    if (!designContent || typeof designContent !== "string") {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：designContent 必须是非空字符串",
        );
    }

    const trimmedDesignContent = designContent.trim();
    if (trimmedDesignContent.length === 0) {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：designContent 不能为空",
        );
    }

    return {
        featureName: trimmedFeatureName,
        designContent: trimmedDesignContent,
    };
}

/**
 * 执行 create_design 工具
 *
 * @param args - 工具参数
 * @param documentManager - 文档管理器
 * @returns 工具执行结果
 */
export async function executeCreateDesign(
    args: unknown,
    documentManager: IDocumentManager,
): Promise<ToolResult<CreateDesignResult>> {
    try {
        // 验证参数
        const validatedArgs = validateCreateDesignArgs(args);

        // 检查需求文档是否存在（工作流程验证）
        const requirementsExists = await documentManager.documentExists(
            validatedArgs.featureName,
            "requirements",
        );

        if (!requirementsExists) {
            throw workflowViolationError(
                "工作流程错误：需要先创建需求文档 (requirements.md)",
            );
        }

        // 创建设计文档
        const result = await documentManager.createDocument(
            validatedArgs.featureName,
            "design",
            validatedArgs.designContent,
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
            error: `创建设计文档失败: ${String(error)}`,
        };
    }
}
