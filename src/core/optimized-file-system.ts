/**
 * 优化的文件系统操作器
 *
 * 整合异步 I/O、批量读取和大文件流式处理功能
 * _需求: 3.1, 6.1, 9.1_
 */

import * as fs from "fs/promises";
import * as path from "path";
import type { IFileSystemOperator, FileInfo } from "./file-system";
import { LRUCache, type CacheConfig, type CacheStats } from "./cache";
import {
    StreamOperationManager,
    LARGE_FILE_THRESHOLD,
    type StreamReadConfig,
    type StreamWriteConfig,
} from "./stream-operations";
import {
    BatchOperationManager,
    type BatchReadResult,
    type BatchWriteItem,
    type BatchWriteResult,
    type BatchOperationConfig,
} from "./batch-operations";
import { getLogger, type ILogger } from "./logger";
import { ErrorCode, MCPError } from "../models/errors";

/**
 * 缓存的文件内容接口
 */
interface CachedFileContent {
    /** 文件内容 */
    content: string;
    /** 文件修改时间 */
    mtime: number;
}

/**
 * 优化的文件系统配置
 */
export interface OptimizedFileSystemConfig {
    /** 缓存配置 */
    cache?: Partial<CacheConfig>;
    /** 批量操作配置 */
    batch?: Partial<BatchOperationConfig>;
    /** 大文件阈值（字节），默认 1 MB */
    largeFileThreshold?: number;
    /** 是否在写入后自动更新缓存 */
    updateCacheOnWrite?: boolean;
    /** 是否在读取时验证文件修改时间 */
    validateMtime?: boolean;
    /** 是否启用智能读取（自动选择普通/流式读取） */
    enableSmartRead?: boolean;
    /** 是否启用智能写入（自动选择普通/流式写入） */
    enableSmartWrite?: boolean;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: Required<OptimizedFileSystemConfig> = {
    cache: {},
    batch: {},
    largeFileThreshold: LARGE_FILE_THRESHOLD,
    updateCacheOnWrite: true,
    validateMtime: true,
    enableSmartRead: true,
    enableSmartWrite: true,
};

/**
 * 优化的文件系统操作器
 *
 * 整合缓存、流式操作和批量操作，提供高性能的文件 I/O
 */
export class OptimizedFileSystemOperator implements IFileSystemOperator {
    private readonly workspacePath: string;
    private readonly cache: LRUCache<CachedFileContent>;
    private readonly streamManager: StreamOperationManager;
    private readonly batchManager: BatchOperationManager;
    private readonly logger: ILogger;
    private readonly config: Required<OptimizedFileSystemConfig>;

    /**
     * 创建优化的文件系统操作器
     *
     * @param workspacePath - 工作空间根目录路径
     * @param config - 配置选项
     * @param logger - 日志记录器（可选）
     */
    constructor(
        workspacePath: string,
        config?: OptimizedFileSystemConfig,
        logger?: ILogger,
    ) {
        this.workspacePath = path.resolve(workspacePath);
        this.config = { ...DEFAULT_CONFIG, ...config };
        this.logger = logger ?? getLogger();

        // 初始化缓存
        this.cache = new LRUCache<CachedFileContent>(
            this.config.cache,
            this.logger,
        );

        // 初始化流式操作管理器
        this.streamManager = new StreamOperationManager(
            this.workspacePath,
            this.logger,
        );

        // 初始化批量操作管理器（使用 this 作为文件系统操作器）
        this.batchManager = new BatchOperationManager(
            this,
            this.config.batch,
            this.logger,
        );
    }

    // ========================================================================
    // 路径安全验证
    // ========================================================================

    /**
     * 验证路径安全性
     *
     * 确保路径在工作空间内，防止路径遍历攻击
     *
     * @param targetPath - 要验证的路径
     * @throws MCPError 如果路径不安全
     */
    private validatePathSecurity(targetPath: string): void {
        const resolvedPath = path.resolve(this.workspacePath, targetPath);
        const normalizedWorkspace = path.normalize(this.workspacePath);
        const normalizedTarget = path.normalize(resolvedPath);

        if (!normalizedTarget.startsWith(normalizedWorkspace)) {
            throw new MCPError(
                ErrorCode.FILE_READ_ERROR,
                `路径安全验证失败: 路径 "${targetPath}" 超出工作空间范围`,
                { targetPath, workspacePath: this.workspacePath },
            );
        }

        if (targetPath.includes("..")) {
            throw new MCPError(
                ErrorCode.FILE_READ_ERROR,
                `路径安全验证失败: 路径 "${targetPath}" 包含不允许的字符 ".."`,
                { targetPath },
            );
        }
    }

    /**
     * 获取完整路径
     *
     * @param relativePath - 相对路径
     * @returns 完整的绝对路径
     */
    private getFullPath(relativePath: string): string {
        this.validatePathSecurity(relativePath);
        return path.resolve(this.workspacePath, relativePath);
    }

    /**
     * 生成缓存键
     *
     * @param filePath - 文件路径
     * @returns 缓存键
     */
    private getCacheKey(filePath: string): string {
        return `file:${filePath}`;
    }

    /**
     * 获取文件修改时间
     *
     * @param fullPath - 文件完整路径
     * @returns 修改时间戳，如果文件不存在返回 -1
     */
    private async getFileMtime(fullPath: string): Promise<number> {
        try {
            const stats = await fs.stat(fullPath);
            return stats.mtime.getTime();
        } catch {
            return -1;
        }
    }

    /**
     * 获取文件大小
     *
     * @param fullPath - 文件完整路径
     * @returns 文件大小（字节），如果文件不存在返回 0
     */
    private async getFileSize(fullPath: string): Promise<number> {
        try {
            const stats = await fs.stat(fullPath);
            return stats.size;
        } catch {
            return 0;
        }
    }

    // ========================================================================
    // 基础文件操作（实现 IFileSystemOperator 接口）
    // ========================================================================

    /**
     * 读取文件内容（带缓存和智能读取）
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @returns 文件内容
     * @throws MCPError 如果文件不存在或读取失败
     */
    async readFile(filePath: string): Promise<string> {
        const fullPath = this.getFullPath(filePath);
        const cacheKey = this.getCacheKey(filePath);

        // 尝试从缓存获取
        const cached = this.cache.get(cacheKey);

        if (cached) {
            if (this.config.validateMtime) {
                const currentMtime = await this.getFileMtime(fullPath);
                if (currentMtime === cached.mtime) {
                    this.logger.debug("从缓存读取文件", { filePath });
                    return cached.content;
                } else {
                    this.logger.debug("文件已修改，缓存失效", {
                        filePath,
                        cachedMtime: cached.mtime,
                        currentMtime,
                    });
                    this.cache.invalidate(cacheKey);
                }
            } else {
                return cached.content;
            }
        }

        // 从文件系统读取
        try {
            let content: string;
            let stats: { mtime: Date };

            // 智能读取：根据文件大小选择读取方式
            if (this.config.enableSmartRead) {
                const fileSize = await this.getFileSize(fullPath);
                if (fileSize > this.config.largeFileThreshold) {
                    this.logger.debug("使用流式读取大文件", {
                        filePath,
                        size: fileSize,
                    });
                    content = await this.streamManager.streamRead(filePath);
                    stats = await fs.stat(fullPath);
                } else {
                    [content, stats] = await Promise.all([
                        fs.readFile(fullPath, "utf-8"),
                        fs.stat(fullPath),
                    ]);
                }
            } else {
                [content, stats] = await Promise.all([
                    fs.readFile(fullPath, "utf-8"),
                    fs.stat(fullPath),
                ]);
            }

            // 缓存文件内容
            const cachedContent: CachedFileContent = {
                content,
                mtime: stats.mtime.getTime(),
            };
            this.cache.set(
                cacheKey,
                cachedContent,
                Buffer.byteLength(content, "utf-8"),
            );

            this.logger.debug("从文件系统读取并缓存", { filePath });
            return content;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                throw new MCPError(
                    ErrorCode.FILE_NOT_FOUND,
                    `文件未找到: ${filePath}`,
                    { path: filePath },
                );
            }
            throw new MCPError(
                ErrorCode.FILE_READ_ERROR,
                `读取文件失败: ${filePath}`,
                { path: filePath, error: String(error) },
            );
        }
    }

    /**
     * 写入文件内容（带智能写入）
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param content - 要写入的内容
     * @throws MCPError 如果写入失败
     */
    async writeFile(filePath: string, content: string): Promise<void> {
        const fullPath = this.getFullPath(filePath);
        const dirPath = path.dirname(fullPath);
        const cacheKey = this.getCacheKey(filePath);

        try {
            // 确保目录存在
            await fs.mkdir(dirPath, { recursive: true });

            // 智能写入：根据内容大小选择写入方式
            const contentSize = Buffer.byteLength(content, "utf-8");
            if (
                this.config.enableSmartWrite &&
                contentSize > this.config.largeFileThreshold
            ) {
                this.logger.debug("使用流式写入大内容", {
                    filePath,
                    size: contentSize,
                });
                await this.streamManager.streamWrite(filePath, content);
            } else {
                await fs.writeFile(fullPath, content, "utf-8");
            }

            // 更新缓存
            if (this.config.updateCacheOnWrite) {
                const stats = await fs.stat(fullPath);
                const cachedContent: CachedFileContent = {
                    content,
                    mtime: stats.mtime.getTime(),
                };
                this.cache.set(cacheKey, cachedContent, contentSize);
                this.logger.debug("写入文件并更新缓存", { filePath });
            } else {
                this.cache.invalidate(cacheKey);
            }
        } catch (error) {
            throw new MCPError(
                ErrorCode.FILE_WRITE_ERROR,
                `写入文件失败: ${filePath}`,
                { path: filePath, error: String(error) },
            );
        }
    }

    /**
     * 检查文件是否存在
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @returns 文件是否存在
     */
    async fileExists(filePath: string): Promise<boolean> {
        const fullPath = this.getFullPath(filePath);

        try {
            await fs.access(fullPath);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * 创建目录
     *
     * @param dirPath - 目录路径（相对于工作空间）
     * @throws MCPError 如果创建失败
     */
    async createDirectory(dirPath: string): Promise<void> {
        const fullPath = this.getFullPath(dirPath);

        try {
            await fs.mkdir(fullPath, { recursive: true });
        } catch (error) {
            throw new MCPError(
                ErrorCode.DIRECTORY_CREATE_ERROR,
                `创建目录失败: ${dirPath}`,
                { path: dirPath, error: String(error) },
            );
        }
    }

    /**
     * 列出目录内容
     *
     * @param dirPath - 目录路径（相对于工作空间）
     * @returns 目录中的文件和子目录名称列表
     * @throws MCPError 如果目录不存在或读取失败
     */
    async listDirectory(dirPath: string): Promise<string[]> {
        const fullPath = this.getFullPath(dirPath);

        try {
            const entries = await fs.readdir(fullPath);
            return entries;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                throw new MCPError(
                    ErrorCode.FILE_NOT_FOUND,
                    `目录未找到: ${dirPath}`,
                    { path: dirPath },
                );
            }
            throw new MCPError(
                ErrorCode.FILE_READ_ERROR,
                `读取目录失败: ${dirPath}`,
                { path: dirPath, error: String(error) },
            );
        }
    }

    /**
     * 获取文件信息
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @returns 文件信息
     * @throws MCPError 如果文件不存在或获取信息失败
     */
    async getFileInfo(filePath: string): Promise<FileInfo> {
        const fullPath = this.getFullPath(filePath);

        try {
            const stats = await fs.stat(fullPath);
            return {
                path: filePath,
                size: stats.size,
                createdAt: stats.birthtime,
                modifiedAt: stats.mtime,
                isDirectory: stats.isDirectory(),
            };
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                throw new MCPError(
                    ErrorCode.FILE_NOT_FOUND,
                    `文件未找到: ${filePath}`,
                    { path: filePath },
                );
            }
            throw new MCPError(
                ErrorCode.FILE_READ_ERROR,
                `获取文件信息失败: ${filePath}`,
                { path: filePath, error: String(error) },
            );
        }
    }

    /**
     * 删除文件
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @throws MCPError 如果文件不存在或删除失败
     */
    async deleteFile(filePath: string): Promise<void> {
        const fullPath = this.getFullPath(filePath);
        const cacheKey = this.getCacheKey(filePath);

        try {
            await fs.unlink(fullPath);
            this.cache.invalidate(cacheKey);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                throw new MCPError(
                    ErrorCode.FILE_NOT_FOUND,
                    `文件未找到: ${filePath}`,
                    { path: filePath },
                );
            }
            throw new MCPError(
                ErrorCode.FILE_WRITE_ERROR,
                `删除文件失败: ${filePath}`,
                { path: filePath, error: String(error) },
            );
        }
    }

    /**
     * 获取工作空间路径
     *
     * @returns 工作空间根目录路径
     */
    getWorkspacePath(): string {
        return this.workspacePath;
    }

    // ========================================================================
    // 批量操作
    // ========================================================================

    /**
     * 批量读取文件
     *
     * 使用并发控制批量读取多个文件
     *
     * @param paths - 文件路径列表
     * @returns 批量读取结果
     */
    async batchRead(paths: string[]): Promise<BatchReadResult[]> {
        return this.batchManager.batchRead(paths);
    }

    /**
     * 批量写入文件
     *
     * 使用并发控制批量写入多个文件
     *
     * @param items - 批量写入项列表
     * @returns 批量写入结果
     */
    async batchWrite(items: BatchWriteItem[]): Promise<BatchWriteResult[]> {
        return this.batchManager.batchWrite(items);
    }

    /**
     * 批量检查文件是否存在
     *
     * @param paths - 文件路径列表
     * @returns 文件存在性映射
     */
    async batchExists(paths: string[]): Promise<Map<string, boolean>> {
        return this.batchManager.batchExists(paths);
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
        return this.batchManager.batchGetFileInfo(paths);
    }

    // ========================================================================
    // 流式操作
    // ========================================================================

    /**
     * 流式读取文件
     *
     * 适用于大文件，使用流式读取减少内存占用
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param config - 流式读取配置
     * @returns 文件内容
     */
    async streamRead(
        filePath: string,
        config?: Partial<StreamReadConfig>,
    ): Promise<string> {
        return this.streamManager.streamRead(filePath, config);
    }

    /**
     * 流式写入文件
     *
     * 适用于大文件，使用流式写入减少内存占用
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param content - 要写入的内容
     * @param config - 流式写入配置
     */
    async streamWrite(
        filePath: string,
        content: string,
        config?: Partial<StreamWriteConfig>,
    ): Promise<void> {
        const cacheKey = this.getCacheKey(filePath);
        await this.streamManager.streamWrite(filePath, content, config);

        // 更新缓存
        if (this.config.updateCacheOnWrite) {
            const fullPath = this.getFullPath(filePath);
            const stats = await fs.stat(fullPath);
            const cachedContent: CachedFileContent = {
                content,
                mtime: stats.mtime.getTime(),
            };
            this.cache.set(
                cacheKey,
                cachedContent,
                Buffer.byteLength(content, "utf-8"),
            );
        } else {
            this.cache.invalidate(cacheKey);
        }
    }

    /**
     * 逐行读取文件
     *
     * 适用于需要逐行处理的大文件
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param callback - 每行的回调函数
     */
    async readLines(
        filePath: string,
        callback: (line: string, lineNumber: number) => void | Promise<void>,
    ): Promise<void> {
        return this.streamManager.readLines(filePath, callback);
    }

    /**
     * 检查文件是否为大文件
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param threshold - 大文件阈值（字节），默认使用配置值
     * @returns 是否为大文件
     */
    async isLargeFile(filePath: string, threshold?: number): Promise<boolean> {
        return this.streamManager.isLargeFile(
            filePath,
            threshold ?? this.config.largeFileThreshold,
        );
    }

    // ========================================================================
    // 缓存管理
    // ========================================================================

    /**
     * 获取缓存统计信息
     *
     * @returns 缓存统计信息
     */
    getCacheStats(): CacheStats {
        return this.cache.getStats();
    }

    /**
     * 清空缓存
     */
    clearCache(): void {
        this.cache.clear();
    }

    /**
     * 使指定文件的缓存失效
     *
     * @param filePath - 文件路径
     * @returns 是否成功使缓存失效
     */
    invalidateCache(filePath: string): boolean {
        const cacheKey = this.getCacheKey(filePath);
        return this.cache.invalidate(cacheKey);
    }

    /**
     * 使匹配模式的缓存失效
     *
     * @param pattern - 正则表达式模式
     * @returns 失效的缓存条目数
     */
    invalidateCachePattern(pattern: RegExp): number {
        return this.cache.invalidatePattern(pattern);
    }

    /**
     * 使指定特性的所有缓存失效
     *
     * @param featureName - 特性名称
     * @returns 失效的缓存条目数
     */
    invalidateFeatureCache(featureName: string): number {
        const pattern = new RegExp(`file:.*${featureName}.*`);
        return this.cache.invalidatePattern(pattern);
    }

    /**
     * 预热缓存
     *
     * 批量读取文件并缓存，用于预加载常用文件
     *
     * @param paths - 要预热的文件路径列表
     * @returns 预热结果
     */
    async warmupCache(
        paths: string[],
    ): Promise<{ success: number; failed: number }> {
        const results = await this.batchRead(paths);
        const success = results.filter((r) => r.success).length;
        const failed = results.length - success;

        this.logger.info("缓存预热完成", {
            total: paths.length,
            success,
            failed,
        });

        return { success, failed };
    }

    // ========================================================================
    // 配置和状态
    // ========================================================================

    /**
     * 获取当前配置
     *
     * @returns 当前配置
     */
    getConfig(): Required<OptimizedFileSystemConfig> {
        return { ...this.config };
    }

    /**
     * 获取批量操作配置
     *
     * @returns 批量操作配置
     */
    getBatchConfig(): BatchOperationConfig {
        return this.batchManager.getConfig();
    }

    // ========================================================================
    // 扩展批量操作
    // ========================================================================

    /**
     * 批量删除文件
     *
     * @param paths - 文件路径列表
     * @returns 批量删除结果
     */
    async batchDelete(
        paths: string[],
    ): Promise<Array<{ path: string; success: boolean; error?: string }>> {
        return this.batchManager.batchDelete(paths);
    }

    /**
     * 批量复制文件
     *
     * @param items - 复制项列表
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
        return this.batchManager.batchCopy(items);
    }

    /**
     * 并行执行多个异步操作
     *
     * @param operations - 异步操作列表
     * @returns 操作结果列表
     */
    async parallel<T>(operations: Array<() => Promise<T>>): Promise<T[]> {
        return this.batchManager.parallel(operations);
    }

    // ========================================================================
    // 扩展流式操作
    // ========================================================================

    /**
     * 流式追加内容到文件
     *
     * @param filePath - 文件路径
     * @param content - 要追加的内容
     */
    async streamAppend(filePath: string, content: string): Promise<void> {
        return this.streamManager.streamAppend(filePath, content);
    }

    /**
     * 流式读取文件的指定范围
     *
     * @param filePath - 文件路径
     * @param start - 起始字节位置
     * @param end - 结束字节位置
     * @returns 指定范围的文件内容
     */
    async streamReadRange(
        filePath: string,
        start: number,
        end: number,
    ): Promise<string> {
        return this.streamManager.streamReadRange(filePath, start, end);
    }

    /**
     * 流式复制文件
     *
     * @param sourcePath - 源文件路径
     * @param destPath - 目标文件路径
     */
    async streamCopy(sourcePath: string, destPath: string): Promise<void> {
        return this.streamManager.streamCopy(sourcePath, destPath);
    }

    /**
     * 计算文件的行数
     *
     * @param filePath - 文件路径
     * @returns 文件行数
     */
    async countLines(filePath: string): Promise<number> {
        return this.streamManager.countLines(filePath);
    }

    /**
     * 获取文件大小
     *
     * @param filePath - 文件路径
     * @returns 文件大小（字节）
     */
    async getFileSizeOptimized(filePath: string): Promise<number> {
        return this.streamManager.getFileSize(filePath);
    }
}

/**
 * 创建优化的文件系统操作器实例
 *
 * @param workspacePath - 工作空间根目录路径
 * @param config - 配置选项
 * @param logger - 日志记录器（可选）
 * @returns 优化的文件系统操作器实例
 */
export function createOptimizedFileSystemOperator(
    workspacePath: string,
    config?: OptimizedFileSystemConfig,
    logger?: ILogger,
): OptimizedFileSystemOperator {
    return new OptimizedFileSystemOperator(workspacePath, config, logger);
}
