/**
 * validate_ears 工具
 *
 * 验证 EARS 语法
 * _需求: 2.1, 2.2_
 */

import type { ToolResult } from "../models/document";
import type { ValidateEARSArgs, JSONSchema } from "../models/tool-params";
import { validateEARSSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { EARSValidationResult } from "../models/validation";
import {
    validateEARSSyntax,
    getEARSPatternDescription,
} from "../utils/ears-patterns";

/**
 * validate_ears 工具名称
 */
export const VALIDATE_EARS_NAME = "validate_ears";

/**
 * validate_ears 工具描述
 */
export const VALIDATE_EARS_DESCRIPTION =
    "验证 EARS 语法。检查验收标准是否符合 EARS 六种模式之一，并验证 Complex 模式的子句顺序。";

/**
 * validate_ears 工具 Schema
 */
export const VALIDATE_EARS_SCHEMA: JSONSchema = validateEARSSchema;

/**
 * validate_ears 工具返回数据
 */
export interface ValidateEARSResult extends EARSValidationResult {
    /** 模式描述 */
    patternDescription?: string;
}

/**
 * 验证 validate_ears 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateValidateEARSArgs(args: unknown): ValidateEARSArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 content",
        );
    }

    const { content } = args as Record<string, unknown>;

    // 验证 content
    if (!content || typeof content !== "string") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：content 必须是非空字符串",
        );
    }

    const trimmedContent = content.trim();
    if (trimmedContent.length === 0) {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：content 不能为空",
        );
    }

    return {
        content: trimmedContent,
    };
}

/**
 * 执行 validate_ears 工具
 *
 * @param args - 工具参数
 * @returns 工具执行结果
 */
export function executeValidateEARS(
    args: unknown,
): ToolResult<ValidateEARSResult> {
    try {
        // 验证参数
        const validatedArgs = validateValidateEARSArgs(args);

        // 验证 EARS 语法
        const validationResult = validateEARSSyntax(validatedArgs.content);

        // 构建返回结果
        const result: ValidateEARSResult = {
            ...validationResult,
        };

        // 添加模式描述
        if (validationResult.pattern) {
            result.patternDescription = getEARSPatternDescription(
                validationResult.pattern,
            );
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
            error: `验证 EARS 语法失败: ${String(error)}`,
        };
    }
}
