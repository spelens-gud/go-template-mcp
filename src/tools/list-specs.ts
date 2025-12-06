/**
 * list_specs 工具
 *
 * 列出所有规范
 * _需求: 11.1, 11.2, 11.3, 11.4, 11.5_
 */

import type { ToolResult } from "../models/document";
import type { JSONSchema } from "../models/tool-params";
import { listSpecsSchema } from "../models/tool-params";
import { MCPError } from "../models/errors";
import type { ISpecListManager } from "../core/spec-list-manager";
import type { FeatureSpec, SpecStatistics } from "../models/feature-spec";

/**
 * list_specs 工具名称
 */
export const LIST_SPECS_NAME = "list_specs";

/**
 * list_specs 工具描述
 */
export const LIST_SPECS_DESCRIPTION =
    "列出所有规范。扫描 .kiro/specs/ 目录并返回所有特性规范列表和统计信息。";

/**
 * list_specs 工具 Schema
 */
export const LIST_SPECS_SCHEMA: JSONSchema = listSpecsSchema;

/**
 * list_specs 工具返回数据
 */
export interface ListSpecsResult {
    /** 规范列表 */
    specs: FeatureSpec[];
    /** 统计信息 */
    statistics: SpecStatistics;
    /** 提示信息（当列表为空时） */
    message?: string;
}

/**
 * 执行 list_specs 工具
 *
 * @param _args - 工具参数（无参数）
 * @param specListManager - 规范列表管理器
 * @returns 工具执行结果
 */
export async function executeListSpecs(
    _args: unknown,
    specListManager: ISpecListManager,
): Promise<ToolResult<ListSpecsResult>> {
    try {
        // 获取规范列表
        const specs = await specListManager.listSpecs();

        // 获取统计信息
        const statistics = await specListManager.getSpecStatistics();

        // 构建返回结果
        const result: ListSpecsResult = {
            specs,
            statistics,
        };

        // 如果列表为空，添加提示信息
        if (specs.length === 0) {
            result.message =
                "工作空间中没有规范。使用 create_spec 工具创建新规范。";
        }

        return {
            success: true,
            data: result,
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
            error: `列出规范失败: ${String(error)}`,
        };
    }
}
