/**
 * format_feature_name 工具
 *
 * 格式化特性名称为 kebab-case
 * _需求: 1.3_
 */

import type { ToolResult } from "../models/document";
import type { FormatFeatureNameArgs, JSONSchema } from "../models/tool-params";
import { formatFeatureNameSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import { toKebabCase, isValidKebabCase } from "../utils/kebab-case";

/**
 * format_feature_name 工具名称
 */
export const FORMAT_FEATURE_NAME_NAME = "format_feature_name";

/**
 * format_feature_name 工具描述
 */
export const FORMAT_FEATURE_NAME_DESCRIPTION =
    "格式化特性名称为 kebab-case。将输入字符串转换为小写字母、数字和连字符组成的格式。";

/**
 * format_feature_name 工具 Schema
 */
export const FORMAT_FEATURE_NAME_SCHEMA: JSONSchema = formatFeatureNameSchema;

/**
 * format_feature_name 工具返回数据
 */
export interface FormatFeatureNameResult {
    /** 原始输入 */
    original: string;
    /** 格式化后的名称 */
    formatted: string;
    /** 是否已经是有效的 kebab-case */
    wasAlreadyValid: boolean;
}

/**
 * 验证 format_feature_name 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateFormatFeatureNameArgs(
    args: unknown,
): FormatFeatureNameArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 input",
        );
    }

    const { input } = args as Record<string, unknown>;

    // 验证 input
    if (!input || typeof input !== "string") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：input 必须是非空字符串",
        );
    }

    const trimmedInput = input.trim();
    if (trimmedInput.length === 0) {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：input 不能为空",
        );
    }

    return {
        input: trimmedInput,
    };
}

/**
 * 执行 format_feature_name 工具
 *
 * @param args - 工具参数
 * @returns 工具执行结果
 */
export function executeFormatFeatureName(
    args: unknown,
): ToolResult<FormatFeatureNameResult> {
    try {
        // 验证参数
        const validatedArgs = validateFormatFeatureNameArgs(args);

        // 检查是否已经是有效的 kebab-case
        const wasAlreadyValid = isValidKebabCase(validatedArgs.input);

        // 转换为 kebab-case
        const formatted = toKebabCase(validatedArgs.input);

        return {
            success: true,
            data: {
                original: validatedArgs.input,
                formatted,
                wasAlreadyValid,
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
            error: `格式化特性名称失败: ${String(error)}`,
        };
    }
}
