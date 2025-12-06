/**
 * validate_spec 工具
 *
 * 验证规范完整性
 * _需求: 12.1, 12.2, 12.3, 12.4, 12.5_
 */

import type { ToolResult } from "../models/document";
import type { ValidateSpecArgs, JSONSchema } from "../models/tool-params";
import { validateSpecSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import type { ISpecValidator } from "../core/spec-validator";
import type {
    ValidationResult,
    ValidationError,
    ValidationWarning,
} from "../models/validation";

/**
 * validate_spec 工具名称
 */
export const VALIDATE_SPEC_NAME = "validate_spec";

/**
 * validate_spec 工具描述
 */
export const VALIDATE_SPEC_DESCRIPTION =
    "验证规范完整性。检查 requirements.md、design.md 和 tasks.md 文件是否存在，并验证工作流程顺序。";

/**
 * validate_spec 工具 Schema
 */
export const VALIDATE_SPEC_SCHEMA: JSONSchema = validateSpecSchema;

/**
 * 验证摘要
 */
export interface ValidationSummary {
    /** 是否有需求文档 */
    hasRequirements: boolean;
    /** 是否有设计文档 */
    hasDesign: boolean;
    /** 是否有任务列表 */
    hasTasks: boolean;
    /** 工作流程是否有效 */
    workflowValid: boolean;
}

/**
 * validate_spec 工具返回数据
 */
export interface ValidateSpecResult {
    /** 验证是否通过 */
    valid: boolean;
    /** 错误列表 */
    errors: ValidationError[];
    /** 警告列表 */
    warnings: ValidationWarning[];
    /** 验证摘要 */
    summary: ValidationSummary;
    /** 建议 */
    suggestions?: string[];
}

/**
 * 验证 validate_spec 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateValidateSpecArgs(args: unknown): ValidateSpecArgs {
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
 * 从验证结果中提取摘要
 *
 * @param validationResult - 验证结果
 * @param workflowResult - 工作流程验证结果
 * @returns 验证摘要
 */
function extractSummary(
    validationResult: ValidationResult,
    workflowResult: ValidationResult,
): ValidationSummary {
    // 从警告中提取文档存在状态
    const hasRequirements = !validationResult.warnings.some(
        (w) => w.code === "WORKFLOW_MISSING_REQUIREMENTS",
    );
    const hasDesign = !validationResult.warnings.some(
        (w) => w.code === "WORKFLOW_MISSING_DESIGN",
    );
    const hasTasks = !validationResult.warnings.some(
        (w) => w.code === "WORKFLOW_MISSING_TASKS",
    );

    return {
        hasRequirements,
        hasDesign,
        hasTasks,
        workflowValid: workflowResult.valid,
    };
}

/**
 * 执行 validate_spec 工具
 *
 * @param args - 工具参数
 * @param specValidator - 规范验证器
 * @returns 工具执行结果
 */
export async function executeValidateSpec(
    args: unknown,
    specValidator: ISpecValidator,
): Promise<ToolResult<ValidateSpecResult>> {
    try {
        // 验证参数
        const validatedArgs = validateValidateSpecArgs(args);

        // 验证规范完整性
        const validationResult = await specValidator.validateSpec(
            validatedArgs.featureName,
        );

        // 验证工作流程顺序
        const workflowResult = await specValidator.validateWorkflow(
            validatedArgs.featureName,
        );

        // 提取摘要
        const summary = extractSummary(validationResult, workflowResult);

        // 合并建议
        const suggestions: string[] = [];
        if (validationResult.suggestions) {
            suggestions.push(...validationResult.suggestions);
        }
        if (workflowResult.suggestions) {
            suggestions.push(...workflowResult.suggestions);
        }

        // 构建返回结果
        const result: ValidateSpecResult = {
            valid: validationResult.valid && workflowResult.valid,
            errors: validationResult.errors,
            warnings: validationResult.warnings,
            summary,
        };

        if (suggestions.length > 0) {
            result.suggestions = [...new Set(suggestions)]; // 去重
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
            error: `验证规范失败: ${String(error)}`,
        };
    }
}
