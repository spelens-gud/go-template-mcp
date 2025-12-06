/**
 * 文档结构模型
 *
 * 定义需求文档、设计文档和任务列表的结构化数据模型
 * _需求: 1.2, 4.2, 7.2_
 */

import type { EARSPattern, CorrectnessProperty } from "./validation";

// ============================================================================
// 需求文档结构
// ============================================================================

/**
 * 术语表条目
 */
export interface GlossaryEntry {
    /** 术语 */
    term: string;
    /** 定义 */
    definition: string;
}

/**
 * 用户故事
 */
export interface UserStory {
    /** 角色 */
    role: string;
    /** 功能 */
    feature: string;
    /** 收益 */
    benefit: string;
}

/**
 * 需求验收标准
 */
export interface RequirementCriterion {
    /** 标准 ID（如 1.1, 1.2） */
    id: string;
    /** 标准陈述（EARS 格式） */
    statement: string;
    /** EARS 模式 */
    pattern?: EARSPattern;
}

/**
 * 需求
 */
export interface Requirement {
    /** 需求 ID（如 1, 2, 3） */
    id: string;
    /** 用户故事 */
    userStory: UserStory;
    /** 验收标准列表 */
    acceptanceCriteria: RequirementCriterion[];
}

/**
 * 需求文档
 *
 * 完整的需求文档结构
 */
export interface RequirementsDocument {
    /** 简介 */
    introduction: string;
    /** 术语表 */
    glossary: GlossaryEntry[];
    /** 需求列表 */
    requirements: Requirement[];
}

// ============================================================================
// 设计文档结构
// ============================================================================

/**
 * 组件
 */
export interface Component {
    /** 组件名称 */
    name: string;
    /** 职责描述 */
    responsibility: string;
    /** 接口列表 */
    interfaces: string[];
}

/**
 * 数据模型字段
 */
export interface DataModelField {
    /** 字段名称 */
    name: string;
    /** 字段类型 */
    type: string;
    /** 字段描述 */
    description: string;
    /** 是否必填 */
    required: boolean;
}

/**
 * 数据模型
 */
export interface DataModel {
    /** 模型名称 */
    name: string;
    /** 字段列表 */
    fields: DataModelField[];
}

/**
 * 属性测试
 */
export interface PropertyTest {
    /** 属性 ID */
    propertyId: number;
    /** 属性名称 */
    propertyName: string;
    /** 引用的需求编号 */
    requirementRefs: string[];
}

/**
 * 测试策略
 */
export interface TestingStrategy {
    /** 单元测试列表 */
    unitTests: string[];
    /** 属性测试列表 */
    propertyTests: PropertyTest[];
    /** 集成测试列表 */
    integrationTests: string[];
}

/**
 * 设计文档
 *
 * 完整的设计文档结构
 */
export interface DesignDocument {
    /** 概述 */
    overview: string;
    /** 架构描述 */
    architecture: string;
    /** 组件列表 */
    components: Component[];
    /** 数据模型列表 */
    dataModels: DataModel[];
    /** 正确性属性列表 */
    correctnessProperties: CorrectnessProperty[];
    /** 错误处理描述 */
    errorHandling: string;
    /** 测试策略 */
    testingStrategy: TestingStrategy;
}

// ============================================================================
// 任务列表结构
// ============================================================================

/**
 * 子任务
 */
export interface Subtask {
    /** 子任务 ID（如 1.1, 1.2） */
    id: string;
    /** 子任务描述 */
    description: string;
    /** 是否已完成 */
    completed: boolean;
    /** 是否为可选任务 */
    optional: boolean;
    /** 引用的需求编号 */
    requirementRefs: string[];
    /** 引用的属性编号（用于测试任务） */
    propertyRefs?: number[];
}

/**
 * 任务
 */
export interface Task {
    /** 任务 ID（如 1, 2, 3） */
    id: string;
    /** 任务描述 */
    description: string;
    /** 是否已完成 */
    completed: boolean;
    /** 是否为可选任务 */
    optional: boolean;
    /** 子任务列表 */
    subtasks: Subtask[];
    /** 引用的需求编号 */
    requirementRefs: string[];
}

/**
 * 任务列表文档
 *
 * 完整的任务列表结构
 */
export interface TasksDocument {
    /** 任务列表 */
    tasks: Task[];
}

// ============================================================================
// 文档章节常量
// ============================================================================

/**
 * 需求文档必需章节
 */
export const REQUIREMENTS_SECTIONS = ["简介", "术语表", "需求"] as const;

/**
 * 设计文档必需章节
 */
export const DESIGN_SECTIONS = [
    "概述",
    "架构",
    "组件和接口",
    "数据模型",
    "正确性属性",
    "错误处理",
    "测试策略",
] as const;

/**
 * 任务列表必需章节
 */
export const TASKS_SECTIONS = ["实现计划"] as const;

/**
 * 需求文档章节类型
 */
export type RequirementsSection = (typeof REQUIREMENTS_SECTIONS)[number];

/**
 * 设计文档章节类型
 */
export type DesignSection = (typeof DESIGN_SECTIONS)[number];

/**
 * 任务列表章节类型
 */
export type TasksSection = (typeof TASKS_SECTIONS)[number];

/**
 * 正确性属性章节说明文本
 */
export const CORRECTNESS_PROPERTIES_DESCRIPTION =
    "_属性是一个特征或行为，应该在系统的所有有效执行中保持为真——" +
    "本质上是关于系统应该做什么的形式化陈述。" +
    "属性作为人类可读规范和机器可验证正确性保证之间的桥梁。_";

/**
 * 检查点任务固定文本
 */
export const CHECKPOINT_TASK_TEXT = "确保所有测试通过，如有问题请询问用户";
