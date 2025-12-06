/**
 * 文档管理器
 *
 * 处理规范文档的创建、读取、更新操作
 * _需求: 1.1, 1.4, 3.1, 3.5, 4.1, 4.4, 6.1, 6.5, 7.1, 7.5, 9.1, 9.5, 10.1, 10.2, 10.3, 10.4, 10.5_
 */

import * as path from "path";
import type { IFileSystemOperator } from "./file-system";
import type {
    DocumentType,
    DocumentContent,
    DocumentResult,
    DocumentMetadata,
} from "../models/document";
import {
    fileNotFoundError,
    fileAlreadyExistsError,
    emptyContentError,
    invalidFeatureNameError,
} from "../models/errors";
import { toKebabCase, isValidKebabCase } from "../utils/kebab-case";
import { getLogger, type ILogger } from "./logger";

/**
 * 规范目录名称
 */
const SPECS_DIR = ".kiro/specs";

/**
 * 文档类型到文件名的映射
 */
const DOC_TYPE_TO_FILENAME: Record<DocumentType, string> = {
    requirements: "requirements.md",
    design: "design.md",
    tasks: "tasks.md",
};

/**
 * 文档管理器接口
 */
export interface IDocumentManager {
    /** 创建文档 */
    createDocument(
        featureName: string,
        docType: DocumentType,
        content: string,
    ): Promise<DocumentResult>;

    /** 读取文档 */
    readDocument(
        featureName: string,
        docType: DocumentType,
    ): Promise<DocumentContent>;

    /** 更新文档 */
    updateDocument(
        featureName: string,
        docType: DocumentType,
        content: string,
    ): Promise<DocumentResult>;

    /** 检查文档是否存在 */
    documentExists(
        featureName: string,
        docType: DocumentType,
    ): Promise<boolean>;

    /** 获取文档路径 */
    getDocumentPath(featureName: string, docType: DocumentType): string;

    /** 获取规范目录路径 */
    getSpecDirectory(featureName: string): string;
}

/**
 * 文档管理器
 *
 * 提供规范文档的创建、读取、更新功能
 */
export class DocumentManager implements IDocumentManager {
    private readonly fs: IFileSystemOperator;
    private readonly logger: ILogger;

    /**
     * 创建文档管理器
     *
     * @param fileSystem - 文件系统操作器
     * @param logger - 日志记录器（可选，默认使用全局日志记录器）
     */
    constructor(fileSystem: IFileSystemOperator, logger?: ILogger) {
        this.fs = fileSystem;
        this.logger = logger ?? getLogger();
    }

    // ========================================================================
    // 辅助方法
    // ========================================================================

    /**
     * 获取规范目录路径
     *
     * @param featureName - 特性名称
     * @returns 规范目录的相对路径
     */
    getSpecDirectory(featureName: string): string {
        const normalizedName = this.normalizeFeatureName(featureName);
        return path.join(SPECS_DIR, normalizedName);
    }

    /**
     * 获取文档路径
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @returns 文档的相对路径
     */
    getDocumentPath(featureName: string, docType: DocumentType): string {
        const specDir = this.getSpecDirectory(featureName);
        const filename = DOC_TYPE_TO_FILENAME[docType];
        return path.join(specDir, filename);
    }

    /**
     * 检查文档是否存在
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @returns 文档是否存在
     */
    async documentExists(
        featureName: string,
        docType: DocumentType,
    ): Promise<boolean> {
        const docPath = this.getDocumentPath(featureName, docType);
        return this.fs.fileExists(docPath);
    }

    /**
     * 规范化特性名称
     *
     * 将特性名称转换为 kebab-case 格式
     *
     * @param featureName - 原始特性名称
     * @returns 规范化后的特性名称
     */
    private normalizeFeatureName(featureName: string): string {
        if (!featureName || typeof featureName !== "string") {
            return "";
        }

        // 如果已经是有效的 kebab-case，直接返回
        if (isValidKebabCase(featureName)) {
            return featureName;
        }

        // 否则转换为 kebab-case
        return toKebabCase(featureName);
    }

    /**
     * 验证特性名称
     *
     * @param featureName - 特性名称
     * @throws MCPError 如果特性名称无效
     */
    private validateFeatureName(featureName: string): void {
        if (!featureName || typeof featureName !== "string") {
            throw invalidFeatureNameError(featureName || "(empty)");
        }

        const trimmed = featureName.trim();
        if (trimmed.length === 0) {
            throw invalidFeatureNameError("(empty)");
        }

        // 转换后检查是否有效
        const normalized = this.normalizeFeatureName(trimmed);
        if (!normalized || normalized.length === 0) {
            throw invalidFeatureNameError(featureName);
        }
    }

    /**
     * 验证文档内容
     *
     * @param content - 文档内容
     * @throws MCPError 如果内容为空
     */
    private validateContent(content: string): void {
        if (
            !content ||
            typeof content !== "string" ||
            content.trim().length === 0
        ) {
            throw emptyContentError();
        }
    }

    /**
     * 生成文档元数据
     *
     * @param content - 文档内容
     * @returns 文档元数据
     */
    private generateMetadata(content: string): DocumentMetadata {
        const lines = content.split("\n").length;
        const size = Buffer.byteLength(content, "utf-8");
        const isEmpty = content.trim().length === 0;

        return {
            size,
            lines,
            isEmpty,
        };
    }

    // ========================================================================
    // 文档创建
    // ========================================================================

    /**
     * 创建文档
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @param content - 文档内容
     * @returns 创建结果
     * @throws MCPError 如果创建失败
     */
    async createDocument(
        featureName: string,
        docType: DocumentType,
        content: string,
    ): Promise<DocumentResult> {
        this.logger.debug("开始创建文档", {
            operation: "createDocument",
            featureName,
            docType,
        });

        try {
            // 验证特性名称
            this.validateFeatureName(featureName);

            // 验证内容
            this.validateContent(content);

            // 获取文档路径
            const docPath = this.getDocumentPath(featureName, docType);

            // 检查文档是否已存在
            const exists = await this.fs.fileExists(docPath);
            if (exists) {
                this.logger.warn("文档已存在，创建失败", {
                    operation: "createDocument",
                    featureName,
                    docType,
                    filePath: docPath,
                });
                throw fileAlreadyExistsError(docPath);
            }

            // 创建规范目录
            const specDir = this.getSpecDirectory(featureName);
            await this.fs.createDirectory(specDir);

            // 写入文档内容
            await this.fs.writeFile(docPath, content);

            this.logger.info("文档创建成功", {
                operation: "createDocument",
                featureName,
                docType,
                filePath: docPath,
            });

            // 返回创建结果
            return {
                success: true,
                filePath: docPath,
                message: this.getCreateSuccessMessage(docType),
            };
        } catch (error) {
            this.logger.error(
                "文档创建失败",
                error instanceof Error ? error : new Error(String(error)),
                {
                    operation: "createDocument",
                    featureName,
                    docType,
                },
            );
            throw error;
        }
    }

    /**
     * 获取创建成功消息
     *
     * @param docType - 文档类型
     * @returns 成功消息
     */
    private getCreateSuccessMessage(docType: DocumentType): string {
        const messages: Record<DocumentType, string> = {
            requirements: "需求文档创建成功",
            design: "设计文档创建成功",
            tasks: "任务列表创建成功",
        };
        return messages[docType];
    }

    // ========================================================================
    // 文档读取
    // ========================================================================

    /**
     * 读取文档
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @returns 文档内容
     * @throws MCPError 如果读取失败
     */
    async readDocument(
        featureName: string,
        docType: DocumentType,
    ): Promise<DocumentContent> {
        this.logger.debug("开始读取文档", {
            operation: "readDocument",
            featureName,
            docType,
        });

        try {
            // 验证特性名称
            this.validateFeatureName(featureName);

            // 获取文档路径
            const docPath = this.getDocumentPath(featureName, docType);

            // 检查文档是否存在
            const exists = await this.fs.fileExists(docPath);
            if (!exists) {
                this.logger.warn("文档不存在，读取失败", {
                    operation: "readDocument",
                    featureName,
                    docType,
                    filePath: docPath,
                });
                throw fileNotFoundError(docPath);
            }

            // 读取文档内容
            const content = await this.fs.readFile(docPath);

            // 生成元数据
            const metadata = this.generateMetadata(content);

            this.logger.info("文档读取成功", {
                operation: "readDocument",
                featureName,
                docType,
                filePath: docPath,
                size: metadata.size,
                lines: metadata.lines,
            });

            // 返回文档内容
            return {
                filePath: docPath,
                content,
                type: docType,
                metadata,
            };
        } catch (error) {
            this.logger.error(
                "文档读取失败",
                error instanceof Error ? error : new Error(String(error)),
                {
                    operation: "readDocument",
                    featureName,
                    docType,
                },
            );
            throw error;
        }
    }

    // ========================================================================
    // 文档更新
    // ========================================================================

    /**
     * 更新文档
     *
     * @param featureName - 特性名称
     * @param docType - 文档类型
     * @param content - 新内容
     * @returns 更新结果
     * @throws MCPError 如果更新失败
     */
    async updateDocument(
        featureName: string,
        docType: DocumentType,
        content: string,
    ): Promise<DocumentResult> {
        this.logger.debug("开始更新文档", {
            operation: "updateDocument",
            featureName,
            docType,
        });

        try {
            // 验证特性名称
            this.validateFeatureName(featureName);

            // 验证内容非空
            this.validateContent(content);

            // 获取文档路径
            const docPath = this.getDocumentPath(featureName, docType);

            // 检查文档是否存在
            const exists = await this.fs.fileExists(docPath);
            if (!exists) {
                this.logger.warn("文档不存在，更新失败", {
                    operation: "updateDocument",
                    featureName,
                    docType,
                    filePath: docPath,
                });
                throw fileNotFoundError(docPath);
            }

            // 覆盖文档内容
            await this.fs.writeFile(docPath, content);

            this.logger.info("文档更新成功", {
                operation: "updateDocument",
                featureName,
                docType,
                filePath: docPath,
            });

            // 返回更新结果
            return {
                success: true,
                filePath: docPath,
                message: this.getUpdateSuccessMessage(docType),
            };
        } catch (error) {
            this.logger.error(
                "文档更新失败",
                error instanceof Error ? error : new Error(String(error)),
                {
                    operation: "updateDocument",
                    featureName,
                    docType,
                },
            );
            throw error;
        }
    }

    /**
     * 获取更新成功消息
     *
     * @param docType - 文档类型
     * @returns 成功消息
     */
    private getUpdateSuccessMessage(docType: DocumentType): string {
        const messages: Record<DocumentType, string> = {
            requirements: "需求文档更新成功",
            design: "设计文档更新成功",
            tasks: "任务列表更新成功",
        };
        return messages[docType];
    }
}

/**
 * 创建文档管理器实例
 *
 * @param fileSystem - 文件系统操作器
 * @param logger - 日志记录器（可选）
 * @returns 文档管理器实例
 */
export function createDocumentManager(
    fileSystem: IFileSystemOperator,
    logger?: ILogger,
): DocumentManager {
    return new DocumentManager(fileSystem, logger);
}
