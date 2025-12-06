/**
 * 日志记录器模块
 *
 * 提供统一的日志接口，支持不同级别的日志输出
 * _需求: 1.1_
 */

/**
 * 日志级别枚举
 */
export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
    SILENT = 4,
}

/**
 * 日志级别名称映射
 */
const LOG_LEVEL_NAMES: Record<LogLevel, string> = {
    [LogLevel.DEBUG]: "DEBUG",
    [LogLevel.INFO]: "INFO",
    [LogLevel.WARN]: "WARN",
    [LogLevel.ERROR]: "ERROR",
    [LogLevel.SILENT]: "SILENT",
};

/**
 * 日志上下文接口
 */
export interface LogContext {
    /** 操作名称 */
    operation?: string;
    /** 特性名称 */
    featureName?: string;
    /** 文档类型 */
    docType?: string;
    /** 文件路径 */
    filePath?: string;
    /** 工具名称 */
    toolName?: string;
    /** 额外数据 */
    [key: string]: unknown;
}

/**
 * 日志条目接口
 */
export interface LogEntry {
    /** 时间戳 */
    timestamp: Date;
    /** 日志级别 */
    level: LogLevel;
    /** 日志消息 */
    message: string;
    /** 上下文信息 */
    context?: LogContext;
    /** 错误对象 */
    error?: Error;
}

/**
 * 日志输出器接口
 */
export interface LogOutput {
    /** 写入日志条目 */
    write(entry: LogEntry): void;
}

/**
 * 日志记录器接口
 */
export interface ILogger {
    /** 调试级别日志 */
    debug(message: string, context?: LogContext): void;
    /** 信息级别日志 */
    info(message: string, context?: LogContext): void;
    /** 警告级别日志 */
    warn(message: string, context?: LogContext): void;
    /** 错误级别日志 */
    error(message: string, error?: Error, context?: LogContext): void;
    /** 设置日志级别 */
    setLevel(level: LogLevel): void;
    /** 获取当前日志级别 */
    getLevel(): LogLevel;
    /** 添加日志输出器 */
    addOutput(output: LogOutput): void;
    /** 移除日志输出器 */
    removeOutput(output: LogOutput): void;
}

/**
 * 控制台日志输出器
 *
 * 注意：所有日志都输出到 stderr，避免干扰 MCP 的 stdio 通信
 */
export class ConsoleOutput implements LogOutput {
    /**
     * 写入日志条目到 stderr
     */
    write(entry: LogEntry): void {
        const timestamp = entry.timestamp.toISOString();
        const levelName = LOG_LEVEL_NAMES[entry.level];
        const contextStr = entry.context
            ? ` ${JSON.stringify(entry.context)}`
            : "";
        const errorStr = entry.error ? ` Error: ${entry.error.message}` : "";

        const logMessage = `[${timestamp}] [${levelName}] ${entry.message}${contextStr}${errorStr}`;

        // 所有日志都输出到 stderr，避免干扰 MCP 的 JSON-RPC 通信（使用 stdout）
        process.stderr.write(logMessage + "\n");

        if (entry.level === LogLevel.ERROR && entry.error?.stack) {
            process.stderr.write(entry.error.stack + "\n");
        }
    }
}

/**
 * 日志记录器配置
 */
export interface LoggerConfig {
    /** 日志级别 */
    level?: LogLevel;
    /** 日志输出器列表 */
    outputs?: LogOutput[];
}

/**
 * 日志记录器实现
 */
export class Logger implements ILogger {
    private level: LogLevel;
    private outputs: LogOutput[];

    constructor(config: LoggerConfig = {}) {
        this.level = config.level ?? LogLevel.INFO;
        this.outputs = config.outputs ?? [new ConsoleOutput()];
    }

    /**
     * 记录调试级别日志
     */
    debug(message: string, context?: LogContext): void {
        this.log(LogLevel.DEBUG, message, context);
    }

    /**
     * 记录信息级别日志
     */
    info(message: string, context?: LogContext): void {
        this.log(LogLevel.INFO, message, context);
    }

    /**
     * 记录警告级别日志
     */
    warn(message: string, context?: LogContext): void {
        this.log(LogLevel.WARN, message, context);
    }

    /**
     * 记录错误级别日志
     */
    error(message: string, error?: Error, context?: LogContext): void {
        this.logError(LogLevel.ERROR, message, error, context);
    }

    /**
     * 设置日志级别
     */
    setLevel(level: LogLevel): void {
        this.level = level;
    }

    /**
     * 获取当前日志级别
     */
    getLevel(): LogLevel {
        return this.level;
    }

    /**
     * 添加日志输出器
     */
    addOutput(output: LogOutput): void {
        if (!this.outputs.includes(output)) {
            this.outputs.push(output);
        }
    }

    /**
     * 移除日志输出器
     */
    removeOutput(output: LogOutput): void {
        const index = this.outputs.indexOf(output);
        if (index !== -1) {
            this.outputs.splice(index, 1);
        }
    }

    /**
     * 内部日志方法
     */
    private log(level: LogLevel, message: string, context?: LogContext): void {
        if (level < this.level) {
            return;
        }

        const entry: LogEntry = {
            timestamp: new Date(),
            level,
            message,
            context,
        };

        this.writeToOutputs(entry);
    }

    /**
     * 内部错误日志方法
     */
    private logError(
        level: LogLevel,
        message: string,
        error?: Error,
        context?: LogContext,
    ): void {
        if (level < this.level) {
            return;
        }

        const entry: LogEntry = {
            timestamp: new Date(),
            level,
            message,
            context,
            error,
        };

        this.writeToOutputs(entry);
    }

    /**
     * 写入到所有输出器
     */
    private writeToOutputs(entry: LogEntry): void {
        for (const output of this.outputs) {
            try {
                output.write(entry);
            } catch {
                // 忽略输出器错误，避免日志系统崩溃
            }
        }
    }
}

/**
 * 从字符串解析日志级别
 */
export function parseLogLevel(levelStr: string): LogLevel {
    const normalized = levelStr.toUpperCase();
    switch (normalized) {
        case "DEBUG":
            return LogLevel.DEBUG;
        case "INFO":
            return LogLevel.INFO;
        case "WARN":
        case "WARNING":
            return LogLevel.WARN;
        case "ERROR":
            return LogLevel.ERROR;
        case "SILENT":
        case "NONE":
            return LogLevel.SILENT;
        default:
            return LogLevel.INFO;
    }
}

/**
 * 全局日志记录器实例
 */
let globalLogger: ILogger | null = null;

/**
 * 获取全局日志记录器
 */
export function getLogger(): ILogger {
    if (!globalLogger) {
        globalLogger = createLogger();
    }
    return globalLogger;
}

/**
 * 设置全局日志记录器
 */
export function setLogger(logger: ILogger): void {
    globalLogger = logger;
}

/**
 * 创建日志记录器
 */
export function createLogger(config: LoggerConfig = {}): ILogger {
    return new Logger(config);
}

/**
 * 从环境变量创建日志记录器
 */
export function createLoggerFromEnv(): ILogger {
    const levelStr = process.env.LOG_LEVEL || "info";
    const level = parseLogLevel(levelStr);
    return createLogger({ level });
}
