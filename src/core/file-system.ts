/**
 * 文件系统操作器
 *
 * 封装所有文件系统操作，提供安全的文件读写功能
 * _需求: 1.1, 3.1, 4.1, 7.1, 10.1, 11.1, 11.2_
 */

import * as fs from "fs/promises";
import * as path from "path";
import { ErrorCode, MCPError } from "../models/errors";

/**
 * 文件信息接口
 */
export interface FileInfo {
    /** 文件路径 */
    path: string;
    /** 文件大小（字节） */
    size: number;
    /** 创建时间 */
    createdAt: Date;
    /** 修改时间 */
    modifiedAt: Date;
    /** 是否为目录 */
    isDirectory: boolean;
}

/**
 * 文件系统操作器接口
 */
export interface IFileSystemOperator {
    /** 读取文件 */
    readFile(filePath: string): Promise<string>;
    /** 写入文件 */
    writeFile(filePath: string, content: string): Promise<void>;
    /** 检查文件是否存在 */
    fileExists(filePath: string): Promise<boolean>;
    /** 创建目录 */
    createDirectory(dirPath: string): Promise<void>;
    /** 列出目录内容 */
    listDirectory(dirPath: string): Promise<string[]>;
    /** 获取文件信息 */
    getFileInfo(filePath: string): Promise<FileInfo>;
    /** 删除文件 */
    deleteFile(filePath: string): Promise<void>;
}

/**
 * 文件系统操作器
 *
 * 提供安全的文件系统操作，包括路径验证和错误处理
 */
export class FileSystemOperator implements IFileSystemOperator {
    private readonly workspacePath: string;

    /**
     * 创建文件系统操作器
     *
     * @param workspacePath - 工作空间根目录路径
     */
    constructor(workspacePath: string) {
        this.workspacePath = path.resolve(workspacePath);
    }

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

        // 检查路径是否在工作空间内
        if (!normalizedTarget.startsWith(normalizedWorkspace)) {
            throw new MCPError(
                ErrorCode.FILE_READ_ERROR,
                `路径安全验证失败: 路径 "${targetPath}" 超出工作空间范围`,
                { targetPath, workspacePath: this.workspacePath },
            );
        }

        // 检查路径是否包含危险字符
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
     * 读取文件内容
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @returns 文件内容
     * @throws MCPError 如果文件不存在或读取失败
     */
    async readFile(filePath: string): Promise<string> {
        const fullPath = this.getFullPath(filePath);

        try {
            const content = await fs.readFile(fullPath, "utf-8");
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
     * 如果目录不存在，会自动创建
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param content - 要写入的内容
     * @throws MCPError 如果写入失败
     */
    async writeFile(filePath: string, content: string): Promise<void> {
        const fullPath = this.getFullPath(filePath);
        const dirPath = path.dirname(fullPath);

        try {
            // 确保目录存在
            await fs.mkdir(dirPath, { recursive: true });
            // 写入文件
            await fs.writeFile(fullPath, content, "utf-8");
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
     * 递归创建目录，如果目录已存在则不报错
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

        try {
            await fs.unlink(fullPath);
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
}

/**
 * 创建文件系统操作器实例
 *
 * @param workspacePath - 工作空间根目录路径
 * @returns 文件系统操作器实例
 */
export function createFileSystemOperator(
    workspacePath: string,
): FileSystemOperator {
    return new FileSystemOperator(workspacePath);
}
