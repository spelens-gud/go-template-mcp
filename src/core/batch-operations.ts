/**
 * 批量文件操作
 *
 * 提供批量读取和写入功能，优化文件 I/O 性能
 * _需求: 3.1, 6.1, 9.1_
 */

import type { IFileSystemOperator, FileInfo } from "./file-system";
import { getLogger, type ILogger } from "./logger";

/**
 * 批量读取结果
 */
export interface BatchReadResult {
    /** 文件路径 */
    path: string;
    /** 文件内容（成功时） */
    content?: string;
    /** 错误信息（失败时） */
    error?: string;
    /** 是否成功 */
    success: boolean;
}

/**
 * 批量写入项
 */
export interface BatchWriteItem {
    /** 文件路径 */
    path: string;
    /** 文件内容 */
    content: string;
}

/**
 * 批量写入结果
 */
export interface BatchWriteResult {
    /** 文件路径 */
    path: string;
    /** 错误信息（失败时） */
    error?: string;
    /** 是否成功 */
    success: boolean;
}

/**
 * 批量操作配置
 */
export interface BatchOperationConfig {
    /** 并发数限制 */
    concurrency: number;
    /** 是否在遇到错误时继续 */
    continueOnError: boolean;
    /** 单个操作超时时间（毫秒） */
    timeout: number;
}

/**
 * 默认批量操作配置
 */
const DEFAULT_BATCH_CONFIG: BatchOperationConfig = {
    concurrency: 10,
    continueOnError: true,
    timeout: 30000,
};

/**
 * 批量操作管理器
 *
 * 提供批量文件读写功能，支持并发控制
 */
export class BatchOperationManager {
    private readonly fs: IFileSystemOperator;
    private readonly logger: ILogger;
    private readonly config: BatchOperationConfig;

    /**
     * 创建批量操作管理器
     *
     * @param fileSystem - 文件系统操作器
     * @param config - 配置选项
     * @param logger - 日志记录器（可选）
     */
    constructor(
        fileSystem: IFileSystemOperator,
        config?: Partial<BatchOperationConfig>,
        logger?: ILogger,
    ) {
        this.fs = fileSystem;
        this.config = { ...DEFAULT_BATCH_CONFIG, ...config };
        this.logger = logger ?? getLogger();
    }

    /**
     * 批量读取文件
     *
     * @param paths - 文件路径列表
     * @returns 批量读取结果
     */
    async batchRead(paths: string[]): Promise<BatchReadResult[]> {
        if (paths.length === 0) {
            return [];
        }

        this.logger.debug("开始批量读取", { fileCount: paths.length });
        const startTime = Date.now();

        const results = await this.executeWithConcurrency(
            paths,
            async (filePath) => {
                try {
                    const content = await this.readWithTimeout(filePath);
                    return {
                        path: filePath,
                        content,
                        success: true,
                    };
                } catch (error) {
                    const errorMessage =
                        error instanceof Error ? error.message : String(error);
                    if (!this.config.continueOnError) {
                        throw error;
                    }
                    return {
                        path: filePath,
                        error: errorMessage,
                        success: false,
                    };
                }
            },
        );

        const duration = Date.now() - startTime;
        const successCount = results.filter((r) => r.success).length;

        this.logger.info("批量读取完成", {
            total: paths.length,
            success: successCount,
            failed: paths.length - successCount,
            duration,
        });

        return results;
    }

    /**
     * 批量写入文件
     *
     * @param items - 批量写入项列表
     * @returns 批量写入结果
     */
    async batchWrite(items: BatchWriteItem[]): Promise<BatchWriteResult[]> {
        if (items.length === 0) {
            return [];
        }

        this.logger.debug("开始批量写入", { fileCount: items.length });
        const startTime = Date.now();

        const results = await this.executeWithConcurrency(
            items,
            async (item) => {
                try {
                    await this.writeWithTimeout(item.path, item.content);
                    return {
                        path: item.path,
                        success: true,
                    };
                } catch (error) {
                    const errorMessage =
                        error instanceof Error ? error.message : String(error);
                    if (!this.config.continueOnError) {
                        throw error;
                    }
                    return {
                        path: item.path,
                        error: errorMessage,
                        success: false,
                    };
                }
            },
        );

        const duration = Date.now() - startTime;
        const successCount = results.filter((r) => r.success).length;

        this.logger.info("批量写入完成", {
            total: items.length,
            success: successCount,
            failed: items.length - successCount,
            duration,
        });

        return results;
    }

    /**
     * 批量检查文件是否存在
     *
     * @param paths - 文件路径列表
     * @returns 文件存在性映射
     */
    async batchExists(paths: string[]): Promise<Map<string, boolean>> {
        if (paths.length === 0) {
            return new Map();
        }

        const results = await this.executeWithConcurrency(
            paths,
            async (filePath) => {
                const exists = await this.fs.fileExists(filePath);
                return { path: filePath, exists };
            },
        );

        const map = new Map<string, boolean>();
        for (const result of results) {
            map.set(result.path, result.exists);
        }

        return map;
    }

    /**
     * 批量获取文件信息
     *
     * @param paths - 文件路径列表
     * @returns 文件信息列表
     */
    async batchGetFileInfo(
        paths: string[],
    ): Promise<Array<{ path: string; info?: FileInfo; error?: string }>> {
        if (paths.length === 0) {
            return [];
        }

        return this.executeWithConcurrency(paths, async (filePath) => {
            try {
                const info = await this.fs.getFileInfo(filePath);
                return { path: filePath, info };
            } catch (error) {
                const errorMessage =
                    error instanceof Error ? error.message : String(error);
                return { path: filePath, error: errorMessage };
            }
        });
    }

    /**
     * 带超时的读取操作
     *
     * @param filePath - 文件路径
     * @returns 文件内容
     */
    private async readWithTimeout(filePath: string): Promise<string> {
        return this.withTimeout(
            this.fs.readFile(filePath),
            this.config.timeout,
            `读取文件超时: ${filePath}`,
        );
    }

    /**
     * 带超时的写入操作
     *
     * @param filePath - 文件路径
     * @param content - 文件内容
     */
    private async writeWithTimeout(
        filePath: string,
        content: string,
    ): Promise<void> {
        return this.withTimeout(
            this.fs.writeFile(filePath, content),
            this.config.timeout,
            `写入文件超时: ${filePath}`,
        );
    }

    /**
     * 带超时的 Promise 包装
     *
     * @param promise - 原始 Promise
     * @param timeout - 超时时间（毫秒）
     * @param message - 超时错误消息
     * @returns Promise 结果
     */
    private async withTimeout<T>(
        promise: Promise<T>,
        timeout: number,
        message: string,
    ): Promise<T> {
        let timeoutId: NodeJS.Timeout;

        const timeoutPromise = new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => {
                reject(new Error(message));
            }, timeout);
        });

        try {
            const result = await Promise.race([promise, timeoutPromise]);
            clearTimeout(timeoutId!);
            return result;
        } catch (error) {
            clearTimeout(timeoutId!);
            throw error;
        }
    }

    /**
     * 带并发控制的批量执行
     *
     * 使用信号量模式实现高效的并发控制
     *
     * @param items - 要处理的项目列表
     * @param operation - 对每个项目执行的操作
     * @returns 操作结果列表（保持原始顺序）
     */
    private async executeWithConcurrency<T, R>(
        items: T[],
        operation: (item: T) => Promise<R>,
    ): Promise<R[]> {
        // 使用索引数组来保持结果顺序
        const results: Array<{ index: number; result: R }> = [];
        let activeCount = 0;
        let currentIndex = 0;

        return new Promise((resolve, reject) => {
            const processNext = async () => {
                // 如果所有项目都已处理完成
                if (currentIndex >= items.length && activeCount === 0) {
                    // 按原始顺序排序结果
                    results.sort((a, b) => a.index - b.index);
                    resolve(results.map((r) => r.result));
                    return;
                }

                // 启动新的并发任务
                while (
                    activeCount < this.config.concurrency &&
                    currentIndex < items.length
                ) {
                    const index = currentIndex++;
                    const item = items[index];
                    activeCount++;

                    operation(item)
                        .then((result) => {
                            results.push({ index, result });
                        })
                        .catch((error) => {
                            if (!this.config.continueOnError) {
                                reject(error);
                                return;
                            }
                            // 如果继续执行，错误会在 operation 内部处理
                        })
                        .finally(() => {
                            activeCount--;
                            processNext();
                        });
                }
            };

            // 开始处理
            processNext();
        });
    }

    /**
     * 获取配置
     *
     * @returns 当前配置
     */
    getConfig(): BatchOperationConfig {
        return { ...this.config };
    }

    /**
     * 批量删除文件
     *
     * @param paths - 文件路径列表
     * @returns 批量删除结果
     */
    async batchDelete(
        paths: string[],
    ): Promise<Array<{ path: string; success: boolean; error?: string }>> {
        if (paths.length === 0) {
            return [];
        }

        this.logger.debug("开始批量删除", { fileCount: paths.length });
        const startTime = Date.now();

        const results = await this.executeWithConcurrency(
            paths,
            async (filePath) => {
                try {
                    await this.fs.deleteFile(filePath);
                    return { path: filePath, success: true };
                } catch (error) {
                    const errorMessage =
                        error instanceof Error ? error.message : String(error);
                    if (!this.config.continueOnError) {
                        throw error;
                    }
                    return {
                        path: filePath,
                        success: false,
                        error: errorMessage,
                    };
                }
            },
        );

        const duration = Date.now() - startTime;
        const successCount = results.filter((r) => r.success).length;

        this.logger.info("批量删除完成", {
            total: paths.length,
            success: successCount,
            failed: paths.length - successCount,
            duration,
        });

        return results;
    }

    /**
     * 并行执行多个异步操作
     *
     * 通用的并行执行方法，可用于自定义批量操作
     *
     * @param operations - 异步操作列表
     * @returns 操作结果列表
     */
    async parallel<T>(operations: Array<() => Promise<T>>): Promise<T[]> {
        if (operations.length === 0) {
            return [];
        }

        return this.executeWithConcurrency(operations, (op) => op());
    }

    /**
     * 批量复制文件
     *
     * @param items - 复制项列表，包含源路径和目标路径
     * @returns 批量复制结果
     */
    async batchCopy(
        items: Array<{ source: string; destination: string }>,
    ): Promise<
        Array<{
            source: string;
            destination: string;
            success: boolean;
            error?: string;
        }>
    > {
        if (items.length === 0) {
            return [];
        }

        this.logger.debug("开始批量复制", { fileCount: items.length });
        const startTime = Date.now();

        const results = await this.executeWithConcurrency(
            items,
            async (item) => {
                try {
                    // 读取源文件
                    const content = await this.readWithTimeout(item.source);
                    // 写入目标文件
                    await this.writeWithTimeout(item.destination, content);
                    return {
                        source: item.source,
                        destination: item.destination,
                        success: true,
                    };
                } catch (error) {
                    const errorMessage =
                        error instanceof Error ? error.message : String(error);
                    if (!this.config.continueOnError) {
                        throw error;
                    }
                    return {
                        source: item.source,
                        destination: item.destination,
                        success: false,
                        error: errorMessage,
                    };
                }
            },
        );

        const duration = Date.now() - startTime;
        const successCount = results.filter((r) => r.success).length;

        this.logger.info("批量复制完成", {
            total: items.length,
            success: successCount,
            failed: items.length - successCount,
            duration,
        });

        return results;
    }
}

/**
 * 创建批量操作管理器实例
 *
 * @param fileSystem - 文件系统操作器
 * @param config - 配置选项
 * @param logger - 日志记录器（可选）
 * @returns 批量操作管理器实例
 */
export function createBatchOperationManager(
    fileSystem: IFileSystemOperator,
    config?: Partial<BatchOperationConfig>,
    logger?: ILogger,
): BatchOperationManager {
    return new BatchOperationManager(fileSystem, config, logger);
}
