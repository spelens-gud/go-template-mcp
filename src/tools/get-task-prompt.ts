/**
 * get_task_prompt 工具
 *
 * 获取实现任务的 prompt 模板
 * _需求: 7.1, 8.1_
 */

import type { ToolResult } from "../models/document";
import type { JSONSchema } from "../models/tool-params";
import { MCPError, ErrorCode } from "../models/errors";
import { loadBuiltinPrompt, renderPrompt, PROMPT_IDS } from "../prompts/index";

/**
 * get_task_prompt 工具名称
 */
export const GET_TASK_PROMPT_NAME = "get_task_prompt";

/**
 * get_task_prompt 工具描述
 */
export const GET_TASK_PROMPT_DESCRIPTION =
    "获取实现任务的 prompt 模板。返回用于引导 AI 实现特定任务的 prompt。";

/**
 * get_task_prompt 工具参数接口
 */
export interface GetTaskPromptArgs {
    /** 任务文件路径 */
    taskFilePath: string;
    /** 任务描述 */
    taskDescription: string;
    /** 规范基础路径 */
    specBasePath?: string;
}

/**
 * get_task_prompt 工具 Schema
 */
export const GET_TASK_PROMPT_SCHEMA: JSONSchema = {
    type: "object",
    properties: {
        taskFilePath: {
            type: "string",
            description: "任务文件路径（tasks.md 的路径）",
        },
        taskDescription: {
            type: "string",
            description: "要实现的任务描述",
        },
        specBasePath: {
            type: "string",
            description: "规范目录基础路径，默认为 .kiro/specs",
        },
    },
    required: ["taskFilePath", "taskDescription"],
};

/**
 * get_task_prompt 工具返回数据
 */
export interface GetTaskPromptResult {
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
 * 验证 get_task_prompt 工具参数
 *
 * @param args - 工具参数
 * @returns 验证后的参数
 * @throws MCPError 如果参数无效
 */
export function validateGetTaskPromptArgs(args: unknown): GetTaskPromptArgs {
    if (!args || typeof args !== "object") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：需要提供 taskFilePath 和 taskDescription",
        );
    }

    const { taskFilePath, taskDescription, specBasePath } = args as Record<
        string,
        unknown
    >;

    // 验证 taskFilePath
    if (!taskFilePath || typeof taskFilePath !== "string") {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：taskFilePath 必须是非空字符串",
        );
    }

    const trimmedTaskFilePath = taskFilePath.trim();
    if (trimmedTaskFilePath.length === 0) {
        throw new MCPError(
            ErrorCode.INVALID_CONTENT,
            "参数无效：taskFilePath 不能为空",
        );
    }

    // 验证 taskDescription
    if (!taskDescription || typeof taskDescription !== "string") {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：taskDescription 必须是非空字符串",
        );
    }

    const trimmedTaskDescription = taskDescription.trim();
    if (trimmedTaskDescription.length === 0) {
        throw new MCPError(
            ErrorCode.EMPTY_CONTENT,
            "参数无效：taskDescription 不能为空",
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
        taskFilePath: trimmedTaskFilePath,
        taskDescription: trimmedTaskDescription,
        specBasePath: finalSpecBasePath,
    };
}

/**
 * 执行 get_task_prompt 工具
 *
 * @param args - 工具参数
 * @returns 工具执行结果
 */
export async function executeGetTaskPrompt(
    args: unknown,
): Promise<ToolResult<GetTaskPromptResult>> {
    try {
        // 验证参数
        const validatedArgs = validateGetTaskPromptArgs(args);

        // 加载 prompt 模板
        const template = loadBuiltinPrompt(PROMPT_IDS.IMPL_TASK);

        // 渲染 prompt
        const prompt = renderPrompt(template, {
            taskFilePath: validatedArgs.taskFilePath,
            taskDescription: validatedArgs.taskDescription,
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
此 prompt 用于实现规范中的特定任务。

使用方法：
1. 将此 prompt 发送给 AI 助手
2. AI 将审查需求和设计文档
3. AI 将根据代码库模式实现任务
4. AI 将添加单元测试

注意事项：
- 确保规范文件夹中存在 requirements.md 和 design.md
- 一次只实现一个任务
- 实现完成后让用户审查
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
            error: `获取任务 prompt 失败: ${String(error)}`,
        };
    }
}
