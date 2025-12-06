/**
 * update_document 工具
 *
 * 更新任何文档
 * _需求: 10.1, 10.2, 10.3, 10.4, 10.5_
 */

import type { ToolResult, DocumentType } from "../models/document";
import type { UpdateDocumentArgs, JSONSchema } from "../models/tool-params";
import { updateDocumentSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { IDocumentManager } from "../core/document-manager";

/**
 * update_document 工具名称
 */
export const UPDATE_DOCUMENT_NAME = "update_document";

/**
 * update_document 工具描述
 */
export const UPDATE_DOCUMENT_DESCRIPTION =
    "更新任何文档。覆盖 .kiro/specs/{feature-name}/ 目录下指定类型的文档内容。";

/**
 * update_document 工具 Schema
 */
export const UPDATE_DOCUMENT_SCHEMA: JSONSchema = updateDocumentSchema;

/**
 * update_document 工具返回数据
 */
export interface UpdateDocumentResult {
    /** 文件路径 */
    filePath: string;
    /** 特性名称 */
    featureName: string;
    /** 文档类型 */
    docType: DocumentType;
    /** 操作消息 */
    message: string;
}

/**
 * 有效的文档类型
 */
const VALID_DOC_TYPES: DocumentType[] = ["requirements", "design", "tasks"];

/**
 * 验证 update_document 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateUpdateDocumentArgs(args: unknown): UpdateDocumentArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 featureName、docType 和 content",
        );
    }

    const { featureName, docType, content } = args as Record<string, unknown>;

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

    // 验证 docType
    if (!docType || typeof docType !== "string") {
        throw new MCPError(
            ErrorCode.INVALID_DOC_TYPE,
            "参数无效：docType 必须是非空字符串",
        );
    }

    const trimmedDocType = docType.trim().toLowerCase() as DocumentType;
    if (!VALID_DOC_TYPES.includes(trimmedDocType)) {
        throw new MCPError(
            ErrorCode.INVALID_DOC_TYPE,
            `参数无效：docType 必须是 ${VALID_DOC_TYPES.join(", ")} 之一`,
        );
    }

    // 验证 content
    if (!content || typeof content !== "string") {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：content 必须是非空字符串",
        );
    }

    const trimmedContent = content.trim();
    if (trimmedContent.length === 0) {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：content 不能为空",
        );
    }

    return {
        featureName: trimmedFeatureName,
        docType: trimmedDocType,
        content: trimmedContent,
    };
}

/**
 * 执行 update_document 工具
 *
 * @param args - 工具参数
 * @param documentManager - 文档管理器
 * @returns 工具执行结果
 */
export async function executeUpdateDocument(
    args: unknown,
    documentManager: IDocumentManager,
): Promise<ToolResult<UpdateDocumentResult>> {
    try {
        // 验证参数
        const validatedArgs = validateUpdateDocumentArgs(args);

        // 更新文档
        const result = await documentManager.updateDocument(
            validatedArgs.featureName,
            validatedArgs.docType,
            validatedArgs.content,
        );

        return {
            success: true,
            data: {
                filePath: result.filePath,
                featureName: validatedArgs.featureName,
                docType: validatedArgs.docType,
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
            error: `更新文档失败: ${String(error)}`,
        };
    }
}
