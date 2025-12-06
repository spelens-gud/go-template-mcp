/**
 * 验证模型
 *
 * 定义验证相关的数据结构
 * _需求: 1.1, 3.1, 4.1_
 */

/**
 * 验证错误
 *
 * 表示验证过程中发现的错误
 */
export interface ValidationError {
    /** 错误码 */
    code: string;
    /** 错误消息 */
    message: string;
    /** 错误所在行号 */
    line?: number;
    /** 错误所在列号 */
    column?: number;
    /** 错误上下文 */
    context?: string;
}

/**
 * 验证警告
 *
 * 表示验证过程中发现的警告
 */
export interface ValidationWarning {
    /** 警告码 */
    code: string;
    /** 警告消息 */
    message: string;
    /** 警告所在行号 */
    line?: number;
    /** 修复建议 */
    suggestion?: string;
}

/**
 * 验证结果
 *
 * 验证操作的完整结果
 */
export interface ValidationResult {
    /** 是否验证通过 */
    valid: boolean;
    /** 错误列表 */
    errors: ValidationError[];
    /** 警告列表 */
    warnings: ValidationWarning[];
    /** 修复建议 */
    suggestions?: string[];
}

/**
 * EARS 模式
 *
 * Easy Approach to Requirements Syntax 的六种模式
 */
export enum EARSPattern {
    /** 普遍模式: THE <system> SHALL <response> */
    Ubiquitous = "ubiquitous",
    /** 事件驱动模式: WHEN <trigger>, THE <system> SHALL <response> */
    EventDriven = "event-driven",
    /** 状态驱动模式: WHILE <condition>, THE <system> SHALL <response> */
    StateDriven = "state-driven",
    /** 异常事件模式: IF <condition>, THEN THE <system> SHALL <response> */
    UnwantedEvent = "unwanted-event",
    /** 可选特性模式: WHERE <option>, THE <system> SHALL <response> */
    OptionalFeature = "optional-feature",
    /** 复合模式: [WHERE] [WHILE] [WHEN/IF] THE <system> SHALL <response> */
    Complex = "complex",
}

/**
 * 验收标准
 *
 * 需求文档中的验收标准
 */
export interface AcceptanceCriterion {
    /** 标准 ID */
    id: string;
    /** 标准陈述 */
    statement: string;
    /** EARS 模式 */
    pattern: EARSPattern;
    /** 是否可测试 */
    testable: boolean;
}

/**
 * 正确性属性
 *
 * 设计文档中的正确性属性，用于基于属性的测试
 */
export interface CorrectnessProperty {
    /** 属性 ID */
    id: number;
    /** 属性名称 */
    name: string;
    /** 属性陈述（包含 "for all" 通用量化） */
    statement: string;
    /** 引用的需求编号 */
    requirementRefs: string[];
}

/**
 * EARS 验证结果
 *
 * EARS 语法验证的结果
 */
export interface EARSValidationResult extends ValidationResult {
    /** 识别的 EARS 模式 */
    pattern?: EARSPattern;
}

/**
 * 规范验证摘要
 *
 * 规范完整性验证的摘要信息
 */
export interface SpecValidationSummary {
    /** 是否有需求文档 */
    hasRequirements: boolean;
    /** 是否有设计文档 */
    hasDesign: boolean;
    /** 是否有任务列表 */
    hasTasks: boolean;
    /** 工作流程是否有效 */
    workflowValid: boolean;
}
