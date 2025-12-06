/**
 * validate_incose 工具
 *
 * 验证 INCOSE 规则
 * _需求: 2.5_
 */

import type { ToolResult } from "../models/document";
import type { ValidateINCOSEArgs, JSONSchema } from "../models/tool-params";
import { validateINCOSESchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { ValidationResult } from "../models/validation";
import type { ISpecValidator } from "../core/spec-validator";
import { SpecValidator } from "../core/spec-validator";
import { FileSystemOperator } from "../core/file-system";

/**
 * validate_incose 工具名称
 */
export const VALIDATE_INCOSE_NAME = "validate_incose";

/**
 * validate_incose 工具描述
 */
export const VALIDATE_INCOSE_DESCRIPTION =
    "验证 INCOSE 规则。检查需求语句是否符合 INCOSE 质量规则，包括主动语态、无模糊术语、无逃避条款等。";

/**
 * validate_incose 工具 Schema
 */
export const VALIDATE_INCOSE_SCHEMA: JSONSchema = validateINCOSESchema;

/**
 * validate_incose 工具返回数据
 */
export interface ValidateINCOSEResult extends ValidationResult {
    /** 自动修正建议 */
    autoFixSuggestions?: string[];
}

/**
 * 验证 validate_incose 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateValidateINCOSEArgs(args: unknown): ValidateINCOSEArgs {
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
 * 执行 validate_incose 工具
 *
 * @param args - 工具参数
 * @param specValidator - 规范验证器（可选）
 * @returns 工具执行结果
 */
export function executeValidateINCOSE(
    args: unknown,
    specValidator?: ISpecValidator,
): ToolResult<ValidateINCOSEResult> {
    try {
        // 验证参数
        const validatedArgs = validateValidateINCOSEArgs(args);

        // 使用提供的验证器或创建临时验证器
        const validator =
            specValidator ||
            new SpecValidator(new FileSystemOperator(process.cwd()));

        // 验证 INCOSE 规则
        const validationResult = validator.validateINCOSE(
            validatedArgs.content,
        );

        // 构建返回结果
        const result: ValidateINCOSEResult = {
            ...validationResult,
        };

        // 将 suggestions 转换为 autoFixSuggestions
        if (
            validationResult.suggestions &&
            validationResult.suggestions.length > 0
        ) {
            result.autoFixSuggestions = validationResult.suggestions;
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
            error: `验证 INCOSE 规则失败: ${String(error)}`,
        };
    }
}
