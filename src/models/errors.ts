/**
 * 错误模型
 *
 * 定义项目特定的错误类型和错误处理机制
 * _需求: 1.4, 1.5, 3.2, 4.3, 4.5, 7.4, 10.3, 10.5, 11.3, 11.4, 12.2, 12.3, 12.4_
 */

/**
 * 错误码
 *
 * 定义所有可能的错误类型
 */
export enum ErrorCode {
    // 文件系统错误 (1xxx)
    /** 文件未找到 */
    FILE_NOT_FOUND = "FILE_NOT_FOUND",
    /** 文件已存在 */
    FILE_ALREADY_EXISTS = "FILE_ALREADY_EXISTS",
    /** 文件读取错误 */
    FILE_READ_ERROR = "FILE_READ_ERROR",
    /** 文件写入错误 */
    FILE_WRITE_ERROR = "FILE_WRITE_ERROR",
    /** 目录创建错误 */
    DIRECTORY_CREATE_ERROR = "DIRECTORY_CREATE_ERROR",
    /** 权限错误 */
    PERMISSION_ERROR = "PERMISSION_ERROR",

    // 验证错误 (2xxx)
    /** 无效的特性名称 */
    INVALID_FEATURE_NAME = "INVALID_FEATURE_NAME",
    /** 无效的内容 */
    INVALID_CONTENT = "INVALID_CONTENT",
    /** 无效的文档类型 */
    INVALID_DOC_TYPE = "INVALID_DOC_TYPE",
    /** 空内容 */
    EMPTY_CONTENT = "EMPTY_CONTENT",
    /** 无效的参数 */
    INVALID_PARAMETER = "INVALID_PARAMETER",

    // 工作流程错误 (3xxx)
    /** 工作流程违规 */
    WORKFLOW_VIOLATION = "WORKFLOW_VIOLATION",
    /** 缺少需求文档 */
    MISSING_REQUIREMENTS = "MISSING_REQUIREMENTS",
    /** 缺少设计文档 */
    MISSING_DESIGN = "MISSING_DESIGN",
    /** 缺少任务列表 */
    MISSING_TASKS = "MISSING_TASKS",

    // 格式错误 (4xxx)
    /** 无效的 EARS 语法 */
    INVALID_EARS_SYNTAX = "INVALID_EARS_SYNTAX",
    /** 无效的 INCOSE 规则 */
    INVALID_INCOSE_RULE = "INVALID_INCOSE_RULE",
    /** 无效的 Markdown 格式 */
    INVALID_MARKDOWN = "INVALID_MARKDOWN",
    /** 文档结构错误 */
    INVALID_DOCUMENT_STRUCTURE = "INVALID_DOCUMENT_STRUCTURE",

    // 通用错误 (9xxx)
    /** 未知错误 */
    UNKNOWN_ERROR = "UNKNOWN_ERROR",
    /** 操作取消 */
    OPERATION_CANCELLED = "OPERATION_CANCELLED",
}

/**
 * 错误详情接口
 */
export interface ErrorDetails {
    /** 相关路径 */
    path?: string;
    /** 相关名称 */
    name?: string;
    /** 文档类型 */
    docType?: string;
    /** 行号 */
    line?: number;
    /** 列号 */
    column?: number;
    /** 上下文信息 */
    context?: string;
    /** 原始错误 */
    cause?: Error;
    /** 其他详情 */
    [key: string]: unknown;
}

/**
 * 修复建议接口
 */
export interface FixSuggestion {
    /** 建议描述 */
    description: string;
    /** 建议的操作 */
    action?: string;
    /** 是否可自动修复 */
    autoFixable: boolean;
}

/**
 * MCP 错误类
 *
 * 提供结构化的错误信息和修复建议
 */
export class MCPError extends Error {
    public readonly code: ErrorCode;
    public readonly details?: ErrorDetails;
    public readonly suggestions: FixSuggestion[];
    public readonly timestamp: Date;

    constructor(
        code: ErrorCode,
        message: string,
        details?: ErrorDetails,
        suggestions?: FixSuggestion[],
    ) {
        super(message);
        this.name = "MCPError";
        this.code = code;
        this.details = details;
        this.suggestions = suggestions || [];
        this.timestamp = new Date();

        // 保持正确的原型链
        Object.setPrototypeOf(this, MCPError.prototype);
    }

    /**
     * 转换为 JSON 格式
     */
    toJSON(): {
        code: ErrorCode;
        message: string;
        details?: ErrorDetails;
        suggestions: FixSuggestion[];
        timestamp: string;
    } {
        return {
            code: this.code,
            message: this.message,
            details: this.details,
            suggestions: this.suggestions,
            timestamp: this.timestamp.toISOString(),
        };
    }

    /**
     * 获取用户友好的错误消息
     */
    getUserMessage(): string {
        let msg = this.message;
        if (this.suggestions.length > 0) {
            msg += "\n\n建议:";
            this.suggestions.forEach((s, i) => {
                msg += `\n${i + 1}. ${s.description}`;
                if (s.action) {
                    msg += ` (${s.action})`;
                }
            });
        }
        return msg;
    }

    /**
     * 检查是否可自动修复
     */
    isAutoFixable(): boolean {
        return this.suggestions.some((s) => s.autoFixable);
    }

    /**
     * 获取可自动修复的建议
     */
    getAutoFixableSuggestions(): FixSuggestion[] {
        return this.suggestions.filter((s) => s.autoFixable);
    }
}

// ============================================================================
// 错误工厂方法 - 文件系统错误
// ============================================================================

/**
 * 创建文件未找到错误
 */
export function fileNotFoundError(path: string): MCPError {
    return new MCPError(
        ErrorCode.FILE_NOT_FOUND,
        `文件未找到: ${path}`,
        { path },
        [
            {
                description: "检查文件路径是否正确",
                autoFixable: false,
            },
            {
                description: "确认文件是否已创建",
                action: "使用相应的创建工具创建文件",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建文件已存在错误
 */
export function fileAlreadyExistsError(path: string): MCPError {
    return new MCPError(
        ErrorCode.FILE_ALREADY_EXISTS,
        `文件已存在: ${path}`,
        { path },
        [
            {
                description: "使用更新操作而非创建操作",
                action: "调用 update_document 工具",
                autoFixable: false,
            },
            {
                description: "如需覆盖，请先删除现有文件",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建文件读取错误
 */
export function fileReadError(path: string, cause?: Error): MCPError {
    return new MCPError(
        ErrorCode.FILE_READ_ERROR,
        `文件读取失败: ${path}`,
        { path, cause },
        [
            {
                description: "检查文件是否存在",
                autoFixable: false,
            },
            {
                description: "检查文件权限",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建文件写入错误
 */
export function fileWriteError(path: string, cause?: Error): MCPError {
    return new MCPError(
        ErrorCode.FILE_WRITE_ERROR,
        `文件写入失败: ${path}`,
        { path, cause },
        [
            {
                description: "检查目录是否存在",
                autoFixable: true,
            },
            {
                description: "检查文件权限",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建目录创建错误
 */
export function directoryCreateError(path: string, cause?: Error): MCPError {
    return new MCPError(
        ErrorCode.DIRECTORY_CREATE_ERROR,
        `目录创建失败: ${path}`,
        { path, cause },
        [
            {
                description: "检查父目录是否存在",
                autoFixable: true,
            },
            {
                description: "检查目录权限",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建权限错误
 */
export function permissionError(path: string): MCPError {
    return new MCPError(
        ErrorCode.PERMISSION_ERROR,
        `权限不足: ${path}`,
        { path },
        [
            {
                description: "检查文件系统权限",
                autoFixable: false,
            },
            {
                description: "确认当前用户有读写权限",
                autoFixable: false,
            },
        ],
    );
}

// ============================================================================
// 错误工厂方法 - 验证错误
// ============================================================================

/**
 * 创建无效特性名称错误
 */
export function invalidFeatureNameError(name: string): MCPError {
    return new MCPError(
        ErrorCode.INVALID_FEATURE_NAME,
        `无效的特性名称: ${name}`,
        { name },
        [
            {
                description: "特性名称不能为空",
                autoFixable: false,
            },
            {
                description:
                    "使用 format_feature_name 工具转换为 kebab-case 格式",
                action: "调用 format_feature_name 工具",
                autoFixable: true,
            },
        ],
    );
}

/**
 * 创建无效内容错误
 */
export function invalidContentError(reason: string): MCPError {
    return new MCPError(
        ErrorCode.INVALID_CONTENT,
        `无效的内容: ${reason}`,
        { context: reason },
        [
            {
                description: "检查内容格式是否正确",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建无效文档类型错误
 */
export function invalidDocTypeError(docType: string): MCPError {
    return new MCPError(
        ErrorCode.INVALID_DOC_TYPE,
        `无效的文档类型: ${docType}`,
        { docType },
        [
            {
                description: "文档类型必须是 requirements、design 或 tasks",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建空内容错误
 */
export function emptyContentError(): MCPError {
    return new MCPError(ErrorCode.EMPTY_CONTENT, "内容不能为空", undefined, [
        {
            description: "请提供有效的文档内容",
            autoFixable: false,
        },
    ]);
}

/**
 * 创建无效参数错误
 */
export function invalidParameterError(
    paramName: string,
    reason: string,
): MCPError {
    return new MCPError(
        ErrorCode.INVALID_PARAMETER,
        `无效的参数 ${paramName}: ${reason}`,
        { name: paramName, context: reason },
        [
            {
                description: `检查参数 ${paramName} 的值`,
                autoFixable: false,
            },
        ],
    );
}

// ============================================================================
// 错误工厂方法 - 工作流程错误
// ============================================================================

/**
 * 创建工作流程违规错误
 */
export function workflowViolationError(
    message: string,
    details?: ErrorDetails,
): MCPError {
    return new MCPError(ErrorCode.WORKFLOW_VIOLATION, message, details, [
        {
            description: "遵循正确的文档创建顺序: 需求 → 设计 → 任务",
            autoFixable: false,
        },
    ]);
}

/**
 * 创建缺少需求文档错误
 */
export function missingRequirementsError(featureName: string): MCPError {
    return new MCPError(
        ErrorCode.MISSING_REQUIREMENTS,
        `缺少需求文档: ${featureName}`,
        { name: featureName },
        [
            {
                description: "请先创建需求文档",
                action: "调用 create_spec 工具",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建缺少设计文档错误
 */
export function missingDesignError(featureName: string): MCPError {
    return new MCPError(
        ErrorCode.MISSING_DESIGN,
        `缺少设计文档: ${featureName}`,
        { name: featureName },
        [
            {
                description: "请先创建设计文档",
                action: "调用 create_design 工具",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建缺少任务列表错误
 */
export function missingTasksError(featureName: string): MCPError {
    return new MCPError(
        ErrorCode.MISSING_TASKS,
        `缺少任务列表: ${featureName}`,
        { name: featureName },
        [
            {
                description: "请先创建任务列表",
                action: "调用 create_tasks 工具",
                autoFixable: false,
            },
        ],
    );
}

// ============================================================================
// 错误工厂方法 - 格式错误
// ============================================================================

/**
 * 创建无效 EARS 语法错误
 */
export function invalidEARSSyntaxError(
    statement: string,
    line?: number,
): MCPError {
    return new MCPError(
        ErrorCode.INVALID_EARS_SYNTAX,
        `无效的 EARS 语法: ${statement}`,
        { context: statement, line },
        [
            {
                description:
                    "验收标准必须遵循 EARS 六种模式之一: Ubiquitous、Event-driven、State-driven、Unwanted event、Optional feature、Complex",
                autoFixable: true,
            },
            {
                description: "使用 validate_ears 工具检查语法",
                action: "调用 validate_ears 工具",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建无效 INCOSE 规则错误
 */
export function invalidINCOSERuleError(
    rule: string,
    suggestion?: string,
): MCPError {
    const suggestions: FixSuggestion[] = [
        {
            description: `违反 INCOSE 规则: ${rule}`,
            autoFixable: true,
        },
    ];

    if (suggestion) {
        suggestions.push({
            description: suggestion,
            autoFixable: true,
        });
    }

    return new MCPError(
        ErrorCode.INVALID_INCOSE_RULE,
        `违反 INCOSE 质量规则: ${rule}`,
        { context: rule },
        suggestions,
    );
}

/**
 * 创建无效 Markdown 格式错误
 */
export function invalidMarkdownError(reason: string, line?: number): MCPError {
    return new MCPError(
        ErrorCode.INVALID_MARKDOWN,
        `无效的 Markdown 格式: ${reason}`,
        { context: reason, line },
        [
            {
                description: "检查 Markdown 语法",
                autoFixable: false,
            },
        ],
    );
}

/**
 * 创建文档结构错误
 */
export function invalidDocumentStructureError(
    docType: string,
    missingSections: string[],
): MCPError {
    return new MCPError(
        ErrorCode.INVALID_DOCUMENT_STRUCTURE,
        `文档结构不完整，缺少章节: ${missingSections.join(", ")}`,
        { docType, context: missingSections.join(", ") },
        [
            {
                description: `${docType} 文档必须包含以下章节: ${missingSections.join(", ")}`,
                autoFixable: true,
            },
        ],
    );
}

// ============================================================================
// 错误工厂方法 - 通用错误
// ============================================================================

/**
 * 创建未知错误
 */
export function unknownError(message: string, cause?: Error): MCPError {
    return new MCPError(ErrorCode.UNKNOWN_ERROR, message, { cause }, [
        {
            description: "请检查错误详情并重试",
            autoFixable: false,
        },
    ]);
}

/**
 * 创建操作取消错误
 */
export function operationCancelledError(operation: string): MCPError {
    return new MCPError(
        ErrorCode.OPERATION_CANCELLED,
        `操作已取消: ${operation}`,
        { context: operation },
        [],
    );
}

// ============================================================================
// 错误包装和转换
// ============================================================================

/**
 * 包装错误
 *
 * 将普通错误包装为 MCPError
 */
export function wrapError(error: unknown, context?: string): MCPError {
    if (error instanceof MCPError) {
        return error;
    }

    if (error instanceof Error) {
        const message = context
            ? `${context}: ${error.message}`
            : error.message;
        return new MCPError(ErrorCode.UNKNOWN_ERROR, message, {
            cause: error,
        });
    }

    const message = context ? `${context}: ${String(error)}` : String(error);
    return new MCPError(ErrorCode.UNKNOWN_ERROR, message);
}

/**
 * 检查是否为 MCPError
 */
export function isMCPError(error: unknown): error is MCPError {
    return error instanceof MCPError;
}

/**
 * 获取错误码的描述
 */
export function getErrorCodeDescription(code: ErrorCode): string {
    const descriptions: Record<ErrorCode, string> = {
        [ErrorCode.FILE_NOT_FOUND]: "文件未找到",
        [ErrorCode.FILE_ALREADY_EXISTS]: "文件已存在",
        [ErrorCode.FILE_READ_ERROR]: "文件读取错误",
        [ErrorCode.FILE_WRITE_ERROR]: "文件写入错误",
        [ErrorCode.DIRECTORY_CREATE_ERROR]: "目录创建错误",
        [ErrorCode.PERMISSION_ERROR]: "权限错误",
        [ErrorCode.INVALID_FEATURE_NAME]: "无效的特性名称",
        [ErrorCode.INVALID_CONTENT]: "无效的内容",
        [ErrorCode.INVALID_DOC_TYPE]: "无效的文档类型",
        [ErrorCode.EMPTY_CONTENT]: "空内容",
        [ErrorCode.INVALID_PARAMETER]: "无效的参数",
        [ErrorCode.WORKFLOW_VIOLATION]: "工作流程违规",
        [ErrorCode.MISSING_REQUIREMENTS]: "缺少需求文档",
        [ErrorCode.MISSING_DESIGN]: "缺少设计文档",
        [ErrorCode.MISSING_TASKS]: "缺少任务列表",
        [ErrorCode.INVALID_EARS_SYNTAX]: "无效的 EARS 语法",
        [ErrorCode.INVALID_INCOSE_RULE]: "违反 INCOSE 规则",
        [ErrorCode.INVALID_MARKDOWN]: "无效的 Markdown 格式",
        [ErrorCode.INVALID_DOCUMENT_STRUCTURE]: "文档结构错误",
        [ErrorCode.UNKNOWN_ERROR]: "未知错误",
        [ErrorCode.OPERATION_CANCELLED]: "操作已取消",
    };

    return descriptions[code] || "未知错误";
}
