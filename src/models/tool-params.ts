/**
 * 工具参数模型
 *
 * 定义所有 12 个 MCP 工具的参数接口和 JSON Schema
 * _需求: 1.1, 3.1, 4.1, 7.1, 10.1_
 */

import type { DocumentType } from "./document";

// ============================================================================
// 工具参数接口
// ============================================================================

/**
 * create_spec 工具参数
 *
 * 创建新规范（需求文档）
 */
export interface CreateSpecArgs {
    /** 特性名称 */
    featureName: string;
    /** 用户想法/特性描述 */
    userIdea: string;
}

/**
 * read_requirements 工具参数
 *
 * 读取需求文档
 */
export interface ReadRequirementsArgs {
    /** 特性名称 */
    featureName: string;
}

/**
 * create_design 工具参数
 *
 * 创建设计文档
 */
export interface CreateDesignArgs {
    /** 特性名称 */
    featureName: string;
    /** 设计文档内容 */
    designContent: string;
}

/**
 * read_design 工具参数
 *
 * 读取设计文档
 */
export interface ReadDesignArgs {
    /** 特性名称 */
    featureName: string;
}

/**
 * create_tasks 工具参数
 *
 * 创建任务列表
 */
export interface CreateTasksArgs {
    /** 特性名称 */
    featureName: string;
    /** 任务列表内容 */
    tasksContent: string;
}

/**
 * read_tasks 工具参数
 *
 * 读取任务列表
 */
export interface ReadTasksArgs {
    /** 特性名称 */
    featureName: string;
}

/**
 * update_document 工具参数
 *
 * 更新任何文档
 */
export interface UpdateDocumentArgs {
    /** 特性名称 */
    featureName: string;
    /** 文档类型 */
    docType: DocumentType;
    /** 新内容 */
    content: string;
}

/**
 * list_specs 工具参数
 *
 * 列出所有规范（无参数）
 */
export type ListSpecsArgs = Record<string, never>;

/**
 * validate_spec 工具参数
 *
 * 验证规范完整性
 */
export interface ValidateSpecArgs {
    /** 特性名称 */
    featureName: string;
}

/**
 * format_feature_name 工具参数
 *
 * 格式化特性名称为 kebab-case
 */
export interface FormatFeatureNameArgs {
    /** 输入字符串 */
    input: string;
}

/**
 * validate_ears 工具参数
 *
 * 验证 EARS 语法
 */
export interface ValidateEARSArgs {
    /** 要验证的内容 */
    content: string;
}

/**
 * validate_incose 工具参数
 *
 * 验证 INCOSE 规则
 */
export interface ValidateINCOSEArgs {
    /** 要验证的内容 */
    content: string;
}

// ============================================================================
// JSON Schema 定义
// ============================================================================

/**
 * JSON Schema 类型定义
 */
export interface JSONSchema {
    type: string;
    properties?: Record<string, JSONSchemaProperty>;
    required?: string[];
    description?: string;
}

/**
 * JSON Schema 属性定义
 */
export interface JSONSchemaProperty {
    type: string;
    description?: string;
    enum?: string[];
    minLength?: number;
    maxLength?: number;
}

/**
 * create_spec 工具的 JSON Schema
 */
export const createSpecSchema: JSONSchema = {
    type: "object",
    description: "创建新规范（需求文档）",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称，将转换为 kebab-case 格式",
            minLength: 1,
        },
        userIdea: {
            type: "string",
            description: "用户想法/特性描述",
            minLength: 1,
        },
    },
    required: ["featureName", "userIdea"],
};

/**
 * read_requirements 工具的 JSON Schema
 */
export const readRequirementsSchema: JSONSchema = {
    type: "object",
    description: "读取需求文档",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称",
            minLength: 1,
        },
    },
    required: ["featureName"],
};

/**
 * create_design 工具的 JSON Schema
 */
export const createDesignSchema: JSONSchema = {
    type: "object",
    description: "创建设计文档",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称",
            minLength: 1,
        },
        designContent: {
            type: "string",
            description: "设计文档内容",
            minLength: 1,
        },
    },
    required: ["featureName", "designContent"],
};

/**
 * read_design 工具的 JSON Schema
 */
export const readDesignSchema: JSONSchema = {
    type: "object",
    description: "读取设计文档",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称",
            minLength: 1,
        },
    },
    required: ["featureName"],
};

/**
 * create_tasks 工具的 JSON Schema
 */
export const createTasksSchema: JSONSchema = {
    type: "object",
    description: "创建任务列表",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称",
            minLength: 1,
        },
        tasksContent: {
            type: "string",
            description: "任务列表内容",
            minLength: 1,
        },
    },
    required: ["featureName", "tasksContent"],
};

/**
 * read_tasks 工具的 JSON Schema
 */
export const readTasksSchema: JSONSchema = {
    type: "object",
    description: "读取任务列表",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称",
            minLength: 1,
        },
    },
    required: ["featureName"],
};

/**
 * update_document 工具的 JSON Schema
 */
export const updateDocumentSchema: JSONSchema = {
    type: "object",
    description: "更新任何文档",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称",
            minLength: 1,
        },
        docType: {
            type: "string",
            description: "文档类型",
            enum: ["requirements", "design", "tasks"],
        },
        content: {
            type: "string",
            description: "新内容",
            minLength: 1,
        },
    },
    required: ["featureName", "docType", "content"],
};

/**
 * list_specs 工具的 JSON Schema
 */
export const listSpecsSchema: JSONSchema = {
    type: "object",
    description: "列出所有规范",
    properties: {},
    required: [],
};

/**
 * validate_spec 工具的 JSON Schema
 */
export const validateSpecSchema: JSONSchema = {
    type: "object",
    description: "验证规范完整性",
    properties: {
        featureName: {
            type: "string",
            description: "特性名称",
            minLength: 1,
        },
    },
    required: ["featureName"],
};

/**
 * format_feature_name 工具的 JSON Schema
 */
export const formatFeatureNameSchema: JSONSchema = {
    type: "object",
    description: "格式化特性名称为 kebab-case",
    properties: {
        input: {
            type: "string",
            description: "输入字符串",
            minLength: 1,
        },
    },
    required: ["input"],
};

/**
 * validate_ears 工具的 JSON Schema
 */
export const validateEARSSchema: JSONSchema = {
    type: "object",
    description: "验证 EARS 语法",
    properties: {
        content: {
            type: "string",
            description: "要验证的内容",
            minLength: 1,
        },
    },
    required: ["content"],
};

/**
 * validate_incose 工具的 JSON Schema
 */
export const validateINCOSESchema: JSONSchema = {
    type: "object",
    description: "验证 INCOSE 规则",
    properties: {
        content: {
            type: "string",
            description: "要验证的内容",
            minLength: 1,
        },
    },
    required: ["content"],
};

/**
 * 所有工具 Schema 的映射
 */
export const toolSchemas = {
    create_spec: createSpecSchema,
    read_requirements: readRequirementsSchema,
    create_design: createDesignSchema,
    read_design: readDesignSchema,
    create_tasks: createTasksSchema,
    read_tasks: readTasksSchema,
    update_document: updateDocumentSchema,
    list_specs: listSpecsSchema,
    validate_spec: validateSpecSchema,
    format_feature_name: formatFeatureNameSchema,
    validate_ears: validateEARSSchema,
    validate_incose: validateINCOSESchema,
} as const;

/**
 * 工具名称类型
 */
export type ToolName = keyof typeof toolSchemas;
