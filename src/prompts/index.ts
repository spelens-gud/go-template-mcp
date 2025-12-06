/**
 * Prompt 模板管理模块
 *
 * 提供 prompt 模板的加载、解析和变量替换功能
 * _需求: 1.1, 2.1, 4.1, 7.1_
 */

import * as fs from "fs";
import * as path from "path";

/**
 * Prompt 变量定义
 */
export interface PromptVariable {
    /** 变量类型 */
    type: "string" | "number" | "boolean";
    /** 是否必需 */
    required: boolean;
    /** 变量描述 */
    description: string;
    /** 默认值 */
    default?: string | number | boolean;
}

/**
 * Prompt 元数据
 */
export interface PromptMetadata {
    /** Prompt ID */
    id: string;
    /** Prompt 名称 */
    name: string;
    /** 版本 */
    version: string;
    /** 描述 */
    description: string;
    /** 变量定义 */
    variables: Record<string, PromptVariable>;
}

/**
 * Prompt 模板
 */
export interface PromptTemplate {
    /** 元数据 */
    metadata: PromptMetadata;
    /** 模板内容 */
    content: string;
}

/**
 * 解析 YAML front matter
 *
 * @param content - 包含 front matter 的内容
 * @returns 解析后的元数据和内容
 */
function parseFrontMatter(content: string): {
    metadata: Record<string, unknown>;
    content: string;
} {
    const frontMatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
    const match = content.match(frontMatterRegex);

    if (!match) {
        return {
            metadata: {},
            content: content,
        };
    }

    const yamlContent = match[1];
    const bodyContent = match[2];

    // 简单的 YAML 解析（支持基本格式）
    const metadata: Record<string, unknown> = {};
    const lines = yamlContent.split("\n");
    let currentIndent = 0;
    let currentObject: Record<string, unknown> = metadata;
    const objectStack: Array<{ obj: Record<string, unknown>; indent: number }> =
        [];

    for (const line of lines) {
        if (line.trim() === "") continue;

        const indent = line.search(/\S/);
        const trimmedLine = line.trim();

        // 处理缩进变化
        if (indent < currentIndent) {
            while (
                objectStack.length > 0 &&
                objectStack[objectStack.length - 1].indent >= indent
            ) {
                objectStack.pop();
            }
            currentObject =
                objectStack.length > 0
                    ? objectStack[objectStack.length - 1].obj
                    : metadata;
        }

        if (trimmedLine.includes(":")) {
            const colonIndex = trimmedLine.indexOf(":");
            const key = trimmedLine.substring(0, colonIndex).trim();
            const value = trimmedLine.substring(colonIndex + 1).trim();

            if (value === "") {
                // 嵌套对象
                currentObject[key] = {};
                objectStack.push({ obj: currentObject, indent });
                currentObject = currentObject[key] as Record<string, unknown>;
                currentIndent = indent + 2;
            } else {
                // 简单值
                currentObject[key] = parseYamlValue(value);
            }
        }
    }

    return {
        metadata,
        content: bodyContent,
    };
}

/**
 * 解析 YAML 值
 *
 * @param value - YAML 值字符串
 * @returns 解析后的值
 */
function parseYamlValue(value: string): string | number | boolean {
    // 布尔值
    if (value === "true") return true;
    if (value === "false") return false;

    // 数字
    const num = Number(value);
    if (!isNaN(num) && value !== "") return num;

    // 字符串（去除引号）
    if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
    ) {
        return value.slice(1, -1);
    }

    return value;
}

/**
 * 加载 prompt 模板
 *
 * @param templatePath - 模板文件路径
 * @returns Prompt 模板
 */
export function loadPromptTemplate(templatePath: string): PromptTemplate {
    const absolutePath = path.isAbsolute(templatePath)
        ? templatePath
        : path.join(__dirname, templatePath);

    if (!fs.existsSync(absolutePath)) {
        throw new Error(`Prompt 模板文件不存在: ${absolutePath}`);
    }

    const content = fs.readFileSync(absolutePath, "utf-8");
    const { metadata, content: templateContent } = parseFrontMatter(content);

    // 验证必需的元数据字段
    const requiredFields = ["id", "name", "version", "description"];
    for (const field of requiredFields) {
        if (!metadata[field]) {
            throw new Error(`Prompt 模板缺少必需字段: ${field}`);
        }
    }

    return {
        metadata: {
            id: metadata.id as string,
            name: metadata.name as string,
            version: metadata.version as string,
            description: metadata.description as string,
            variables:
                (metadata.variables as Record<string, PromptVariable>) || {},
        },
        content: templateContent,
    };
}

/**
 * 替换模板变量
 *
 * @param template - 模板内容
 * @param variables - 变量值
 * @returns 替换后的内容
 */
export function replaceVariables(
    template: string,
    variables: Record<string, string | number | boolean>,
): string {
    let result = template;

    for (const [key, value] of Object.entries(variables)) {
        const pattern = new RegExp(`\\{\\{${key}\\}\\}`, "g");
        result = result.replace(pattern, String(value));
    }

    return result;
}

/**
 * 验证变量
 *
 * @param metadata - Prompt 元数据
 * @param variables - 提供的变量
 * @returns 验证结果
 */
export function validateVariables(
    metadata: PromptMetadata,
    variables: Record<string, unknown>,
): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const [name, definition] of Object.entries(metadata.variables)) {
        const value = variables[name];

        // 检查必需变量
        if (definition.required && (value === undefined || value === null)) {
            errors.push(`缺少必需变量: ${name}`);
            continue;
        }

        // 检查类型
        if (value !== undefined && value !== null) {
            const actualType = typeof value;
            if (actualType !== definition.type) {
                errors.push(
                    `变量 ${name} 类型错误: 期望 ${definition.type}, 实际 ${actualType}`,
                );
            }
        }
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

/**
 * 渲染 prompt 模板
 *
 * @param template - Prompt 模板
 * @param variables - 变量值
 * @returns 渲染后的 prompt
 */
export function renderPrompt(
    template: PromptTemplate,
    variables: Record<string, string | number | boolean>,
): string {
    // 验证变量
    const validation = validateVariables(template.metadata, variables);
    if (!validation.valid) {
        throw new Error(`变量验证失败: ${validation.errors.join(", ")}`);
    }

    // 应用默认值
    const finalVariables = { ...variables };
    for (const [name, definition] of Object.entries(
        template.metadata.variables,
    )) {
        if (
            finalVariables[name] === undefined &&
            definition.default !== undefined
        ) {
            finalVariables[name] = definition.default;
        }
    }

    // 替换变量
    return replaceVariables(template.content, finalVariables);
}

/**
 * Prompt 模板 ID
 */
export const PROMPT_IDS = {
    CREATE_SPEC: "create-spec",
    IMPL_TASK: "impl-task",
} as const;

/**
 * 获取内置 prompt 模板路径
 *
 * @param promptId - Prompt ID
 * @returns 模板文件路径
 */
export function getBuiltinPromptPath(promptId: string): string {
    const promptPaths: Record<string, string> = {
        [PROMPT_IDS.CREATE_SPEC]: "spec/create-spec.md",
        [PROMPT_IDS.IMPL_TASK]: "spec/impl-task.md",
    };

    const relativePath = promptPaths[promptId];
    if (!relativePath) {
        throw new Error(`未知的 Prompt ID: ${promptId}`);
    }

    return relativePath;
}

/**
 * 加载内置 prompt 模板
 *
 * @param promptId - Prompt ID
 * @returns Prompt 模板
 */
export function loadBuiltinPrompt(promptId: string): PromptTemplate {
    const relativePath = getBuiltinPromptPath(promptId);
    return loadPromptTemplate(relativePath);
}
