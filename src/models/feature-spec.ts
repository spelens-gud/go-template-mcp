/**
 * 特性规范模型
 *
 * 定义特性规范的数据结构
 * _需求: 1.1, 3.1, 4.1_
 */

/**
 * 文档完整性状态
 */
export interface DocumentCompleteness {
    /** 是否有需求文档 */
    hasRequirements: boolean;
    /** 是否有设计文档 */
    hasDesign: boolean;
    /** 是否有任务列表 */
    hasTasks: boolean;
}

/**
 * 特性规范
 *
 * 表示一个完整的特性规范，包含需求、设计和任务文档
 */
export interface FeatureSpec {
    /** 特性名称（kebab-case） */
    name: string;

    /** 规范路径 */
    path: string;

    /** 文档完整性 */
    completeness: DocumentCompleteness;

    /** 创建时间 */
    createdAt?: Date;

    /** 最后修改时间 */
    updatedAt?: Date;
}

/**
 * 规范元数据
 */
export interface SpecMetadata {
    /** 需求文档大小（字节） */
    requirementsSize?: number;
    /** 设计文档大小（字节） */
    designSize?: number;
    /** 任务列表大小（字节） */
    tasksSize?: number;
    /** 总任务数 */
    totalTasks?: number;
    /** 已完成任务数 */
    completedTasks?: number;
}

/**
 * 规范详情
 *
 * 包含规范的完整详细信息
 */
export interface SpecDetails {
    /** 特性名称 */
    name: string;
    /** 规范路径 */
    path: string;
    /** 文档完整性 */
    completeness: DocumentCompleteness;
    /** 元数据 */
    metadata: SpecMetadata;
    /** 创建时间 */
    createdAt?: Date;
    /** 最后修改时间 */
    updatedAt?: Date;
}

/**
 * 规范统计
 *
 * 工作空间中所有规范的统计信息
 */
export interface SpecStatistics {
    /** 规范总数 */
    totalSpecs: number;
    /** 完整规范数（包含所有三个文档） */
    completeSpecs: number;
    /** 不完整规范数 */
    incompleteSpecs: number;
    /** 总任务数 */
    totalTasks: number;
    /** 已完成任务数 */
    completedTasks: number;
}
