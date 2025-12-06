/**
 * 格式化器
 *
 * 格式化和转换文档内容
 * _需求: 1.3, 7.2, 7.3, 9.3, 9.5, 2.3, 2.4, 8.1, 8.2_
 */

import { EARSPattern } from "../models/validation";
import { toKebabCase, isValidKebabCase } from "../utils/kebab-case";
import { EARS_KEYWORDS } from "../utils/ears-patterns";

/**
 * 任务统计信息
 *
 * 任务列表的统计数据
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
    /** 完成率 (0-1) */
    completionRate: number;
}

/**
 * 解析的任务项
 *
 * 从任务列表中解析出的单个任务
 */
export interface ParsedTask {
    /** 任务 ID（如 "1.1"） */
    id: string;
    /** 任务描述 */
    description: string;
    /** 是否已完成 */
    completed: boolean;
    /** 是否为可选任务 */
    optional: boolean;
    /** 引用的需求编号 */
    requirementRefs: string[];
    /** 子任务列表 */
    subtasks: ParsedTask[];
}

/**
 * 任务解析结果
 *
 * 包含解析的任务列表和统计信息
 */
export interface TaskParseResult {
    /** 解析的任务列表 */
    tasks: ParsedTask[];
    /** 任务统计信息 */
    statistics: TaskStatistics;
}

/**
 * 格式化器类
 *
 * 提供文档内容的格式化和转换功能
 */
export class Formatter {
    /**
     * 将字符串转换为 kebab-case 格式
     *
     * @param input - 输入字符串
     * @returns kebab-case 格式的字符串
     */
    toKebabCase(input: string): string {
        return toKebabCase(input);
    }

    /**
     * 验证字符串是否为有效的 kebab-case 格式
     *
     * @param input - 输入字符串
     * @returns 是否为有效的 kebab-case
     */
    isValidKebabCase(input: string): boolean {
        return isValidKebabCase(input);
    }

    /**
     * 解析任务状态
     *
     * 解析任务列表内容，提取任务状态和统计信息
     *
     * @param content - 任务列表 Markdown 内容
     * @returns 任务解析结果
     */
    parseTaskStatus(content: string): TaskParseResult {
        if (!content || typeof content !== "string") {
            return {
                tasks: [],
                statistics: {
                    total: 0,
                    completed: 0,
                    pending: 0,
                    optional: 0,
                    completionRate: 0,
                },
            };
        }

        const tasks: ParsedTask[] = [];
        const lines = content.split("\n");

        // 正则表达式匹配任务项
        // 匹配格式: - [ ] 或 - [x] 或 - [ ]* 后跟任务描述
        const taskRegex = /^(\s*)-\s+\[([x\s])\](\*)?\s+(.+)$/i;

        let currentParentTask: ParsedTask | null = null;

        for (const line of lines) {
            const match = line.match(taskRegex);
            if (!match) {
                continue;
            }

            const [, indent, checkMark, optionalMark, text] = match;
            const indentLevel = indent.length;
            const completed = checkMark.toLowerCase() === "x";
            const optional = optionalMark === "*";

            // 提取任务 ID 和描述
            const { id, description } = this.extractTaskIdAndDescription(text);

            // 提取需求引用
            const requirementRefs = this.extractRequirementReferences(text);

            const task: ParsedTask = {
                id,
                description,
                completed,
                optional,
                requirementRefs,
                subtasks: [],
            };

            // 根据缩进级别确定是父任务还是子任务
            if (indentLevel === 0) {
                // 顶级任务
                tasks.push(task);
                currentParentTask = task;
            } else if (currentParentTask) {
                // 子任务
                currentParentTask.subtasks.push(task);
            } else {
                // 没有父任务的子任务，作为顶级任务处理
                tasks.push(task);
            }
        }

        // 计算统计信息
        const statistics = this.calculateTaskStatistics(tasks);

        return { tasks, statistics };
    }

    /**
     * 提取任务 ID 和描述
     *
     * @param text - 任务文本
     * @returns 任务 ID 和描述
     */
    private extractTaskIdAndDescription(text: string): {
        id: string;
        description: string;
    } {
        // 匹配任务 ID 格式: "1." 或 "1.1" 或 "1.1.1" 等
        const idMatch = text.match(/^(\d+(?:\.\d+)*)\s+(.+)$/);
        if (idMatch) {
            return {
                id: idMatch[1],
                description: idMatch[2].trim(),
            };
        }

        return {
            id: "",
            description: text.trim(),
        };
    }

    /**
     * 提取需求引用
     *
     * 从任务文本中提取需求引用（格式: _需求: X.Y_ 或 _Requirements: X.Y_）
     *
     * @param text - 任务文本
     * @returns 需求引用列表
     */
    extractRequirementReferences(text: string): string[] {
        const refs: string[] = [];

        // 匹配中文格式: _需求: X.Y, A.B_
        const chineseMatch = text.match(/_需求:\s*([^_]+)_/);
        if (chineseMatch) {
            const refStr = chineseMatch[1];
            const refList = refStr.split(/[,，]\s*/);
            refs.push(...refList.map((r) => r.trim()).filter(Boolean));
        }

        // 匹配英文格式: _Requirements: X.Y, A.B_
        const englishMatch = text.match(/_Requirements:\s*([^_]+)_/i);
        if (englishMatch) {
            const refStr = englishMatch[1];
            const refList = refStr.split(/[,，]\s*/);
            refs.push(...refList.map((r) => r.trim()).filter(Boolean));
        }

        return refs;
    }

    /**
     * 计算任务统计信息
     *
     * @param tasks - 任务列表
     * @returns 任务统计信息
     */
    private calculateTaskStatistics(tasks: ParsedTask[]): TaskStatistics {
        let total = 0;
        let completed = 0;
        let optional = 0;

        const countTasks = (taskList: ParsedTask[]) => {
            for (const task of taskList) {
                total++;
                if (task.completed) {
                    completed++;
                }
                if (task.optional) {
                    optional++;
                }
                // 递归计算子任务
                if (task.subtasks.length > 0) {
                    countTasks(task.subtasks);
                }
            }
        };

        countTasks(tasks);

        const pending = total - completed;
        const completionRate = total > 0 ? completed / total : 0;

        return {
            total,
            completed,
            pending,
            optional,
            completionRate,
        };
    }

    /**
     * 提取术语
     *
     * 从文档内容中提取术语表中定义的术语
     *
     * @param content - 文档内容
     * @returns 术语列表
     */
    extractTerms(content: string): string[] {
        const terms: string[] = [];

        if (!content || typeof content !== "string") {
            return terms;
        }

        // 匹配术语表格式: - **术语**: 定义 或 - **术语** - 定义
        const termRegex = /^-\s+\*\*([^*]+)\*\*\s*[:：-]\s*.+$/gm;

        let match;
        while ((match = termRegex.exec(content)) !== null) {
            const term = match[1].trim();
            if (term) {
                terms.push(term);
            }
        }

        return terms;
    }

    /**
     * 格式化 EARS 语句
     *
     * 将验收标准格式化为符合 EARS 语法的语句
     *
     * @param statement - 原始语句
     * @param pattern - EARS 模式
     * @returns 格式化后的语句
     */
    formatEARSStatement(statement: string, pattern?: EARSPattern): string {
        // pattern 参数保留用于未来扩展，可根据不同模式应用不同格式化规则
        void pattern;

        if (!statement || typeof statement !== "string") {
            return "";
        }

        // 标准化关键词为大写
        let formatted = statement;

        // 替换关键词为标准格式
        const keywordReplacements: Array<{
            regex: RegExp;
            replacement: string;
        }> = [
            { regex: /\bwhen\b/gi, replacement: EARS_KEYWORDS.WHEN },
            { regex: /\bwhile\b/gi, replacement: EARS_KEYWORDS.WHILE },
            { regex: /\bwhere\b/gi, replacement: EARS_KEYWORDS.WHERE },
            { regex: /\bif\b/gi, replacement: EARS_KEYWORDS.IF },
            { regex: /\bthen\b/gi, replacement: EARS_KEYWORDS.THEN },
            { regex: /\bthe\b/gi, replacement: EARS_KEYWORDS.THE },
            { regex: /\bshall\b/gi, replacement: EARS_KEYWORDS.SHALL },
        ];

        for (const { regex, replacement } of keywordReplacements) {
            formatted = formatted.replace(regex, replacement);
        }

        return formatted.trim();
    }

    /**
     * 格式化需求文档
     *
     * @param content - 需求文档内容
     * @returns 格式化后的内容
     */
    formatRequirements(content: string): string {
        if (!content || typeof content !== "string") {
            return "";
        }

        // 基本格式化：规范化换行和空格
        return content
            .replace(/\r\n/g, "\n") // 统一换行符
            .replace(/\n{3,}/g, "\n\n") // 移除多余空行
            .trim();
    }

    /**
     * 格式化设计文档
     *
     * @param content - 设计文档内容
     * @returns 格式化后的内容
     */
    formatDesign(content: string): string {
        if (!content || typeof content !== "string") {
            return "";
        }

        // 基本格式化：规范化换行和空格
        return content
            .replace(/\r\n/g, "\n") // 统一换行符
            .replace(/\n{3,}/g, "\n\n") // 移除多余空行
            .trim();
    }

    /**
     * 格式化任务列表
     *
     * @param content - 任务列表内容
     * @returns 格式化后的内容
     */
    formatTasks(content: string): string {
        if (!content || typeof content !== "string") {
            return "";
        }

        // 基本格式化：规范化换行和空格
        return content
            .replace(/\r\n/g, "\n") // 统一换行符
            .replace(/\n{3,}/g, "\n\n") // 移除多余空行
            .trim();
    }
}

/**
 * 默认格式化器实例
 */
export const formatter = new Formatter();

/**
 * 解析任务状态（便捷函数）
 *
 * @param content - 任务列表内容
 * @returns 任务统计信息
 */
export function parseTaskStatus(content: string): TaskStatistics {
    return formatter.parseTaskStatus(content).statistics;
}

/**
 * 提取术语（便捷函数）
 *
 * @param content - 文档内容
 * @returns 术语列表
 */
export function extractTerms(content: string): string[] {
    return formatter.extractTerms(content);
}

/**
 * 提取需求引用（便捷函数）
 *
 * @param content - 文档内容
 * @returns 需求引用列表
 */
export function extractRequirementReferences(content: string): string[] {
    return formatter.extractRequirementReferences(content);
}

/**
 * 格式化 EARS 语句（便捷函数）
 *
 * @param statement - 原始语句
 * @param pattern - EARS 模式（可选）
 * @returns 格式化后的语句
 */
export function formatEARSStatement(
    statement: string,
    pattern?: EARSPattern,
): string {
    return formatter.formatEARSStatement(statement, pattern);
}
