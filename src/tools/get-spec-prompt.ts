/**
 * get_spec_prompt 工具
 *
 * 获取创建规范的 prompt 模板
 * _需求: 1.1, 2.1, 4.1, 7.1_
 */

import type { ToolResult } from "../models/document";
import type { JSONSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import { loadBuiltinPrompt, renderPrompt, PROMPT_IDS } from "../prompts/index";

/**
 * get_spec_prompt 工具名称
 */
export const GET_SPEC_PROMPT_NAME = "get_spec_prompt";

/**
 * get_spec_prompt 工具描述
 */
export const GET_SPEC_PROMPT_DESCRIPTION =
    "获取创建规范的 prompt 模板。返回包含完整工作流指令的 prompt，用于引导 AI 创建需求、设计和任务文档。";

/**
 * get_spec_prompt 工具参数接口
 */
export interface GetSpecPromptArgs {
    /** 特性描述 */
    description: string;
    /** 工作空间路径 */
    workspacePath: string;
    /** 规范基础路径 */
    specBasePath?: string;
}

/**
 * get_spec_prompt 工具 Schema
 */
export const GET_SPEC_PROMPT_SCHEMA: JSONSchema = {
    type: "object",
    properties: {
        description: {
            type: "string",
            description: "特性描述，描述你想要创建的功能或特性",
        },
        workspacePath: {
            type: "string",
            description: "工作空间根路径",
        },
        specBasePath: {
            type: "string",
            description: "规范目录基础路径，默认为 .kiro/specs",
        },
    },
    required: ["description", "workspacePath"],
};

/**
 * get_spec_prompt 工具返回数据
 */
export interface GetSpecPromptResult {
    /** 渲染后的 prompt */
    prompt: string;
    /** Prompt 元数据 */
    metadata: {
        id: string;
        name: string;
        version: string;
    };
    /** 使用说明 */
    instructions: string;
}

/**
 * 验证 get_spec_prompt 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateGetSpecPromptArgs(args: unknown): GetSpecPromptArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 description 和 workspacePath",
        );
    }

    const { description, workspacePath, specBasePath } = args as Record<
        string,
        unknown
    >;

    // 验证 description
    if (!description || typeof description !== "string") {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：description 必须是非空字符串",
        );
    }

    const trimmedDescription = description.trim();
    if (trimmedDescription.length === 0) {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：description 不能为空",
        );
    }

    // 验证 workspacePath
    if (!workspacePath || typeof workspacePath !== "string") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：workspacePath 必须是非空字符串",
        );
    }

    const trimmedWorkspacePath = workspacePath.trim();
    if (trimmedWorkspacePath.length === 0) {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：workspacePath 不能为空",
        );
    }

    // 验证 specBasePath（可选）
    let finalSpecBasePath = ".kiro/specs";
    if (specBasePath !== undefined) {
        if (typeof specBasePath !== "string") {
            throw new MCPError(
                ErrorCode.INVALID_CONTENT,
                "参数无效：specBasePath 必须是字符串",
            );
        }
        const trimmedSpecBasePath = specBasePath.trim();
        if (trimmedSpecBasePath.length > 0) {
            finalSpecBasePath = trimmedSpecBasePath;
        }
    }

    return {
        description: trimmedDescription,
        workspacePath: trimmedWorkspacePath,
        specBasePath: finalSpecBasePath,
    };
}

/**
 * 执行 get_spec_prompt 工具
 *
 * @param args - 工具参数
 * @returns 工具执行结果
 */
export async function executeGetSpecPrompt(
    args: unknown,
): Promise<ToolResult<GetSpecPromptResult>> {
    try {
        // 验证参数
        const validatedArgs = validateGetSpecPromptArgs(args);

        // 加载 prompt 模板
        const template = loadBuiltinPrompt(PROMPT_IDS.CREATE_SPEC);

        // 渲染 prompt
        const prompt = renderPrompt(template, {
            description: validatedArgs.description,
            workspacePath: validatedArgs.workspacePath,
            specBasePath: validatedArgs.specBasePath || ".kiro/specs",
        });

        return {
            success: true,
            data: {
                prompt,
                metadata: {
                    id: template.metadata.id,
                    name: template.metadata.name,
                    version: template.metadata.version,
                },
                instructions: `
此 prompt 包含完整的规范创建工作流指令。

使用方法：
1. 将此 prompt 发送给 AI 助手
2. AI 将按照工作流创建需求文档、设计文档和任务列表
3. 每个阶段完成后，AI 会请求你的审批
4. 审批后才会继续下一阶段

工作流阶段：
1. 需求收集 - 创建 requirements.md（EARS 格式）
2. 设计文档 - 创建 design.md（包含架构、组件、数据模型等）
3. 任务列表 - 创建 tasks.md（可执行的实现计划）
`.trim(),
            },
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
            error: `获取规范 prompt 失败: ${String(error)}`,
        };
    }
}
