/**
 * 错误恢复机制
 *
 * 提供错误自动修复、修复建议和操作回滚功能
 * _需求: 2.5_
 */

import { MCPError, ErrorCode } from "../models/errors";
import { FileSystemOperator } from "./file-system";

/**
 * 修复结果接口
 */
export interface FixResult {
    /** 是否修复成功 */
    fixed: boolean;
    /** 修复消息 */
    message: string;
    /** 已应用的修复 */
    appliedFixes: string[];
}

/**
 * 操作记录接口
 */
export interface OperationRecord {
    /** 操作 ID */
    id: string;
    /** 操作类型 */
    type: "create" | "update" | "delete";
    /** 操作路径 */
    path: string;
    /** 原始内容（用于回滚） */
    originalContent?: string;
    /** 操作时间 */
    timestamp: Date;
}

/**
 * 错误恢复器
 *
 * 提供错误自动修复和操作回滚功能
 */
export class ErrorRecovery {
    private fs: FileSystemOperator;
    private operationHistory: OperationRecord[] = [];
    private maxHistorySize: number = 100;

    constructor(fs: FileSystemOperator) {
        this.fs = fs;
    }

    /**
     * 尝试自动修复错误
     *
     * @param error MCP 错误
     * @returns 修复结果
     */
    async attemptAutoFix(error: MCPError): Promise<FixResult> {
        const appliedFixes: string[] = [];
        let fixed = false;
        let message = "无法自动修复";

        // 获取可自动修复的建议
        const autoFixableSuggestions = error.getAutoFixableSuggestions();

        if (autoFixableSuggestions.length === 0) {
            return {
                fixed: false,
                message: "没有可自动修复的建议",
                appliedFixes: [],
            };
        }

        // 根据错误类型尝试修复
        switch (error.code) {
            case ErrorCode.DIRECTORY_CREATE_ERROR:
            case ErrorCode.FILE_WRITE_ERROR:
                // 尝试创建父目录
                if (error.details?.path) {
                    const result = await this.tryCreateParentDirectory(
                        error.details.path as string,
                    );
                    if (result.success) {
                        fixed = true;
                        appliedFixes.push("创建父目录");
                        message = result.message;
                    }
                }
                break;

            case ErrorCode.INVALID_FEATURE_NAME:
                // 特性名称格式化建议（不自动修复，只提供建议）
                message = "请使用 format_feature_name 工具转换特性名称";
                break;

            case ErrorCode.INVALID_EARS_SYNTAX:
                // EARS 语法修复建议
                message = await this.suggestEARSFix(error);
                break;

            case ErrorCode.INVALID_INCOSE_RULE:
                // INCOSE 规则修复建议
                message = await this.suggestINCOSEFix(error);
                break;

            case ErrorCode.INVALID_DOCUMENT_STRUCTURE:
                // 文档结构修复建议
                message = this.suggestDocumentStructureFix(error);
                break;

            default:
                message = "此错误类型不支持自动修复";
        }

        return {
            fixed,
            message,
            appliedFixes,
        };
    }

    /**
     * 提供修复建议
     *
     * @param error MCP 错误
     * @returns 修复建议列表
     */
    suggestFix(error: MCPError): string[] {
        const suggestions: string[] = [];

        // 添加错误自带的建议
        error.suggestions.forEach((s) => {
            suggestions.push(s.description);
            if (s.action) {
                suggestions.push(`  操作: ${s.action}`);
            }
        });

        // 根据错误类型添加额外建议
        switch (error.code) {
            case ErrorCode.FILE_NOT_FOUND:
                suggestions.push("确认文件路径是否正确");
                suggestions.push("检查工作空间配置");
                break;

            case ErrorCode.FILE_ALREADY_EXISTS:
                suggestions.push("如需更新文档，请使用 update_document 工具");
                suggestions.push("如需重新创建，请先手动删除现有文件");
                break;

            case ErrorCode.WORKFLOW_VIOLATION:
                suggestions.push("规范文档创建顺序: 需求 → 设计 → 任务");
                suggestions.push("使用 validate_spec 工具检查规范完整性");
                break;

            case ErrorCode.MISSING_REQUIREMENTS:
                suggestions.push("使用 create_spec 工具创建需求文档");
                break;

            case ErrorCode.MISSING_DESIGN:
                suggestions.push("使用 create_design 工具创建设计文档");
                suggestions.push("确保需求文档已存在");
                break;

            case ErrorCode.INVALID_EARS_SYNTAX:
                suggestions.push("EARS 模式包括:");
                suggestions.push(
                    "  - Ubiquitous: THE <system> SHALL <response>",
                );
                suggestions.push(
                    "  - Event-driven: WHEN <trigger>, THE <system> SHALL <response>",
                );
                suggestions.push(
                    "  - State-driven: WHILE <condition>, THE <system> SHALL <response>",
                );
                suggestions.push(
                    "  - Unwanted event: IF <condition>, THEN THE <system> SHALL <response>",
                );
                suggestions.push(
                    "  - Optional feature: WHERE <option>, THE <system> SHALL <response>",
                );
                suggestions.push(
                    "  - Complex: [WHERE] [WHILE] [WHEN/IF] THE <system> SHALL <response>",
                );
                break;

            case ErrorCode.INVALID_INCOSE_RULE:
                suggestions.push("INCOSE 质量规则要求:");
                suggestions.push("  - 使用主动语态");
                suggestions.push("  - 避免模糊术语（如 '快速'、'适当'）");
                suggestions.push("  - 避免逃避条款（如 '如果可能'）");
                suggestions.push("  - 每个需求只表达一个想法");
                suggestions.push("  - 使用明确可测量的条件");
                break;

            case ErrorCode.EMPTY_CONTENT:
                suggestions.push("请提供有效的文档内容");
                suggestions.push("内容不能为空或仅包含空白字符");
                break;
        }

        return suggestions;
    }

    /**
     * 记录操作（用于回滚）
     *
     * @param record 操作记录
     */
    recordOperation(record: OperationRecord): void {
        this.operationHistory.push(record);

        // 限制历史记录大小
        if (this.operationHistory.length > this.maxHistorySize) {
            this.operationHistory.shift();
        }
    }

    /**
     * 回滚操作
     *
     * @param operationId 操作 ID
     * @returns 是否回滚成功
     */
    async rollback(operationId: string): Promise<boolean> {
        const record = this.operationHistory.find((r) => r.id === operationId);

        if (!record) {
            return false;
        }

        try {
            switch (record.type) {
                case "create":
                    // 回滚创建操作：删除文件
                    if (await this.fs.fileExists(record.path)) {
                        await this.fs.deleteFile(record.path);
                    }
                    break;

                case "update":
                    // 回滚更新操作：恢复原始内容
                    if (record.originalContent !== undefined) {
                        await this.fs.writeFile(
                            record.path,
                            record.originalContent,
                        );
                    }
                    break;

                case "delete":
                    // 回滚删除操作：恢复文件
                    if (record.originalContent !== undefined) {
                        await this.fs.writeFile(
                            record.path,
                            record.originalContent,
                        );
                    }
                    break;
            }

            // 从历史记录中移除
            const index = this.operationHistory.indexOf(record);
            if (index > -1) {
                this.operationHistory.splice(index, 1);
            }

            return true;
        } catch {
            return false;
        }
    }

    /**
     * 回滚最近的操作
     *
     * @returns 是否回滚成功
     */
    async rollbackLast(): Promise<boolean> {
        if (this.operationHistory.length === 0) {
            return false;
        }

        const lastRecord =
            this.operationHistory[this.operationHistory.length - 1];
        return this.rollback(lastRecord.id);
    }

    /**
     * 获取操作历史
     *
     * @returns 操作记录列表
     */
    getOperationHistory(): OperationRecord[] {
        return [...this.operationHistory];
    }

    /**
     * 清除操作历史
     */
    clearHistory(): void {
        this.operationHistory = [];
    }

    /**
     * 生成操作 ID
     */
    generateOperationId(): string {
        return `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // ========================================================================
    // 私有方法
    // ========================================================================

    /**
     * 尝试创建父目录
     */
    private async tryCreateParentDirectory(
        path: string,
    ): Promise<{ success: boolean; message: string }> {
        try {
            const parentDir = path.substring(0, path.lastIndexOf("/"));
            if (parentDir) {
                await this.fs.createDirectory(parentDir);
                return {
                    success: true,
                    message: `已创建目录: ${parentDir}`,
                };
            }
            return {
                success: false,
                message: "无法确定父目录",
            };
        } catch (error) {
            return {
                success: false,
                message: `创建目录失败: ${error instanceof Error ? error.message : String(error)}`,
            };
        }
    }

    /**
     * 提供 EARS 语法修复建议
     */
    private async suggestEARSFix(error: MCPError): Promise<string> {
        const context = error.details?.context as string | undefined;
        if (!context) {
            return "请提供有效的 EARS 语句";
        }

        // 分析语句并提供建议
        const suggestions: string[] = [];

        if (!context.includes("SHALL") && !context.includes("应当")) {
            suggestions.push("添加 'SHALL' 或 '应当' 关键字");
        }

        if (
            !context.includes("WHEN") &&
            !context.includes("WHILE") &&
            !context.includes("IF") &&
            !context.includes("WHERE") &&
            !context.includes("THE")
        ) {
            suggestions.push(
                "添加适当的 EARS 模式关键字 (WHEN/WHILE/IF/WHERE/THE)",
            );
        }

        if (suggestions.length === 0) {
            return "请检查 EARS 语句的完整性和格式";
        }

        return `建议修复: ${suggestions.join("; ")}`;
    }

    /**
     * 提供 INCOSE 规则修复建议
     */
    private async suggestINCOSEFix(error: MCPError): Promise<string> {
        const context = error.details?.context as string | undefined;
        if (!context) {
            return "请提供有效的需求语句";
        }

        const suggestions: string[] = [];

        // 检查模糊术语
        const vagueTerms = ["快速", "适当", "足够", "合理", "良好", "高效"];
        for (const term of vagueTerms) {
            if (context.includes(term)) {
                suggestions.push(`将 '${term}' 替换为具体的可测量值`);
            }
        }

        // 检查逃避条款
        const escapeTerms = ["如果可能", "尽可能", "在可行的情况下"];
        for (const term of escapeTerms) {
            if (context.includes(term)) {
                suggestions.push(`移除逃避条款 '${term}'`);
            }
        }

        if (suggestions.length === 0) {
            return "请检查需求语句是否符合 INCOSE 质量规则";
        }

        return `建议修复: ${suggestions.join("; ")}`;
    }

    /**
     * 提供文档结构修复建议
     */
    private suggestDocumentStructureFix(error: MCPError): string {
        const docType = error.details?.docType as string | undefined;
        const missingSections = error.details?.context as string | undefined;

        if (!docType || !missingSections) {
            return "请检查文档结构完整性";
        }

        return `请在 ${docType} 文档中添加以下章节: ${missingSections}`;
    }
}

/**
 * 创建错误恢复器实例
 */
export function createErrorRecovery(fs: FileSystemOperator): ErrorRecovery {
    return new ErrorRecovery(fs);
}
