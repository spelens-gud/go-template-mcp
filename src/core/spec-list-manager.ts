/**
 * 规范列表管理器
 *
 * 管理和查询规范列表
 * _需求: 11.1, 11.2, 11.5, 12.5_
 */

import * as path from "path";
import {
    FeatureSpec,
    SpecDetails,
    SpecStatistics,
    DocumentCompleteness,
    SpecMetadata,
} from "../models/feature-spec";
import { FileSystemOperator, IFileSystemOperator } from "./file-system";
import { Formatter } from "./formatter";
import { ErrorCode, MCPError } from "../models/errors";

/**
 * 规范目录配置
 */
const SPECS_DIR = ".kiro/specs";
const REQUIREMENTS_FILE = "requirements.md";
const DESIGN_FILE = "design.md";
const TASKS_FILE = "tasks.md";

/**
 * 规范列表管理器接口
 */
export interface ISpecListManager {
    /** 列出所有规范 */
    listSpecs(): Promise<FeatureSpec[]>;
    /** 获取规范详情 */
    getSpecDetails(featureName: string): Promise<SpecDetails>;
    /** 获取规范统计 */
    getSpecStatistics(): Promise<SpecStatistics>;
}

/**
 * 规范列表管理器
 *
 * 提供规范列表的查询和管理功能
 */
export class SpecListManager implements ISpecListManager {
    private readonly fs: IFileSystemOperator;
    private readonly formatter: Formatter;

    /**
     * 创建规范列表管理器
     *
     * @param fileSystem - 文件系统操作器
     * @param formatter - 格式化器（可选）
     */
    constructor(fileSystem: IFileSystemOperator, formatter?: Formatter) {
        this.fs = fileSystem;
        this.formatter = formatter || new Formatter();
    }

    /**
     * 获取规范目录路径
     *
     * @returns 规范目录路径
     */
    private getSpecsDir(): string {
        return SPECS_DIR;
    }

    /**
     * 获取特性规范目录路径
     *
     * @param featureName - 特性名称
     * @returns 特性规范目录路径
     */
    private getFeatureDir(featureName: string): string {
        return path.join(SPECS_DIR, featureName);
    }

    /**
     * 获取文档路径
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @returns 文档路径
     */
    private getDocumentPath(
        featureName: string,
        docType: "requirements" | "design" | "tasks",
    ): string {
        const fileMap = {
            requirements: REQUIREMENTS_FILE,
            design: DESIGN_FILE,
            tasks: TASKS_FILE,
        };
        return path.join(SPECS_DIR, featureName, fileMap[docType]);
    }

    /**
     * 检查文档完整性
     *
     * @param featureName - 特性名称
     * @returns 文档完整性状态
     */
    private async checkDocumentCompleteness(
        featureName: string,
    ): Promise<DocumentCompleteness> {
        const [hasRequirements, hasDesign, hasTasks] = await Promise.all([
            this.fs.fileExists(
                this.getDocumentPath(featureName, "requirements"),
            ),
            this.fs.fileExists(this.getDocumentPath(featureName, "design")),
            this.fs.fileExists(this.getDocumentPath(featureName, "tasks")),
        ]);

        return {
            hasRequirements,
            hasDesign,
            hasTasks,
        };
    }

    /**
     * 列出所有规范
     *
     * 扫描规范目录，返回所有特性规范列表
     *
     * @returns 特性规范列表
     * _需求: 11.1, 11.2, 11.5_
     */
    async listSpecs(): Promise<FeatureSpec[]> {
        const specsDir = this.getSpecsDir();

        // 检查规范目录是否存在
        const dirExists = await this.fs.fileExists(specsDir);
        if (!dirExists) {
            // 创建规范目录并返回空列表
            await this.fs.createDirectory(specsDir);
            return [];
        }

        // 列出规范目录中的所有子目录
        let entries: string[];
        try {
            entries = await this.fs.listDirectory(specsDir);
        } catch (error) {
            // 如果目录不存在，创建并返回空列表
            if (
                error instanceof MCPError &&
                error.code === ErrorCode.FILE_NOT_FOUND
            ) {
                await this.fs.createDirectory(specsDir);
                return [];
            }
            throw error;
        }

        // 过滤出子目录（特性规范）
        const specs: FeatureSpec[] = [];

        for (const entry of entries) {
            // 跳过隐藏文件和非目录项
            if (entry.startsWith(".")) {
                continue;
            }

            const featurePath = path.join(specsDir, entry);

            try {
                const fileInfo = await this.fs.getFileInfo(featurePath);

                if (fileInfo.isDirectory) {
                    // 检查文档完整性
                    const completeness =
                        await this.checkDocumentCompleteness(entry);

                    specs.push({
                        name: entry,
                        path: featurePath,
                        completeness,
                        createdAt: fileInfo.createdAt,
                        updatedAt: fileInfo.modifiedAt,
                    });
                }
            } catch {
                // 忽略无法访问的条目
                continue;
            }
        }

        // 按名称排序
        specs.sort((a, b) => a.name.localeCompare(b.name));

        return specs;
    }

    /**
     * 获取规范详情
     *
     * 读取规范的详细信息，包括元数据和任务统计
     *
     * @param featureName - 特性名称
     * @returns 规范详情
     * _需求: 11.5, 12.5_
     */
    async getSpecDetails(featureName: string): Promise<SpecDetails> {
        const featureDir = this.getFeatureDir(featureName);

        // 检查规范目录是否存在
        const dirExists = await this.fs.fileExists(featureDir);
        if (!dirExists) {
            throw new MCPError(
                ErrorCode.FILE_NOT_FOUND,
                `规范未找到: ${featureName}`,
                { featureName },
            );
        }

        // 获取目录信息
        const dirInfo = await this.fs.getFileInfo(featureDir);

        // 检查文档完整性
        const completeness = await this.checkDocumentCompleteness(featureName);

        // 获取元数据
        const metadata = await this.getSpecMetadata(featureName, completeness);

        return {
            name: featureName,
            path: featureDir,
            completeness,
            metadata,
            createdAt: dirInfo.createdAt,
            updatedAt: dirInfo.modifiedAt,
        };
    }

    /**
     * 获取规范元数据
     *
     * @param featureName - 特性名称
     * @param completeness - 文档完整性状态
     * @returns 规范元数据
     */
    private async getSpecMetadata(
        featureName: string,
        completeness: DocumentCompleteness,
    ): Promise<SpecMetadata> {
        const metadata: SpecMetadata = {};

        // 获取需求文档大小
        if (completeness.hasRequirements) {
            try {
                const reqPath = this.getDocumentPath(
                    featureName,
                    "requirements",
                );
                const reqInfo = await this.fs.getFileInfo(reqPath);
                metadata.requirementsSize = reqInfo.size;
            } catch {
                // 忽略错误
            }
        }

        // 获取设计文档大小
        if (completeness.hasDesign) {
            try {
                const designPath = this.getDocumentPath(featureName, "design");
                const designInfo = await this.fs.getFileInfo(designPath);
                metadata.designSize = designInfo.size;
            } catch {
                // 忽略错误
            }
        }

        // 获取任务列表大小和统计
        if (completeness.hasTasks) {
            try {
                const tasksPath = this.getDocumentPath(featureName, "tasks");
                const tasksInfo = await this.fs.getFileInfo(tasksPath);
                metadata.tasksSize = tasksInfo.size;

                // 读取任务内容并解析统计信息
                const tasksContent = await this.fs.readFile(tasksPath);
                const taskResult = this.formatter.parseTaskStatus(tasksContent);
                metadata.totalTasks = taskResult.statistics.total;
                metadata.completedTasks = taskResult.statistics.completed;
            } catch {
                // 忽略错误
            }
        }

        return metadata;
    }

    /**
     * 获取规范统计
     *
     * 统计工作空间中所有规范的信息
     *
     * @returns 规范统计信息
     * _需求: 11.5_
     */
    async getSpecStatistics(): Promise<SpecStatistics> {
        const specs = await this.listSpecs();

        let completeSpecs = 0;
        let totalTasks = 0;
        let completedTasks = 0;

        for (const spec of specs) {
            // 统计完整规范数
            if (
                spec.completeness.hasRequirements &&
                spec.completeness.hasDesign &&
                spec.completeness.hasTasks
            ) {
                completeSpecs++;
            }

            // 统计任务数
            if (spec.completeness.hasTasks) {
                try {
                    const tasksPath = this.getDocumentPath(spec.name, "tasks");
                    const tasksContent = await this.fs.readFile(tasksPath);
                    const taskResult =
                        this.formatter.parseTaskStatus(tasksContent);
                    totalTasks += taskResult.statistics.total;
                    completedTasks += taskResult.statistics.completed;
                } catch {
                    // 忽略错误
                }
            }
        }

        return {
            totalSpecs: specs.length,
            completeSpecs,
            incompleteSpecs: specs.length - completeSpecs,
            totalTasks,
            completedTasks,
        };
    }
}

/**
 * 创建规范列表管理器实例
 *
 * @param workspacePath - 工作空间路径
 * @returns 规范列表管理器实例
 */
export function createSpecListManager(workspacePath: string): SpecListManager {
    const fileSystem = new FileSystemOperator(workspacePath);
    return new SpecListManager(fileSystem);
}
