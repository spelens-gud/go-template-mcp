/**
 * EARS 模式工具
 *
 * 提供 EARS 语法模式的识别和验证功能
 * _需求: 2.1, 2.2_
 */

import {
    EARSPattern,
    EARSValidationResult,
    ValidationError,
    ValidationWarning,
} from "../models/validation";

/**
 * EARS 模式关键词
 */
export const EARS_KEYWORDS = {
    WHEN: "WHEN",
    WHILE: "WHILE",
    WHERE: "WHERE",
    IF: "IF",
    THEN: "THEN",
    THE: "THE",
    SHALL: "SHALL",
} as const;

/**
 * EARS 模式正则表达式
 *
 * 用于匹配各种 EARS 模式的正则表达式
 */
export const EARS_PATTERNS = {
    /** Ubiquitous 模式: THE <system> SHALL <response> */
    UBIQUITOUS: /^THE\s+.+\s+SHALL\s+.+$/i,
    /** Event-driven 模式: WHEN <trigger>, THE <system> SHALL <response> */
    EVENT_DRIVEN: /^WHEN\s+.+\s+THEN\s+THE\s+.+\s+SHALL\s+.+$/i,
    /** State-driven 模式: WHILE <condition>, THE <system> SHALL <response> */
    STATE_DRIVEN: /^WHILE\s+.+\s+THE\s+.+\s+SHALL\s+.+$/i,
    /** Unwanted event 模式: IF <condition>, THEN THE <system> SHALL <response> */
    UNWANTED_EVENT: /^IF\s+.+\s+THEN\s+THE\s+.+\s+SHALL\s+.+$/i,
    /** Optional feature 模式: WHERE <option>, THE <system> SHALL <response> */
    OPTIONAL_FEATURE: /^WHERE\s+.+\s+THE\s+.+\s+SHALL\s+.+$/i,
} as const;

/**
 * EARS 验证错误码
 */
export const EARS_ERROR_CODES = {
    /** 无法识别的模式 */
    UNRECOGNIZED_PATTERN: "EARS_UNRECOGNIZED_PATTERN",
    /** 缺少 SHALL 关键词 */
    MISSING_SHALL: "EARS_MISSING_SHALL",
    /** 缺少 THE 关键词 */
    MISSING_THE: "EARS_MISSING_THE",
    /** Complex 模式子句顺序错误 */
    INVALID_CLAUSE_ORDER: "EARS_INVALID_CLAUSE_ORDER",
    /** 空语句 */
    EMPTY_STATEMENT: "EARS_EMPTY_STATEMENT",
} as const;

/**
 * 识别 EARS 模式
 *
 * @param statement - 验收标准语句
 * @returns EARS 模式类型
 */
export function identifyEARSPattern(statement: string): EARSPattern | null {
    const upperStatement = statement.toUpperCase();

    // Complex 模式：包含多个关键词
    const hasWhere = upperStatement.includes(EARS_KEYWORDS.WHERE);
    const hasWhile = upperStatement.includes(EARS_KEYWORDS.WHILE);
    const hasWhen = upperStatement.includes(EARS_KEYWORDS.WHEN);
    const hasIf = upperStatement.includes(EARS_KEYWORDS.IF);

    const keywordCount = [hasWhere, hasWhile, hasWhen || hasIf].filter(
        Boolean,
    ).length;

    if (keywordCount > 1) {
        return EARSPattern.Complex;
    }

    // 单一模式
    if (hasWhere) {
        return EARSPattern.OptionalFeature;
    }

    if (hasWhile) {
        return EARSPattern.StateDriven;
    }

    if (hasWhen) {
        return EARSPattern.EventDriven;
    }

    if (hasIf) {
        return EARSPattern.UnwantedEvent;
    }

    // Ubiquitous 模式：只有 THE ... SHALL
    if (
        upperStatement.includes(EARS_KEYWORDS.THE) &&
        upperStatement.includes(EARS_KEYWORDS.SHALL)
    ) {
        return EARSPattern.Ubiquitous;
    }

    return null;
}

/**
 * 验证 Complex 模式的子句顺序
 *
 * 正确顺序：WHERE → WHILE → WHEN/IF → THE → SHALL
 *
 * @param statement - 验收标准语句
 * @returns 是否符合正确顺序
 */
export function validateComplexClauseOrder(statement: string): boolean {
    const upperStatement = statement.toUpperCase();

    const positions = {
        where: upperStatement.indexOf(EARS_KEYWORDS.WHERE),
        while: upperStatement.indexOf(EARS_KEYWORDS.WHILE),
        when: upperStatement.indexOf(EARS_KEYWORDS.WHEN),
        if: upperStatement.indexOf(EARS_KEYWORDS.IF),
        the: upperStatement.indexOf(EARS_KEYWORDS.THE),
        shall: upperStatement.indexOf(EARS_KEYWORDS.SHALL),
    };

    // 获取存在的关键词位置，按正确顺序检查
    const orderedKeywords: { name: string; position: number }[] = [];

    if (positions.where !== -1) {
        orderedKeywords.push({ name: "WHERE", position: positions.where });
    }
    if (positions.while !== -1) {
        orderedKeywords.push({ name: "WHILE", position: positions.while });
    }
    // WHEN 和 IF 是互斥的，取存在的那个
    if (positions.when !== -1) {
        orderedKeywords.push({ name: "WHEN", position: positions.when });
    } else if (positions.if !== -1) {
        orderedKeywords.push({ name: "IF", position: positions.if });
    }
    if (positions.the !== -1) {
        orderedKeywords.push({ name: "THE", position: positions.the });
    }
    if (positions.shall !== -1) {
        orderedKeywords.push({ name: "SHALL", position: positions.shall });
    }

    // 检查是否按升序排列
    for (let i = 1; i < orderedKeywords.length; i++) {
        if (orderedKeywords[i].position < orderedKeywords[i - 1].position) {
            return false;
        }
    }

    return true;
}

/**
 * 获取 Complex 模式子句顺序错误详情
 *
 * @param statement - 验收标准语句
 * @returns 错误详情，如果顺序正确则返回 null
 */
export function getComplexClauseOrderError(statement: string): string | null {
    const upperStatement = statement.toUpperCase();

    const positions = {
        where: upperStatement.indexOf(EARS_KEYWORDS.WHERE),
        while: upperStatement.indexOf(EARS_KEYWORDS.WHILE),
        when: upperStatement.indexOf(EARS_KEYWORDS.WHEN),
        if: upperStatement.indexOf(EARS_KEYWORDS.IF),
        the: upperStatement.indexOf(EARS_KEYWORDS.THE),
        shall: upperStatement.indexOf(EARS_KEYWORDS.SHALL),
    };

    // 检查各个关键词的顺序
    const errors: string[] = [];

    // WHERE 应该在 WHILE 之前
    if (
        positions.where !== -1 &&
        positions.while !== -1 &&
        positions.where > positions.while
    ) {
        errors.push("WHERE 应该在 WHILE 之前");
    }

    // WHERE 应该在 WHEN/IF 之前
    if (positions.where !== -1) {
        if (positions.when !== -1 && positions.where > positions.when) {
            errors.push("WHERE 应该在 WHEN 之前");
        }
        if (positions.if !== -1 && positions.where > positions.if) {
            errors.push("WHERE 应该在 IF 之前");
        }
    }

    // WHILE 应该在 WHEN/IF 之前
    if (positions.while !== -1) {
        if (positions.when !== -1 && positions.while > positions.when) {
            errors.push("WHILE 应该在 WHEN 之前");
        }
        if (positions.if !== -1 && positions.while > positions.if) {
            errors.push("WHILE 应该在 IF 之前");
        }
    }

    // WHEN/IF 应该在 THE 之前
    if (positions.the !== -1) {
        if (positions.when !== -1 && positions.when > positions.the) {
            errors.push("WHEN 应该在 THE 之前");
        }
        if (positions.if !== -1 && positions.if > positions.the) {
            errors.push("IF 应该在 THE 之前");
        }
    }

    // THE 应该在 SHALL 之前
    if (
        positions.the !== -1 &&
        positions.shall !== -1 &&
        positions.the > positions.shall
    ) {
        errors.push("THE 应该在 SHALL 之前");
    }

    return errors.length > 0 ? errors.join("; ") : null;
}

/**
 * 验证 EARS 语法
 *
 * 完整验证一个验收标准语句是否符合 EARS 语法规则
 *
 * @param statement - 验收标准语句
 * @returns EARS 验证结果
 */
export function validateEARSSyntax(statement: string): EARSValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];
    const suggestions: string[] = [];

    // 检查空语句
    if (!statement || statement.trim().length === 0) {
        errors.push({
            code: EARS_ERROR_CODES.EMPTY_STATEMENT,
            message: "验收标准语句不能为空",
        });
        return {
            valid: false,
            errors,
            warnings,
            suggestions: ["请提供有效的验收标准语句"],
        };
    }

    const trimmedStatement = statement.trim();
    const upperStatement = trimmedStatement.toUpperCase();

    // 检查必需的关键词
    if (!upperStatement.includes(EARS_KEYWORDS.SHALL)) {
        errors.push({
            code: EARS_ERROR_CODES.MISSING_SHALL,
            message: "验收标准缺少 SHALL 关键词",
            context: trimmedStatement,
        });
        suggestions.push("EARS 语法要求使用 SHALL 表示系统行为");
    }

    if (!upperStatement.includes(EARS_KEYWORDS.THE)) {
        warnings.push({
            code: EARS_ERROR_CODES.MISSING_THE,
            message: "验收标准缺少 THE 关键词",
            suggestion: "建议使用 THE <system> SHALL 格式",
        });
    }

    // 识别模式
    const pattern = identifyEARSPattern(trimmedStatement);

    if (!pattern) {
        errors.push({
            code: EARS_ERROR_CODES.UNRECOGNIZED_PATTERN,
            message: "无法识别 EARS 模式",
            context: trimmedStatement,
        });
        suggestions.push(
            "请使用以下 EARS 模式之一:",
            "- Ubiquitous: THE <system> SHALL <response>",
            "- Event-driven: WHEN <trigger>, THE <system> SHALL <response>",
            "- State-driven: WHILE <condition>, THE <system> SHALL <response>",
            "- Unwanted event: IF <condition>, THEN THE <system> SHALL <response>",
            "- Optional feature: WHERE <option>, THE <system> SHALL <response>",
            "- Complex: [WHERE] [WHILE] [WHEN/IF] THE <system> SHALL <response>",
        );
    }

    // 如果是 Complex 模式，验证子句顺序
    if (pattern === EARSPattern.Complex) {
        if (!validateComplexClauseOrder(trimmedStatement)) {
            const orderError = getComplexClauseOrderError(trimmedStatement);
            errors.push({
                code: EARS_ERROR_CODES.INVALID_CLAUSE_ORDER,
                message: `Complex 模式子句顺序错误: ${orderError}`,
                context: trimmedStatement,
            });
            suggestions.push(
                "Complex 模式的正确子句顺序: WHERE → WHILE → WHEN/IF → THE → SHALL",
            );
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings,
        suggestions: suggestions.length > 0 ? suggestions : undefined,
        pattern: pattern ?? undefined,
    };
}

/**
 * 获取 EARS 模式的描述
 *
 * @param pattern - EARS 模式
 * @returns 模式描述
 */
export function getEARSPatternDescription(pattern: EARSPattern): string {
    switch (pattern) {
        case EARSPattern.Ubiquitous:
            return "Ubiquitous (普遍模式): THE <system> SHALL <response>";
        case EARSPattern.EventDriven:
            return "Event-driven (事件驱动模式): WHEN <trigger>, THE <system> SHALL <response>";
        case EARSPattern.StateDriven:
            return "State-driven (状态驱动模式): WHILE <condition>, THE <system> SHALL <response>";
        case EARSPattern.UnwantedEvent:
            return "Unwanted event (异常事件模式): IF <condition>, THEN THE <system> SHALL <response>";
        case EARSPattern.OptionalFeature:
            return "Optional feature (可选特性模式): WHERE <option>, THE <system> SHALL <response>";
        case EARSPattern.Complex:
            return "Complex (复合模式): [WHERE] [WHILE] [WHEN/IF] THE <system> SHALL <response>";
        default:
            return "未知模式";
    }
}

/**
 * 格式化 EARS 语句
 *
 * 将语句格式化为标准的 EARS 格式
 *
 * @param statement - 原始语句
 * @returns 格式化后的语句
 */
export function formatEARSStatement(statement: string): string {
    // 标准化关键词大小写
    let formatted = statement;

    // 将 EARS 关键词转换为大写
    const keywords = ["WHEN", "WHILE", "WHERE", "IF", "THEN", "THE", "SHALL"];
    for (const keyword of keywords) {
        const regex = new RegExp(`\\b${keyword}\\b`, "gi");
        formatted = formatted.replace(regex, keyword);
    }

    return formatted;
}
