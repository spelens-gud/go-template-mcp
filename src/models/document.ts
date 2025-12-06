/**
 * 文档模型
 *
 * 定义文档相关的数据结构
 * _需求: 1.1, 3.1, 4.1_
 */

/**
 * 文档类型
 */
export type DocumentType = "requirements" | "design" | "tasks";

/**
 * 文档元数据
 */
export interface DocumentMetadata {
    /** 文件大小（字节） */
    size: number;
    /** 行数 */
    lines: number;
    /** 是否为空 */
    isEmpty: boolean;
}

/**
 * 文档内容
 *
 * 表示读取的文档内容及其元数据
 */
export interface DocumentContent {
    /** 文件路径 */
    filePath: string;

    /** 文档内容 */
    content: string;

    /** 文档类型 */
    type: DocumentType;

    /** 元数据 */
    metadata?: DocumentMetadata;
}

/**
 * 文档操作结果
 *
 * 表示文档创建、更新等操作的结果
 */
export interface DocumentResult {
    /** 操作是否成功 */
    success: boolean;
    /** 文件路径 */
    filePath: string;
    /** 操作消息 */
    message: string;
    /** 错误信息（如果有） */
    error?: string;
}

/**
 * 任务统计
 *
 * 任务列表的统计信息
 */
export interface TaskStatistics {
    /** 总任务数 */
    total: number;
    /** 已完成任务数 */
    completed: number;
    /** 待办任务数 */
    pending: number;
    /** 可选任务数 */
    optional: number;
    /** 完成率（0-1） */
    completionRate: number;
}

/**
 * 文件信息
 *
 * 文件系统中文件的基本信息
 */
export interface FileInfo {
    /** 文件路径 */
    path: string;
    /** 文件大小（字节） */
    size: number;
    /** 创建时间 */
    createdAt: Date;
    /** 修改时间 */
    modifiedAt: Date;
    /** 是否为目录 */
    isDirectory: boolean;
}

/**
 * 工具执行结果
 *
 * MCP 工具执行的通用结果结构
 */
export interface ToolResult<T = unknown> {
    /** 是否成功 */
    success: boolean;
    /** 返回数据 */
    data?: T;
    /** 错误信息 */
    error?: string;
    /** 警告信息 */
    warnings?: string[];
}
