/**
 * 文档缓存系统
 *
 * 提供内存缓存功能，优化文档读取性能
 * _需求: 3.1, 6.1, 9.1_
 */

import { getLogger, type ILogger } from "./logger";

/**
 * 缓存条目接口
 */
export interface CacheEntry<T> {
    /** 缓存的数据 */
    data: T;
    /** 创建时间戳 */
    createdAt: number;
    /** 最后访问时间戳 */
    lastAccessedAt: number;
    /** 访问次数 */
    accessCount: number;
    /** 数据大小（字节） */
    size: number;
}

/**
 * 缓存配置接口
 */
export interface CacheConfig {
    /** 最大缓存条目数 */
    maxEntries: number;
    /** 条目过期时间（毫秒） */
    ttl: number;
    /** 最大缓存大小（字节） */
    maxSize: number;
    /** 是否启用缓存 */
    enabled: boolean;
}

/**
 * 缓存统计信息接口
 */
export interface CacheStats {
    /** 缓存命中次数 */
    hits: number;
    /** 缓存未命中次数 */
    misses: number;
    /** 当前缓存条目数 */
    entries: number;
    /** 当前缓存大小（字节） */
    size: number;
    /** 命中率 */
    hitRate: number;
}

/**
 * 缓存接口
 */
export interface ICache<T> {
    /** 获取缓存条目 */
    get(key: string): T | undefined;
    /** 设置缓存条目 */
    set(key: string, value: T, size?: number): void;
    /** 检查缓存是否存在 */
    has(key: string): boolean;
    /** 删除缓存条目 */
    delete(key: string): boolean;
    /** 清空缓存 */
    clear(): void;
    /** 使指定键的缓存失效 */
    invalidate(key: string): boolean;
    /** 使匹配模式的缓存失效 */
    invalidatePattern(pattern: RegExp): number;
    /** 获取缓存统计信息 */
    getStats(): CacheStats;
}

/**
 * 默认缓存配置
 */
export const DEFAULT_CACHE_CONFIG: CacheConfig = {
    maxEntries: 100,
    ttl: 5 * 60 * 1000, // 5 分钟
    maxSize: 10 * 1024 * 1024, // 10 MB
    enabled: true,
};

/**
 * LRU 缓存实现
 *
 * 使用最近最少使用（LRU）策略管理缓存
 */
export class LRUCache<T> implements ICache<T> {
    private readonly cache: Map<string, CacheEntry<T>>;
    private readonly config: CacheConfig;
    private readonly logger: ILogger;
    private currentSize: number;
    private hits: number;
    private misses: number;

    /**
     * 创建 LRU 缓存
     *
     * @param config - 缓存配置（可选）
     * @param logger - 日志记录器（可选）
     */
    constructor(config?: Partial<CacheConfig>, logger?: ILogger) {
        this.config = { ...DEFAULT_CACHE_CONFIG, ...config };
        this.logger = logger ?? getLogger();
        this.cache = new Map();
        this.currentSize = 0;
        this.hits = 0;
        this.misses = 0;
    }

    /**
     * 获取缓存条目
     *
     * @param key - 缓存键
     * @returns 缓存的数据，如果不存在或已过期则返回 undefined
     */
    get(key: string): T | undefined {
        if (!this.config.enabled) {
            this.misses++;
            return undefined;
        }

        const entry = this.cache.get(key);

        if (!entry) {
            this.misses++;
            this.logger.debug("缓存未命中", { key, reason: "not_found" });
            return undefined;
        }

        // 检查是否过期
        const now = Date.now();
        if (now - entry.createdAt > this.config.ttl) {
            this.delete(key);
            this.misses++;
            this.logger.debug("缓存未命中", { key, reason: "expired" });
            return undefined;
        }

        // 更新访问信息
        entry.lastAccessedAt = now;
        entry.accessCount++;

        // 将条目移到最后（最近使用）
        this.cache.delete(key);
        this.cache.set(key, entry);

        this.hits++;
        this.logger.debug("缓存命中", {
            key,
            accessCount: entry.accessCount,
        });

        return entry.data;
    }

    /**
     * 设置缓存条目
     *
     * @param key - 缓存键
     * @param value - 要缓存的数据
     * @param size - 数据大小（字节），如果不提供则估算
     */
    set(key: string, value: T, size?: number): void {
        if (!this.config.enabled) {
            return;
        }

        const entrySize = size ?? this.estimateSize(value);

        // 如果单个条目超过最大缓存大小，不缓存
        if (entrySize > this.config.maxSize) {
            this.logger.warn("缓存条目过大，跳过缓存", {
                key,
                size: entrySize,
                maxSize: this.config.maxSize,
            });
            return;
        }

        // 如果键已存在，先删除旧条目
        if (this.cache.has(key)) {
            this.delete(key);
        }

        // 确保有足够空间
        this.ensureCapacity(entrySize);

        const now = Date.now();
        const entry: CacheEntry<T> = {
            data: value,
            createdAt: now,
            lastAccessedAt: now,
            accessCount: 1,
            size: entrySize,
        };

        this.cache.set(key, entry);
        this.currentSize += entrySize;

        this.logger.debug("缓存条目已设置", {
            key,
            size: entrySize,
            totalSize: this.currentSize,
            entries: this.cache.size,
        });
    }

    /**
     * 检查缓存是否存在
     *
     * @param key - 缓存键
     * @returns 缓存是否存在且未过期
     */
    has(key: string): boolean {
        if (!this.config.enabled) {
            return false;
        }

        const entry = this.cache.get(key);
        if (!entry) {
            return false;
        }

        // 检查是否过期
        const now = Date.now();
        if (now - entry.createdAt > this.config.ttl) {
            this.delete(key);
            return false;
        }

        return true;
    }

    /**
     * 删除缓存条目
     *
     * @param key - 缓存键
     * @returns 是否成功删除
     */
    delete(key: string): boolean {
        const entry = this.cache.get(key);
        if (!entry) {
            return false;
        }

        this.cache.delete(key);
        this.currentSize -= entry.size;

        this.logger.debug("缓存条目已删除", {
            key,
            size: entry.size,
            totalSize: this.currentSize,
        });

        return true;
    }

    /**
     * 清空缓存
     */
    clear(): void {
        const previousSize = this.cache.size;
        this.cache.clear();
        this.currentSize = 0;

        this.logger.info("缓存已清空", { previousEntries: previousSize });
    }

    /**
     * 使指定键的缓存失效
     *
     * @param key - 缓存键
     * @returns 是否成功使缓存失效
     */
    invalidate(key: string): boolean {
        return this.delete(key);
    }

    /**
     * 使匹配模式的缓存失效
     *
     * @param pattern - 正则表达式模式
     * @returns 失效的缓存条目数
     */
    invalidatePattern(pattern: RegExp): number {
        let count = 0;
        const keysToDelete: string[] = [];

        for (const key of this.cache.keys()) {
            if (pattern.test(key)) {
                keysToDelete.push(key);
            }
        }

        for (const key of keysToDelete) {
            if (this.delete(key)) {
                count++;
            }
        }

        this.logger.debug("批量缓存失效", {
            pattern: pattern.toString(),
            invalidatedCount: count,
        });

        return count;
    }

    /**
     * 获取缓存统计信息
     *
     * @returns 缓存统计信息
     */
    getStats(): CacheStats {
        const total = this.hits + this.misses;
        return {
            hits: this.hits,
            misses: this.misses,
            entries: this.cache.size,
            size: this.currentSize,
            hitRate: total > 0 ? this.hits / total : 0,
        };
    }

    /**
     * 重置统计信息
     */
    resetStats(): void {
        this.hits = 0;
        this.misses = 0;
    }

    /**
     * 确保有足够的缓存空间
     *
     * @param requiredSize - 需要的空间大小
     */
    private ensureCapacity(requiredSize: number): void {
        // 检查条目数限制
        while (this.cache.size >= this.config.maxEntries) {
            this.evictOldest();
        }

        // 检查大小限制
        while (
            this.currentSize + requiredSize > this.config.maxSize &&
            this.cache.size > 0
        ) {
            this.evictOldest();
        }
    }

    /**
     * 驱逐最旧的缓存条目（LRU 策略）
     */
    private evictOldest(): void {
        // Map 的第一个条目是最旧的（最少使用的）
        const firstKey = this.cache.keys().next().value;
        if (firstKey !== undefined) {
            this.logger.debug("驱逐缓存条目", { key: firstKey });
            this.delete(firstKey);
        }
    }

    /**
     * 估算数据大小
     *
     * @param value - 要估算的数据
     * @returns 估算的大小（字节）
     */
    private estimateSize(value: T): number {
        if (typeof value === "string") {
            return Buffer.byteLength(value, "utf-8");
        }
        // 对于其他类型，使用 JSON 序列化估算
        try {
            return Buffer.byteLength(JSON.stringify(value), "utf-8");
        } catch {
            // 如果无法序列化，返回默认大小
            return 1024;
        }
    }

    /**
     * 获取缓存配置
     *
     * @returns 当前缓存配置
     */
    getConfig(): CacheConfig {
        return { ...this.config };
    }

    /**
     * 更新缓存配置
     *
     * @param config - 新的配置（部分）
     */
    updateConfig(config: Partial<CacheConfig>): void {
        Object.assign(this.config, config);
        this.logger.info("缓存配置已更新", { config: this.config });
    }
}
