/**
 * 流式文件操作
 *
 * 提供大文件的流式处理功能，优化内存使用
 * _需求: 3.1, 6.1, 9.1_
 */

import * as fs from "fs";
import * as path from "path";
import { getLogger, type ILogger } from "./logger";
import { ErrorCode, MCPError } from "../models/errors";

/**
 * 流式读取配置
 */
export interface StreamReadConfig {
    /** 缓冲区大小（字节） */
    bufferSize: number;
    /** 编码 */
    encoding: BufferEncoding;
}

/**
 * 流式写入配置
 */
export interface StreamWriteConfig {
    /** 缓冲区大小（字节） */
    bufferSize: number;
    /** 编码 */
    encoding: BufferEncoding;
    /** 是否追加模式 */
    append: boolean;
}

/**
 * 默认流式读取配置
 */
const DEFAULT_STREAM_READ_CONFIG: StreamReadConfig = {
    bufferSize: 64 * 1024, // 64 KB
    encoding: "utf-8",
};

/**
 * 默认流式写入配置
 */
const DEFAULT_STREAM_WRITE_CONFIG: StreamWriteConfig = {
    bufferSize: 64 * 1024, // 64 KB
    encoding: "utf-8",
    append: false,
};

/**
 * 大文件阈值（字节）
 * 超过此大小的文件将使用流式处理
 */
export const LARGE_FILE_THRESHOLD = 1024 * 1024; // 1 MB

/**
 * 流式操作管理器
 *
 * 提供大文件的流式读写功能
 */
export class StreamOperationManager {
    private readonly workspacePath: string;
    private readonly logger: ILogger;

    /**
     * 创建流式操作管理器
     *
     * @param workspacePath - 工作空间根目录路径
     * @param logger - 日志记录器（可选）
     */
    constructor(workspacePath: string, logger?: ILogger) {
        this.workspacePath = path.resolve(workspacePath);
        this.logger = logger ?? getLogger();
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
        const fullPath = this.getFullPath(filePath);
        const finalConfig = { ...DEFAULT_STREAM_READ_CONFIG, ...config };

        return new Promise((resolve, reject) => {
            const chunks: Buffer[] = [];
            let totalSize = 0;

            const stream = fs.createReadStream(fullPath, {
                highWaterMark: finalConfig.bufferSize,
            });

            stream.on("data", (chunk: string | Buffer) => {
                const buffer = Buffer.isBuffer(chunk)
                    ? chunk
                    : Buffer.from(chunk);
                chunks.push(buffer);
                totalSize += buffer.length;
            });

            stream.on("end", () => {
                const content = Buffer.concat(chunks, totalSize).toString(
                    finalConfig.encoding,
                );
                this.logger.debug("流式读取完成", {
                    filePath,
                    size: totalSize,
                });
                resolve(content);
            });

            stream.on("error", (error) => {
                if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_NOT_FOUND,
                            `文件未找到: ${filePath}`,
                            { path: filePath },
                        ),
                    );
                } else {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_READ_ERROR,
                            `流式读取文件失败: ${filePath}`,
                            { path: filePath, error: String(error) },
                        ),
                    );
                }
            });
        });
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
        const fullPath = this.getFullPath(filePath);
        const finalConfig = { ...DEFAULT_STREAM_WRITE_CONFIG, ...config };
        const dirPath = path.dirname(fullPath);

        // 确保目录存在
        await fs.promises.mkdir(dirPath, { recursive: true });

        return new Promise((resolve, reject) => {
            const stream = fs.createWriteStream(fullPath, {
                highWaterMark: finalConfig.bufferSize,
                flags: finalConfig.append ? "a" : "w",
                encoding: finalConfig.encoding,
            });

            stream.on("finish", () => {
                this.logger.debug("流式写入完成", {
                    filePath,
                    size: Buffer.byteLength(content, finalConfig.encoding),
                });
                resolve();
            });

            stream.on("error", (error) => {
                reject(
                    new MCPError(
                        ErrorCode.FILE_WRITE_ERROR,
                        `流式写入文件失败: ${filePath}`,
                        { path: filePath, error: String(error) },
                    ),
                );
            });

            // 分块写入
            const buffer = Buffer.from(content, finalConfig.encoding);
            const chunkSize = finalConfig.bufferSize;

            for (let i = 0; i < buffer.length; i += chunkSize) {
                const chunk = buffer.subarray(i, i + chunkSize);
                stream.write(chunk);
            }

            stream.end();
        });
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
        const fullPath = this.getFullPath(filePath);

        return new Promise((resolve, reject) => {
            let lineNumber = 0;
            let buffer = "";

            const stream = fs.createReadStream(fullPath, {
                encoding: "utf-8",
            });

            stream.on("data", async (chunk: string | Buffer) => {
                const chunkStr =
                    typeof chunk === "string" ? chunk : chunk.toString("utf-8");
                buffer += chunkStr;
                const lines = buffer.split("\n");

                // 保留最后一个不完整的行
                buffer = lines.pop() || "";

                for (const line of lines) {
                    lineNumber++;
                    await callback(line, lineNumber);
                }
            });

            stream.on("end", async () => {
                // 处理最后一行（如果有）
                if (buffer.length > 0) {
                    lineNumber++;
                    await callback(buffer, lineNumber);
                }
                this.logger.debug("逐行读取完成", {
                    filePath,
                    totalLines: lineNumber,
                });
                resolve();
            });

            stream.on("error", (error) => {
                if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_NOT_FOUND,
                            `文件未找到: ${filePath}`,
                            { path: filePath },
                        ),
                    );
                } else {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_READ_ERROR,
                            `逐行读取文件失败: ${filePath}`,
                            { path: filePath, error: String(error) },
                        ),
                    );
                }
            });
        });
    }

    /**
     * 检查文件是否为大文件
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param threshold - 大文件阈值（字节），默认 1 MB
     * @returns 是否为大文件
     */
    async isLargeFile(
        filePath: string,
        threshold: number = LARGE_FILE_THRESHOLD,
    ): Promise<boolean> {
        const fullPath = this.getFullPath(filePath);

        try {
            const stats = await fs.promises.stat(fullPath);
            return stats.size > threshold;
        } catch {
            return false;
        }
    }

    /**
     * 智能读取文件
     *
     * 根据文件大小自动选择普通读取或流式读取
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param threshold - 大文件阈值（字节），默认 1 MB
     * @returns 文件内容
     */
    async smartRead(
        filePath: string,
        threshold: number = LARGE_FILE_THRESHOLD,
    ): Promise<string> {
        const isLarge = await this.isLargeFile(filePath, threshold);

        if (isLarge) {
            this.logger.debug("使用流式读取大文件", { filePath });
            return this.streamRead(filePath);
        } else {
            const fullPath = this.getFullPath(filePath);
            return fs.promises.readFile(fullPath, "utf-8");
        }
    }

    /**
     * 智能写入文件
     *
     * 根据内容大小自动选择普通写入或流式写入
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param content - 要写入的内容
     * @param threshold - 大文件阈值（字节），默认 1 MB
     */
    async smartWrite(
        filePath: string,
        content: string,
        threshold: number = LARGE_FILE_THRESHOLD,
    ): Promise<void> {
        const contentSize = Buffer.byteLength(content, "utf-8");

        if (contentSize > threshold) {
            this.logger.debug("使用流式写入大内容", {
                filePath,
                size: contentSize,
            });
            return this.streamWrite(filePath, content);
        } else {
            const fullPath = this.getFullPath(filePath);
            const dirPath = path.dirname(fullPath);
            await fs.promises.mkdir(dirPath, { recursive: true });
            return fs.promises.writeFile(fullPath, content, "utf-8");
        }
    }

    /**
     * 流式追加内容到文件
     *
     * 适用于日志文件等需要追加内容的场景
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param content - 要追加的内容
     * @param config - 流式写入配置
     */
    async streamAppend(
        filePath: string,
        content: string,
        config?: Partial<Omit<StreamWriteConfig, "append">>,
    ): Promise<void> {
        return this.streamWrite(filePath, content, { ...config, append: true });
    }

    /**
     * 获取文件大小
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @returns 文件大小（字节），如果文件不存在返回 0
     */
    async getFileSize(filePath: string): Promise<number> {
        const fullPath = this.getFullPath(filePath);

        try {
            const stats = await fs.promises.stat(fullPath);
            return stats.size;
        } catch {
            return 0;
        }
    }

    /**
     * 流式读取文件的指定范围
     *
     * 适用于只需要读取文件部分内容的场景
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @param start - 起始字节位置
     * @param end - 结束字节位置（不包含）
     * @returns 指定范围的文件内容
     */
    async streamReadRange(
        filePath: string,
        start: number,
        end: number,
    ): Promise<string> {
        const fullPath = this.getFullPath(filePath);

        return new Promise((resolve, reject) => {
            const chunks: Buffer[] = [];
            let totalSize = 0;

            const stream = fs.createReadStream(fullPath, {
                start,
                end: end - 1, // createReadStream 的 end 是包含的
            });

            stream.on("data", (chunk: string | Buffer) => {
                const buffer = Buffer.isBuffer(chunk)
                    ? chunk
                    : Buffer.from(chunk);
                chunks.push(buffer);
                totalSize += buffer.length;
            });

            stream.on("end", () => {
                const content = Buffer.concat(chunks, totalSize).toString(
                    "utf-8",
                );
                this.logger.debug("流式范围读取完成", {
                    filePath,
                    start,
                    end,
                    size: totalSize,
                });
                resolve(content);
            });

            stream.on("error", (error) => {
                if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_NOT_FOUND,
                            `文件未找到: ${filePath}`,
                            { path: filePath },
                        ),
                    );
                } else {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_READ_ERROR,
                            `流式范围读取文件失败: ${filePath}`,
                            { path: filePath, error: String(error) },
                        ),
                    );
                }
            });
        });
    }

    /**
     * 流式复制文件
     *
     * 使用流式操作复制大文件，减少内存占用
     *
     * @param sourcePath - 源文件路径（相对于工作空间）
     * @param destPath - 目标文件路径（相对于工作空间）
     * @param config - 流式配置
     */
    async streamCopy(
        sourcePath: string,
        destPath: string,
        config?: { bufferSize?: number },
    ): Promise<void> {
        const sourceFullPath = this.getFullPath(sourcePath);
        const destFullPath = this.getFullPath(destPath);
        const destDir = path.dirname(destFullPath);
        const bufferSize =
            config?.bufferSize ?? DEFAULT_STREAM_READ_CONFIG.bufferSize;

        // 确保目标目录存在
        await fs.promises.mkdir(destDir, { recursive: true });

        return new Promise((resolve, reject) => {
            const readStream = fs.createReadStream(sourceFullPath, {
                highWaterMark: bufferSize,
            });

            const writeStream = fs.createWriteStream(destFullPath, {
                highWaterMark: bufferSize,
            });

            readStream.on("error", (error) => {
                if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_NOT_FOUND,
                            `源文件未找到: ${sourcePath}`,
                            { path: sourcePath },
                        ),
                    );
                } else {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_READ_ERROR,
                            `流式复制读取失败: ${sourcePath}`,
                            { path: sourcePath, error: String(error) },
                        ),
                    );
                }
            });

            writeStream.on("error", (error) => {
                reject(
                    new MCPError(
                        ErrorCode.FILE_WRITE_ERROR,
                        `流式复制写入失败: ${destPath}`,
                        { path: destPath, error: String(error) },
                    ),
                );
            });

            writeStream.on("finish", () => {
                this.logger.debug("流式复制完成", {
                    source: sourcePath,
                    destination: destPath,
                });
                resolve();
            });

            // 使用 pipe 进行流式复制
            readStream.pipe(writeStream);
        });
    }

    /**
     * 计算文件的行数
     *
     * 使用流式读取计算大文件的行数，不需要将整个文件加载到内存
     *
     * @param filePath - 文件路径（相对于工作空间）
     * @returns 文件行数
     */
    async countLines(filePath: string): Promise<number> {
        const fullPath = this.getFullPath(filePath);

        return new Promise((resolve, reject) => {
            let lineCount = 0;
            let lastChar = "";

            const stream = fs.createReadStream(fullPath, {
                encoding: "utf-8",
            });

            stream.on("data", (chunk: string | Buffer) => {
                const chunkStr =
                    typeof chunk === "string" ? chunk : chunk.toString("utf-8");

                for (const char of chunkStr) {
                    if (char === "\n") {
                        lineCount++;
                    }
                    lastChar = char;
                }
            });

            stream.on("end", () => {
                // 如果文件不以换行符结尾，最后一行也要计数
                if (lastChar !== "" && lastChar !== "\n") {
                    lineCount++;
                }
                this.logger.debug("行数统计完成", {
                    filePath,
                    lineCount,
                });
                resolve(lineCount);
            });

            stream.on("error", (error) => {
                if ((error as NodeJS.ErrnoException).code === "ENOENT") {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_NOT_FOUND,
                            `文件未找到: ${filePath}`,
                            { path: filePath },
                        ),
                    );
                } else {
                    reject(
                        new MCPError(
                            ErrorCode.FILE_READ_ERROR,
                            `统计行数失败: ${filePath}`,
                            { path: filePath, error: String(error) },
                        ),
                    );
                }
            });
        });
    }
}

/**
 * 创建流式操作管理器实例
 *
 * @param workspacePath - 工作空间根目录路径
 * @param logger - 日志记录器（可选）
 * @returns 流式操作管理器实例
 */
export function createStreamOperationManager(
    workspacePath: string,
    logger?: ILogger,
): StreamOperationManager {
    return new StreamOperationManager(workspacePath, logger);
}
