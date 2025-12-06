/**
 * 带缓存的文件系统操作器
 *
 * 在文件系统操作器基础上添加缓存层，优化读取性能
 * _需求: 3.1, 6.1, 9.1_
 */

import * as fs from "fs/promises";
import * as path from "path";
import type { IFileSystemOperator, FileInfo } from "./file-system";
import { LRUCache, type CacheConfig, type CacheStats } from "./cache";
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
 * 带缓存的文件系统操作器配置
 */
export interface CachedFileSystemConfig {
    /** 缓存配置 */
    cache?: Partial<CacheConfig>;
    /** 是否在写入后自动更新缓存 */
    updateCacheOnWrite?: boolean;
    /** 是否在读取时验证文件修改时间 */
    validateMtime?: boolean;
}

/**
 * 默认配置
 */
const DEFAULT_CONFIG: CachedFileSystemConfig = {
    updateCacheOnWrite: true,
    validateMtime: true,
};

/**
 * 带缓存的文件系统操作器
 *
 * 提供带缓存的文件系统操作，优化读取性能
 */
export class CachedFileSystemOperator implements IFileSystemOperator {
    private readonly workspacePath: string;
    private readonly cache: LRUCache<CachedFileContent>;
    private readonly logger: ILogger;
    private readonly config: CachedFileSystemConfig;

    /**
     * 创建带缓存的文件系统操作器
     *
     * @param workspacePath - 工作空间根目录路径
     * @param config - 配置选项
     * @param logger - 日志记录器（可选）
     */
    constructor(
        workspacePath: string,
        config?: CachedFileSystemConfig,
        logger?: ILogger,
    ) {
        this.workspacePath = path.resolve(workspacePath);
        this.config = { ...DEFAULT_CONFIG, ...config };
        this.logger = logger ?? getLogger();
        this.cache = new LRUCache<CachedFileContent>(
            this.config.cache,
            this.logger,
        );
    }

    /**
     * 验证路径安全性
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
     * 读取文件内容（带缓存）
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
            // 如果启用了 mtime 验证，检查文件是否被修改
            if (this.config.validateMtime) {
                const currentMtime = await this.getFileMtime(fullPath);
                if (currentMtime === cached.mtime) {
                    this.logger.debug("从缓存读取文件", { filePath });
                    return cached.content;
                } else {
                    // 文件已修改，使缓存失效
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
            const [content, stats] = await Promise.all([
                fs.readFile(fullPath, "utf-8"),
                fs.stat(fullPath),
            ]);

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
     * 写入文件内容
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
            // 写入文件
            await fs.writeFile(fullPath, content, "utf-8");

            // 更新缓存
            if (this.config.updateCacheOnWrite) {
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
                this.logger.debug("写入文件并更新缓存", { filePath });
            } else {
                // 使旧缓存失效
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
            // 使缓存失效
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
    // 缓存管理方法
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
}

/**
 * 创建带缓存的文件系统操作器实例
 *
 * @param workspacePath - 工作空间根目录路径
 * @param config - 配置选项
 * @param logger - 日志记录器（可选）
 * @returns 带缓存的文件系统操作器实例
 */
export function createCachedFileSystemOperator(
    workspacePath: string,
    config?: CachedFileSystemConfig,
    logger?: ILogger,
): CachedFileSystemOperator {
    return new CachedFileSystemOperator(workspacePath, config, logger);
}
