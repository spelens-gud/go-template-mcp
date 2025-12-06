/**
 * 规范验证器
 *
 * 验证规范文档的完整性和工作流程顺序
 * _需求: 2.1, 2.2, 2.5, 1.2, 4.2, 7.2, 4.3, 7.4, 12.1, 12.3, 12.4_
 */

import {
    ValidationResult,
    ValidationError,
    ValidationWarning,
    EARSValidationResult,
} from "../models/validation";
import {
    REQUIREMENTS_SECTIONS,
    DESIGN_SECTIONS,
    TASKS_SECTIONS,
} from "../models/document-structure";
import { validateEARSSyntax } from "../utils/ears-patterns";
import { IFileSystemOperator } from "./file-system";
import { getLogger, type ILogger } from "./logger";

/**
 * 文档类型
 */
export type DocumentType = "requirements" | "design" | "tasks";

/**
 * INCOSE 验证错误码
 */
export const INCOSE_ERROR_CODES = {
    /** 被动语态 */
    PASSIVE_VOICE: "INCOSE_PASSIVE_VOICE",
    /** 模糊术语 */
    VAGUE_TERM: "INCOSE_VAGUE_TERM",
    /** 逃避条款 */
    ESCAPE_CLAUSE: "INCOSE_ESCAPE_CLAUSE",
    /** 否定语句 */
    NEGATIVE_STATEMENT: "INCOSE_NEGATIVE_STATEMENT",
    /** 多个想法 */
    MULTIPLE_THOUGHTS: "INCOSE_MULTIPLE_THOUGHTS",
    /** 代词使用 */
    PRONOUN_USAGE: "INCOSE_PRONOUN_USAGE",
    /** 绝对术语 */
    ABSOLUTE_TERM: "INCOSE_ABSOLUTE_TERM",
} as const;

/**
 * 文档结构验证错误码
 */
export const STRUCTURE_ERROR_CODES = {
    /** 缺少章节 */
    MISSING_SECTION: "STRUCTURE_MISSING_SECTION",
    /** 无效的任务格式 */
    INVALID_TASK_FORMAT: "STRUCTURE_INVALID_TASK_FORMAT",
} as const;

/**
 * 工作流程验证错误码
 */
export const WORKFLOW_ERROR_CODES = {
    /** 缺少需求文档 */
    MISSING_REQUIREMENTS: "WORKFLOW_MISSING_REQUIREMENTS",
    /** 缺少设计文档 */
    MISSING_DESIGN: "WORKFLOW_MISSING_DESIGN",
    /** 工作流程顺序错误 */
    INVALID_ORDER: "WORKFLOW_INVALID_ORDER",
} as const;

/**
 * 模糊术语列表
 */
const VAGUE_TERMS = [
    "快速",
    "快",
    "慢",
    "及时",
    "适当",
    "足够",
    "合理",
    "有效",
    "高效",
    "良好",
    "正常",
    "适度",
    "大量",
    "少量",
    "一些",
    "很多",
    "几乎",
    "大约",
    "大概",
    "可能",
    "也许",
    "quickly",
    "fast",
    "slow",
    "adequate",
    "appropriate",
    "sufficient",
    "reasonable",
    "effective",
    "efficient",
    "good",
    "normal",
    "some",
    "many",
    "few",
    "almost",
    "about",
    "approximately",
    "maybe",
    "perhaps",
];

/**
 * 逃避条款列表
 */
const ESCAPE_CLAUSES = [
    "如果可能",
    "在可能的情况下",
    "尽可能",
    "尽量",
    "视情况而定",
    "根据需要",
    "必要时",
    "适当时",
    "在适当的时候",
    "if possible",
    "where possible",
    "when possible",
    "as needed",
    "as appropriate",
    "as necessary",
    "if applicable",
    "where applicable",
    "when applicable",
];

/**
 * 绝对术语列表
 */
const ABSOLUTE_TERMS = [
    "永远",
    "从不",
    "总是",
    "绝对",
    "完全",
    "100%",
    "never",
    "always",
    "absolutely",
    "completely",
    "100%",
];

/**
 * 代词列表
 */
const PRONOUNS = [
    "它",
    "它们",
    "他",
    "她",
    "他们",
    "她们",
    "这",
    "那",
    "这些",
    "那些",
    "it",
    "they",
    "them",
    "this",
    "that",
    "these",
    "those",
];

/**
 * 被动语态标识词
 */
const PASSIVE_INDICATORS = [
    "被",
    "由",
    "受到",
    "is done",
    "was done",
    "be done",
    "been done",
    "is performed",
    "was performed",
    "be performed",
    "been performed",
];

/**
 * 规范验证器接口
 */
export interface ISpecValidator {
    /** 验证规范完整性 */
    validateSpec(featureName: string): Promise<ValidationResult>;
    /** 验证工作流程顺序 */
    validateWorkflow(featureName: string): Promise<ValidationResult>;
    /** 验证 EARS 语法 */
    validateEARS(content: string): EARSValidationResult;
    /** 验证 INCOSE 规则 */
    validateINCOSE(content: string): ValidationResult;
    /** 验证文档结构 */
    validateDocumentStructure(
        content: string,
        docType: DocumentType,
    ): ValidationResult;
}

/**
 * 规范验证器
 *
 * 提供规范文档的完整性验证、工作流程验证、EARS 语法验证和 INCOSE 规则验证
 */
export class SpecValidator implements ISpecValidator {
    private readonly fileSystem: IFileSystemOperator;
    private readonly specsDir: string;
    private readonly logger: ILogger;

    /**
     * 创建规范验证器
     *
     * @param fileSystem - 文件系统操作器
     * @param specsDir - 规范目录路径，默认为 .kiro/specs
     * @param logger - 日志记录器（可选，默认使用全局日志记录器）
     */
    constructor(
        fileSystem: IFileSystemOperator,
        specsDir = ".kiro/specs",
        logger?: ILogger,
    ) {
        this.fileSystem = fileSystem;
        this.specsDir = specsDir;
        this.logger = logger ?? getLogger();
    }

    /**
     * 获取文档路径
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @returns 文档路径
     */
    private getDocumentPath(
        featureName: string,
        docType: DocumentType,
    ): string {
        return `${this.specsDir}/${featureName}/${docType}.md`;
    }

    /**
     * 检查文档是否存在
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @returns 文档是否存在
     */
    private async documentExists(
        featureName: string,
        docType: DocumentType,
    ): Promise<boolean> {
        const path = this.getDocumentPath(featureName, docType);
        return this.fileSystem.fileExists(path);
    }

    /**
     * 验证规范完整性
     *
     * 检查规范的所有文档是否存在，并验证工作流程顺序
     *
     * @param featureName - 特性名称
     * @returns 验证结果
     */
    async validateSpec(featureName: string): Promise<ValidationResult> {
        this.logger.debug("开始验证规范完整性", {
            operation: "validateSpec",
            featureName,
        });

        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];

        // 检查各文档是否存在
        const hasRequirements = await this.documentExists(
            featureName,
            "requirements",
        );
        const hasDesign = await this.documentExists(featureName, "design");
        const hasTasks = await this.documentExists(featureName, "tasks");

        // 验证工作流程顺序
        const workflowResult = await this.validateWorkflow(featureName);
        errors.push(...workflowResult.errors);
        warnings.push(...workflowResult.warnings);

        // 添加缺失文档的警告
        if (!hasRequirements) {
            warnings.push({
                code: WORKFLOW_ERROR_CODES.MISSING_REQUIREMENTS,
                message: "规范缺少需求文档",
                suggestion: "请先创建需求文档 (requirements.md)",
            });
        }
        if (!hasDesign && hasRequirements) {
            warnings.push({
                code: WORKFLOW_ERROR_CODES.MISSING_DESIGN,
                message: "规范缺少设计文档",
                suggestion: "请创建设计文档 (design.md)",
            });
        }
        if (!hasTasks && hasDesign) {
            warnings.push({
                code: "WORKFLOW_MISSING_TASKS",
                message: "规范缺少任务列表",
                suggestion: "请创建任务列表 (tasks.md)",
            });
        }

        const result = {
            valid: errors.length === 0,
            errors,
            warnings,
            suggestions:
                errors.length > 0
                    ? ["请按照正确的工作流程顺序创建文档: 需求 → 设计 → 任务"]
                    : undefined,
        };

        this.logger.info("规范验证完成", {
            operation: "validateSpec",
            featureName,
            valid: result.valid,
            errorCount: errors.length,
            warningCount: warnings.length,
        });

        return result;
    }

    /**
     * 验证工作流程顺序
     *
     * 检查文档创建顺序是否符合工作流程要求:
     * - 设计文档存在时，需求文档必须存在
     * - 任务列表存在时，设计文档必须存在
     *
     * @param featureName - 特性名称
     * @returns 验证结果
     */
    async validateWorkflow(featureName: string): Promise<ValidationResult> {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];

        const hasRequirements = await this.documentExists(
            featureName,
            "requirements",
        );
        const hasDesign = await this.documentExists(featureName, "design");
        const hasTasks = await this.documentExists(featureName, "tasks");

        // 检查工作流程顺序
        if (hasDesign && !hasRequirements) {
            errors.push({
                code: WORKFLOW_ERROR_CODES.INVALID_ORDER,
                message: "工作流程顺序错误: 设计文档存在但需求文档不存在",
                context: `特性: ${featureName}`,
            });
        }

        if (hasTasks && !hasDesign) {
            errors.push({
                code: WORKFLOW_ERROR_CODES.INVALID_ORDER,
                message: "工作流程顺序错误: 任务列表存在但设计文档不存在",
                context: `特性: ${featureName}`,
            });
        }

        if (hasTasks && !hasRequirements) {
            errors.push({
                code: WORKFLOW_ERROR_CODES.INVALID_ORDER,
                message: "工作流程顺序错误: 任务列表存在但需求文档不存在",
                context: `特性: ${featureName}`,
            });
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings,
            suggestions:
                errors.length > 0
                    ? ["正确的文档创建顺序: 需求文档 → 设计文档 → 任务列表"]
                    : undefined,
        };
    }

    /**
     * 验证 EARS 语法
     *
     * @param content - 验收标准内容
     * @returns EARS 验证结果
     */
    validateEARS(content: string): EARSValidationResult {
        return validateEARSSyntax(content);
    }

    /**
     * 验证 INCOSE 规则
     *
     * 检查需求语句是否符合 INCOSE 质量规则:
     * - 主动语态
     * - 无模糊术语
     * - 无逃避条款
     * - 无否定语句
     * - 单一想法
     * - 无代词
     * - 无绝对术语
     *
     * @param content - 需求语句内容
     * @returns 验证结果
     */
    validateINCOSE(content: string): ValidationResult {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];
        const suggestions: string[] = [];

        if (!content || content.trim().length === 0) {
            errors.push({
                code: "INCOSE_EMPTY_CONTENT",
                message: "需求语句不能为空",
            });
            return { valid: false, errors, warnings };
        }

        const lowerContent = content.toLowerCase();

        // 检查被动语态
        for (const indicator of PASSIVE_INDICATORS) {
            if (lowerContent.includes(indicator.toLowerCase())) {
                warnings.push({
                    code: INCOSE_ERROR_CODES.PASSIVE_VOICE,
                    message: `检测到可能的被动语态: "${indicator}"`,
                    suggestion: "建议使用主动语态，明确指出执行动作的主体",
                });
                suggestions.push(
                    `将被动语态 "${indicator}" 改为主动语态，明确指出系统或组件名称`,
                );
                break;
            }
        }

        // 检查模糊术语
        for (const term of VAGUE_TERMS) {
            if (lowerContent.includes(term.toLowerCase())) {
                errors.push({
                    code: INCOSE_ERROR_CODES.VAGUE_TERM,
                    message: `使用了模糊术语: "${term}"`,
                    context: content,
                });
                suggestions.push(
                    `将模糊术语 "${term}" 替换为具体的、可测量的值`,
                );
            }
        }

        // 检查逃避条款
        for (const clause of ESCAPE_CLAUSES) {
            if (lowerContent.includes(clause.toLowerCase())) {
                errors.push({
                    code: INCOSE_ERROR_CODES.ESCAPE_CLAUSE,
                    message: `使用了逃避条款: "${clause}"`,
                    context: content,
                });
                suggestions.push(
                    `移除逃避条款 "${clause}"，明确指定条件或行为`,
                );
            }
        }

        // 检查绝对术语
        for (const term of ABSOLUTE_TERMS) {
            if (lowerContent.includes(term.toLowerCase())) {
                warnings.push({
                    code: INCOSE_ERROR_CODES.ABSOLUTE_TERM,
                    message: `使用了绝对术语: "${term}"`,
                    suggestion: "考虑使用更现实的表述，避免绝对化",
                });
            }
        }

        // 检查代词
        for (const pronoun of PRONOUNS) {
            // 使用单词边界匹配，避免误匹配
            const regex = new RegExp(`\\b${pronoun}\\b`, "i");
            if (regex.test(content)) {
                warnings.push({
                    code: INCOSE_ERROR_CODES.PRONOUN_USAGE,
                    message: `使用了代词: "${pronoun}"`,
                    suggestion: "建议使用具体的名词替代代词，避免歧义",
                });
                suggestions.push(
                    `将代词 "${pronoun}" 替换为具体的系统或组件名称`,
                );
            }
        }

        // 检查否定语句 (SHALL NOT)
        if (
            /shall\s+not/i.test(content) ||
            /不应当|不应该|不得/.test(content)
        ) {
            warnings.push({
                code: INCOSE_ERROR_CODES.NEGATIVE_STATEMENT,
                message: "检测到否定语句",
                suggestion: "建议将否定语句改写为肯定语句，描述系统应该做什么",
            });
        }

        // 检查多个想法（通过检测多个 SHALL 或分号/和）
        const shallCount = (content.match(/shall/gi) || []).length;
        if (shallCount > 1) {
            warnings.push({
                code: INCOSE_ERROR_CODES.MULTIPLE_THOUGHTS,
                message: "需求可能包含多个想法（检测到多个 SHALL）",
                suggestion:
                    "建议将需求拆分为多个独立的需求，每个需求只表达一个想法",
            });
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings,
            suggestions: suggestions.length > 0 ? suggestions : undefined,
        };
    }

    /**
     * 验证文档结构
     *
     * 检查文档是否包含所有必需的章节
     *
     * @param content - 文档内容
     * @param docType - 文档类型
     * @returns 验证结果
     */
    validateDocumentStructure(
        content: string,
        docType: DocumentType,
    ): ValidationResult {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];

        if (!content || content.trim().length === 0) {
            errors.push({
                code: STRUCTURE_ERROR_CODES.MISSING_SECTION,
                message: "文档内容为空",
            });
            return { valid: false, errors, warnings };
        }

        // 获取必需章节
        let requiredSections: readonly string[];
        switch (docType) {
            case "requirements":
                requiredSections = REQUIREMENTS_SECTIONS;
                break;
            case "design":
                requiredSections = DESIGN_SECTIONS;
                break;
            case "tasks":
                requiredSections = TASKS_SECTIONS;
                break;
            default:
                errors.push({
                    code: "INVALID_DOC_TYPE",
                    message: `无效的文档类型: ${docType}`,
                });
                return { valid: false, errors, warnings };
        }

        // 检查每个必需章节
        for (const section of requiredSections) {
            // 使用正则表达式匹配章节标题（支持 # 或 ## 开头）
            const sectionRegex = new RegExp(`^#{1,2}\\s*${section}`, "m");
            if (!sectionRegex.test(content)) {
                errors.push({
                    code: STRUCTURE_ERROR_CODES.MISSING_SECTION,
                    message: `文档缺少必需章节: ${section}`,
                    context: `文档类型: ${docType}`,
                });
            }
        }

        // 对于任务列表，额外检查任务格式
        if (docType === "tasks") {
            const taskFormatResult = this.validateTaskFormat(content);
            errors.push(...taskFormatResult.errors);
            warnings.push(...taskFormatResult.warnings);
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings,
            suggestions:
                errors.length > 0
                    ? [
                          `请确保文档包含所有必需章节: ${requiredSections.join(", ")}`,
                      ]
                    : undefined,
        };
    }

    /**
     * 验证任务格式
     *
     * 检查任务列表中的任务是否使用正确的复选框格式
     *
     * @param content - 任务列表内容
     * @returns 验证结果
     */
    private validateTaskFormat(content: string): ValidationResult {
        const errors: ValidationError[] = [];
        const warnings: ValidationWarning[] = [];

        const lines = content.split("\n");
        let lineNumber = 0;

        for (const line of lines) {
            lineNumber++;
            const trimmedLine = line.trim();

            // 检查是否是任务行（以 - 开头）
            if (trimmedLine.startsWith("-") && !trimmedLine.startsWith("---")) {
                // 检查是否使用了正确的复选框格式
                const validTaskFormat = /^-\s*\[\s*[xX ]?\s*\]\*?\s+/.test(
                    trimmedLine,
                );
                const isListItem = /^-\s+[^[\s]/.test(trimmedLine);

                // 如果看起来像任务但格式不正确
                if (!validTaskFormat && !isListItem && trimmedLine.length > 2) {
                    warnings.push({
                        code: STRUCTURE_ERROR_CODES.INVALID_TASK_FORMAT,
                        message: `第 ${lineNumber} 行: 任务格式可能不正确`,
                        line: lineNumber,
                        suggestion:
                            "任务应使用格式: - [ ] 任务描述 或 - [x] 已完成任务",
                    });
                }
            }
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings,
        };
    }
}

/**
 * 创建规范验证器实例
 *
 * @param fileSystem - 文件系统操作器
 * @param specsDir - 规范目录路径
 * @param logger - 日志记录器（可选）
 * @returns 规范验证器实例
 */
export function createSpecValidator(
    fileSystem: IFileSystemOperator,
    specsDir = ".kiro/specs",
    logger?: ILogger,
): SpecValidator {
    return new SpecValidator(fileSystem, specsDir, logger);
}

// 重新导出 EARS 相关函数，方便外部使用
export {
    validateEARSSyntax,
    identifyEARSPattern,
    validateComplexClauseOrder,
} from "../utils/ears-patterns";
