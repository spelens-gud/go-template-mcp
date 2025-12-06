/**
 * read_design 工具
 *
 * 读取设计文档
 * _需求: 6.1, 6.2, 6.3, 6.4, 6.5_
 */

import type { ToolResult, DocumentContent } from "../models/document";
import type { ReadDesignArgs, JSONSchema } from "../models/tool-params";
import { readDesignSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { IDocumentManager } from "../core/document-manager";

/**
 * read_design 工具名称
 */
export const READ_DESIGN_NAME = "read_design";

/**
 * read_design 工具描述
 */
export const READ_DESIGN_DESCRIPTION =
    "读取设计文档。返回 .kiro/specs/{feature-name}/design.md 文件的完整内容，保留 Mermaid 图表格式。";

/**
 * read_design 工具 Schema
 */
export const READ_DESIGN_SCHEMA: JSONSchema = readDesignSchema;

/**
 * read_design 工具返回数据
 */
export interface ReadDesignResult {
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
    /** 是否包含 Mermaid 图表 */
    hasMermaid?: boolean;
    /** 警告信息 */
    warnings?: string[];
}

/**
 * 验证 read_design 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateReadDesignArgs(args: unknown): ReadDesignArgs {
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
 * 检查内容是否包含 Mermaid 图表
 *
 * @param content - 文档内容
 * @returns 是否包含 Mermaid 图表
 */
function containsMermaid(content: string): boolean {
    // 匹配 Mermaid 代码块
    const mermaidRegex = /```mermaid[\s\S]*?```/i;
    return mermaidRegex.test(content);
}

/**
 * 执行 read_design 工具
 *
 * @param args - 工具参数
 * @param documentManager - 文档管理器
 * @returns 工具执行结果
 */
export async function executeReadDesign(
    args: unknown,
    documentManager: IDocumentManager,
): Promise<ToolResult<ReadDesignResult>> {
    try {
        // 验证参数
        const validatedArgs = validateReadDesignArgs(args);

        // 读取文档
        const document: DocumentContent = await documentManager.readDocument(
            validatedArgs.featureName,
            "design",
        );

        // 构建返回结果
        const result: ReadDesignResult = {
            filePath: document.filePath,
            content: document.content,
            metadata: document.metadata,
            hasMermaid: containsMermaid(document.content),
        };

        // 检查是否为空内容
        if (document.metadata?.isEmpty) {
            result.warnings = ["设计文档内容为空"];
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
            error: `读取设计文档失败: ${String(error)}`,
        };
    }
}
