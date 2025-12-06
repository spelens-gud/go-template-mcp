/**
 * Markdown 解析工具
 *
 * 提供 Markdown 文档的解析和处理功能
 */

/**
 * 提取 Markdown 文档中的标题
 *
 * @param content - Markdown 内容
 * @returns 标题列表
 */
export function extractHeadings(
    content: string,
): Array<{ level: number; text: string }> {
    const headingRegex = /^(#{1,6})\s+(.+)$/gm;
    const headings: Array<{ level: number; text: string }> = [];

    let match;
    while ((match = headingRegex.exec(content)) !== null) {
        headings.push({
            level: match[1].length,
            text: match[2].trim(),
        });
    }

    return headings;
}

/**
 * 提取 Markdown 文档中的代码块
 *
 * @param content - Markdown 内容
 * @returns 代码块列表
 */
export function extractCodeBlocks(
    content: string,
): Array<{ language: string; code: string }> {
    const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
    const codeBlocks: Array<{ language: string; code: string }> = [];

    let match;
    while ((match = codeBlockRegex.exec(content)) !== null) {
        codeBlocks.push({
            language: match[1] || "",
            code: match[2].trim(),
        });
    }

    return codeBlocks;
}

/**
 * 提取 Markdown 文档中的任务列表项
 *
 * @param content - Markdown 内容
 * @returns 任务列表项
 */
export function extractTaskItems(
    content: string,
): Array<{ completed: boolean; optional: boolean; text: string }> {
    // 匹配 - [ ] 或 - [x] 或 - [ ]* 格式
    const taskRegex = /^-\s+\[([x\s])\](\*)?\s+(.+)$/gm;
    const tasks: Array<{
        completed: boolean;
        optional: boolean;
        text: string;
    }> = [];

    let match;
    while ((match = taskRegex.exec(content)) !== null) {
        tasks.push({
            completed: match[1].toLowerCase() === "x",
            optional: match[2] === "*",
            text: match[3].trim(),
        });
    }

    return tasks;
}

/**
 * 计算 Markdown 文档的行数
 *
 * @param content - Markdown 内容
 * @returns 行数
 */
export function countLines(content: string): number {
    if (!content) {
        return 0;
    }
    return content.split("\n").length;
}

/**
 * 检查 Markdown 内容是否为空
 *
 * @param content - Markdown 内容
 * @returns 是否为空
 */
export function isEmptyContent(content: string): boolean {
    return !content || content.trim().length === 0;
}
