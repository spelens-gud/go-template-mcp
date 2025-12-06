/**
 * 内容生成器
 *
 * 生成规范文档的初始内容
 * _需求: 1.1, 1.2, 2.1, 2.2, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 5.5, 7.1, 7.2, 7.3, 8.1, 8.2, 8.3, 8.4, 8.5_
 */

import type {
    GlossaryEntry,
    TasksDocument,
    Task,
} from "../models/document-structure";
import {
    CORRECTNESS_PROPERTIES_DESCRIPTION,
    CHECKPOINT_TASK_TEXT,
} from "../models/document-structure";
import type {
    AcceptanceCriterion,
    CorrectnessProperty,
} from "../models/validation";

// ============================================================================
// 需求文档生成
// ============================================================================

/**
 * 生成需求文档模板
 *
 * 基于特性名称和用户想法生成初始需求文档
 *
 * @param featureName - 特性名称（kebab-case）
 * @param userIdea - 用户想法描述
 * @returns 需求文档 Markdown 内容
 */
export function generateRequirementsTemplate(
    featureName: string,
    userIdea: string,
): string {
    const displayName = kebabToDisplayName(featureName);
    const systemName = extractSystemName(userIdea) || displayName;

    const sections: string[] = [];

    // 标题
    sections.push("# 需求文档");
    sections.push("");

    // 简介
    sections.push("## 简介");
    sections.push("");
    sections.push(generateIntroduction(displayName, userIdea));
    sections.push("");

    // 术语表
    sections.push("## 术语表");
    sections.push("");
    const glossary = generateInitialGlossary(systemName, userIdea);
    for (const entry of glossary) {
        sections.push(`- **${entry.term}**: ${entry.definition}`);
    }
    sections.push("");

    // 需求
    sections.push("## 需求");
    sections.push("");
    const requirements = generateInitialRequirements(systemName, userIdea);
    sections.push(requirements);

    return sections.join("\n");
}

/**
 * 生成简介部分
 *
 * @param displayName - 显示名称
 * @param userIdea - 用户想法
 * @returns 简介文本
 */
function generateIntroduction(displayName: string, userIdea: string): string {
    return `${displayName} 是一个${userIdea}。本文档定义了该特性的需求规范，包括用户故事和验收标准。`;
}

/**
 * 生成初始术语表
 *
 * @param systemName - 系统名称
 * @param userIdea - 用户想法
 * @returns 术语表条目列表
 */
function generateInitialGlossary(
    systemName: string,
    userIdea: string,
): GlossaryEntry[] {
    const glossary: GlossaryEntry[] = [
        {
            term: systemName,
            definition: `实现${userIdea}的系统组件`,
        },
    ];

    // 从用户想法中提取可能的术语
    const technicalTerms = extractTechnicalTerms(userIdea);
    for (const term of technicalTerms) {
        if (term !== systemName) {
            glossary.push({
                term,
                definition: `[待定义] ${term}的具体含义`,
            });
        }
    }

    return glossary;
}

/**
 * 生成初始需求
 *
 * 基于用户想法生成符合 EARS 语法的初始需求
 *
 * @param systemName - 系统名称
 * @param userIdea - 用户想法
 * @returns 需求 Markdown 内容
 */
function generateInitialRequirements(
    systemName: string,
    userIdea: string,
): string {
    const sections: string[] = [];

    // 生成第一个需求：核心功能
    sections.push("### 需求 1");
    sections.push("");
    sections.push(
        `**用户故事:** 作为用户，我希望能够使用${userIdea}，以便提高工作效率。`,
    );
    sections.push("");
    sections.push("#### 验收标准");
    sections.push("");
    sections.push(
        `1. WHEN 用户启动${systemName} THEN ${systemName}应当初始化并准备就绪`,
    );
    sections.push(
        `2. WHEN 用户执行核心操作 THEN ${systemName}应当正确处理并返回结果`,
    );
    sections.push(
        `3. IF 操作过程中发生错误 THEN ${systemName}应当返回明确的错误信息`,
    );
    sections.push("");

    // 生成第二个需求：配置管理
    sections.push("### 需求 2");
    sections.push("");
    sections.push(
        `**用户故事:** 作为用户，我希望能够配置${systemName}，以便满足不同的使用场景。`,
    );
    sections.push("");
    sections.push("#### 验收标准");
    sections.push("");
    sections.push(
        `1. WHEN 用户提供配置参数 THEN ${systemName}应当按照配置执行`,
    );
    sections.push(
        `2. WHEN 配置参数无效 THEN ${systemName}应当返回验证错误信息`,
    );
    sections.push(
        `3. WHERE 用户未提供配置 THE ${systemName} SHALL 使用默认配置`,
    );

    return sections.join("\n");
}

// ============================================================================
// 辅助函数
// ============================================================================

/**
 * 将 kebab-case 转换为显示名称
 *
 * @param kebabCase - kebab-case 字符串
 * @returns 显示名称
 */
function kebabToDisplayName(kebabCase: string): string {
    return kebabCase
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

/**
 * 从用户想法中提取系统名称
 *
 * @param userIdea - 用户想法
 * @returns 系统名称或 null
 */
function extractSystemName(userIdea: string): string | null {
    // 尝试从用户想法中提取主要名词作为系统名称
    const patterns = [
        /实现(.+?)的/,
        /创建(.+?)系统/,
        /开发(.+?)服务/,
        /构建(.+?)组件/,
        /(.+?)功能/,
        /(.+?)模块/,
    ];

    for (const pattern of patterns) {
        const match = userIdea.match(pattern);
        if (match && match[1]) {
            return match[1].trim();
        }
    }

    return null;
}

/**
 * 从文本中提取技术术语
 *
 * @param text - 文本内容
 * @returns 技术术语列表
 */
function extractTechnicalTerms(text: string): string[] {
    const terms: string[] = [];

    // 匹配英文技术术语
    const englishTerms = text.match(/[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*/g);
    if (englishTerms) {
        terms.push(...englishTerms);
    }

    // 匹配中文技术术语（带有"系统"、"服务"、"模块"等后缀）
    const chineseTerms = text.match(
        /[\u4e00-\u9fa5]+(?:系统|服务|模块|组件|接口|协议)/g,
    );
    if (chineseTerms) {
        terms.push(...chineseTerms);
    }

    // 去重
    return [...new Set(terms)];
}

// ============================================================================
// 设计文档生成
// ============================================================================

/**
 * 生成设计文档模板
 *
 * 基于特性名称和需求内容生成设计文档模板
 *
 * @param featureName - 特性名称（kebab-case）
 * @param _requirements - 需求文档内容（用于提取信息）
 * @returns 设计文档 Markdown 内容
 */
export function generateDesignTemplate(
    featureName: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _requirements?: string,
): string {
    const displayName = kebabToDisplayName(featureName);

    const sections: string[] = [];

    // 标题
    sections.push("# 设计文档");
    sections.push("");

    // 概述
    sections.push("## 概述");
    sections.push("");
    sections.push(generateDesignOverview(displayName));
    sections.push("");

    // 架构
    sections.push("## 架构");
    sections.push("");
    sections.push(generateArchitectureSection(displayName));
    sections.push("");

    // 组件和接口
    sections.push("## 组件和接口");
    sections.push("");
    sections.push(generateComponentsSection(displayName));
    sections.push("");

    // 数据模型
    sections.push("## 数据模型");
    sections.push("");
    sections.push(generateDataModelsSection());
    sections.push("");

    // 正确性属性
    sections.push("## 正确性属性");
    sections.push("");
    sections.push(CORRECTNESS_PROPERTIES_DESCRIPTION);
    sections.push("");
    sections.push("[待根据验收标准生成正确性属性]");
    sections.push("");

    // 错误处理
    sections.push("## 错误处理");
    sections.push("");
    sections.push(generateErrorHandlingSection());
    sections.push("");

    // 测试策略
    sections.push("## 测试策略");
    sections.push("");
    sections.push(generateTestingStrategySection());

    return sections.join("\n");
}

/**
 * 生成设计概述
 *
 * @param displayName - 显示名称
 * @returns 概述文本
 */
function generateDesignOverview(displayName: string): string {
    return `${displayName} 的技术设计文档。本文档描述了系统的架构、组件、数据模型和测试策略。`;
}

/**
 * 生成架构章节
 *
 * @param displayName - 显示名称
 * @returns 架构章节内容
 */
function generateArchitectureSection(displayName: string): string {
    const lines: string[] = [];

    lines.push("### 系统架构图");
    lines.push("");
    lines.push("```mermaid");
    lines.push("graph TD");
    lines.push(`    A[用户] --> B[${displayName}]`);
    lines.push("    B --> C[核心逻辑]");
    lines.push("    C --> D[数据存储]");
    lines.push("```");
    lines.push("");
    lines.push("### 分层架构");
    lines.push("");
    lines.push("1. **接口层**: 处理用户输入和输出");
    lines.push("2. **业务逻辑层**: 实现核心功能");
    lines.push("3. **数据层**: 管理数据存储和访问");

    return lines.join("\n");
}

/**
 * 生成组件和接口章节
 *
 * @param displayName - 显示名称
 * @returns 组件章节内容
 */
function generateComponentsSection(displayName: string): string {
    const lines: string[] = [];

    lines.push(`### 1. ${displayName} 核心组件`);
    lines.push("");
    lines.push("**职责**: 实现核心业务逻辑");
    lines.push("");
    lines.push("```typescript");
    lines.push("interface CoreComponent {");
    lines.push("    // 初始化组件");
    lines.push("    initialize(): Promise<void>;");
    lines.push("    // 执行核心操作");
    lines.push("    execute(input: Input): Promise<Output>;");
    lines.push("}");
    lines.push("```");

    return lines.join("\n");
}

/**
 * 生成数据模型章节
 *
 * @returns 数据模型章节内容
 */
function generateDataModelsSection(): string {
    const lines: string[] = [];

    lines.push("### 输入模型");
    lines.push("");
    lines.push("```typescript");
    lines.push("interface Input {");
    lines.push("    // 输入参数");
    lines.push("    param: string;");
    lines.push("}");
    lines.push("```");
    lines.push("");
    lines.push("### 输出模型");
    lines.push("");
    lines.push("```typescript");
    lines.push("interface Output {");
    lines.push("    // 输出结果");
    lines.push("    result: string;");
    lines.push("    // 是否成功");
    lines.push("    success: boolean;");
    lines.push("}");
    lines.push("```");

    return lines.join("\n");
}

/**
 * 生成错误处理章节
 *
 * @returns 错误处理章节内容
 */
function generateErrorHandlingSection(): string {
    const lines: string[] = [];

    lines.push("### 错误类型");
    lines.push("");
    lines.push("1. **输入验证错误**: 参数格式或值无效");
    lines.push("2. **业务逻辑错误**: 操作执行失败");
    lines.push("3. **系统错误**: 内部异常");
    lines.push("");
    lines.push("### 错误处理策略");
    lines.push("");
    lines.push("- 所有错误应当返回明确的错误信息");
    lines.push("- 错误信息应当包含错误码和描述");
    lines.push("- 敏感信息不应当暴露在错误消息中");

    return lines.join("\n");
}

/**
 * 生成测试策略章节
 *
 * @returns 测试策略章节内容
 */
function generateTestingStrategySection(): string {
    const lines: string[] = [];

    lines.push("### 单元测试");
    lines.push("");
    lines.push("- 测试核心组件的各个方法");
    lines.push("- 测试边界条件和错误处理");
    lines.push("");
    lines.push("### 属性测试");
    lines.push("");
    lines.push(
        "使用 `fast-check` 库进行基于属性的测试，每个测试运行至少 100 次迭代。",
    );
    lines.push("");
    lines.push("[待根据正确性属性生成属性测试]");
    lines.push("");
    lines.push("### 集成测试");
    lines.push("");
    lines.push("- 测试完整的工作流程");
    lines.push("- 测试组件之间的交互");

    return lines.join("\n");
}

// ============================================================================
// 正确性属性生成
// ============================================================================

/**
 * 可测试性分析结果
 */
export interface TestabilityAnalysis {
    /** 标准 ID */
    criterionId: string;
    /** 标准陈述 */
    statement: string;
    /** 是否可测试 */
    testable: boolean;
    /** 测试类型：property（属性测试）、example（示例测试）、edge-case（边界情况） */
    testType?: "property" | "example" | "edge-case";
    /** 分析说明 */
    reasoning: string;
}

/**
 * 分析验收标准的可测试性
 *
 * 分析每个验收标准是否适合自动化测试
 *
 * @param criteria - 验收标准列表
 * @returns 可测试性分析结果列表
 */
export function analyzeTestability(
    criteria: AcceptanceCriterion[],
): TestabilityAnalysis[] {
    return criteria.map((criterion) => {
        const analysis = analyzeSingleCriterion(criterion);
        return {
            criterionId: criterion.id,
            statement: criterion.statement,
            ...analysis,
        };
    });
}

/**
 * 分析单个验收标准的可测试性
 *
 * @param criterion - 验收标准
 * @returns 可测试性分析
 */
function analyzeSingleCriterion(criterion: AcceptanceCriterion): {
    testable: boolean;
    testType?: "property" | "example" | "edge-case";
    reasoning: string;
} {
    const statement = criterion.statement.toLowerCase();

    // 检查是否涉及 UI 外观（不可测试）
    if (
        statement.includes("外观") ||
        statement.includes("美观") ||
        statement.includes("视觉") ||
        statement.includes("用户体验")
    ) {
        return {
            testable: false,
            reasoning: "涉及 UI 外观或用户体验，不适合自动化测试",
        };
    }

    // 检查是否涉及性能（通常不适合单元测试）
    if (
        statement.includes("快速") ||
        statement.includes("性能") ||
        statement.includes("响应时间")
    ) {
        return {
            testable: false,
            reasoning: "涉及性能要求，需要专门的性能测试",
        };
    }

    // 检查是否涉及组织结构（不可测试）
    if (
        statement.includes("分离") ||
        statement.includes("解耦") ||
        statement.includes("模块化")
    ) {
        return {
            testable: false,
            reasoning: "涉及代码组织结构，不是功能性需求",
        };
    }

    // 检查是否是边界情况
    if (
        statement.includes("空") ||
        statement.includes("无效") ||
        statement.includes("错误") ||
        statement.includes("异常")
    ) {
        return {
            testable: true,
            testType: "edge-case",
            reasoning: "边界情况或错误处理，适合属性测试覆盖",
        };
    }

    // 检查是否涉及往返一致性（解析/序列化）
    if (
        statement.includes("解析") ||
        statement.includes("序列化") ||
        statement.includes("转换") ||
        statement.includes("格式化")
    ) {
        return {
            testable: true,
            testType: "property",
            reasoning: "涉及数据转换，适合往返一致性属性测试",
        };
    }

    // 检查是否是通用规则（适合属性测试）
    if (
        statement.includes("所有") ||
        statement.includes("每个") ||
        statement.includes("任何") ||
        statement.includes("应当")
    ) {
        return {
            testable: true,
            testType: "property",
            reasoning: "通用规则，适合属性测试",
        };
    }

    // 默认为示例测试
    return {
        testable: true,
        testType: "example",
        reasoning: "具体场景，适合示例测试",
    };
}

/**
 * 生成正确性属性
 *
 * 基于验收标准生成正确性属性
 *
 * @param criteria - 验收标准列表
 * @returns 正确性属性列表
 */
export function generateCorrectnessProperties(
    criteria: AcceptanceCriterion[],
): CorrectnessProperty[] {
    const properties: CorrectnessProperty[] = [];
    const analyses = analyzeTestability(criteria);

    // 过滤出可测试的标准
    const testableCriteria = analyses.filter(
        (a) => a.testable && a.testType === "property",
    );

    // 合并相关的标准
    const mergedGroups = mergeRelatedCriteria(testableCriteria);

    let propertyId = 1;
    for (const group of mergedGroups) {
        const property = generatePropertyFromGroup(group, propertyId);
        properties.push(property);
        propertyId++;
    }

    return properties;
}

/**
 * 合并相关的验收标准
 *
 * @param analyses - 可测试性分析结果
 * @returns 合并后的标准组
 */
function mergeRelatedCriteria(
    analyses: TestabilityAnalysis[],
): TestabilityAnalysis[][] {
    // 简单实现：每个标准单独一组
    // 实际实现中可以根据语义相似性进行合并
    return analyses.map((a) => [a]);
}

/**
 * 从标准组生成正确性属性
 *
 * @param group - 标准组
 * @param id - 属性 ID
 * @returns 正确性属性
 */
function generatePropertyFromGroup(
    group: TestabilityAnalysis[],
    id: number,
): CorrectnessProperty {
    const mainCriterion = group[0];
    const requirementRefs = group.map((g) => g.criterionId);

    // 生成属性名称
    const name = generatePropertyName(mainCriterion.statement);

    // 生成通用量化语句
    const statement = generateUniversalStatement(mainCriterion.statement);

    return {
        id,
        name,
        statement,
        requirementRefs,
    };
}

/**
 * 生成属性名称
 *
 * @param statement - 验收标准陈述
 * @returns 属性名称
 */
function generatePropertyName(statement: string): string {
    // 提取关键动词和名词
    const keywords = extractKeywords(statement);
    if (keywords.length > 0) {
        return keywords.slice(0, 3).join("");
    }
    return "属性";
}

/**
 * 从文本中提取关键词
 *
 * @param text - 文本内容
 * @returns 关键词列表
 */
function extractKeywords(text: string): string[] {
    const keywords: string[] = [];

    // 匹配中文动词和名词
    const patterns = [
        /创建|读取|更新|删除|验证|生成|转换|解析|格式化/g,
        /文档|文件|数据|内容|结果|状态|配置/g,
    ];

    for (const pattern of patterns) {
        const matches = text.match(pattern);
        if (matches) {
            keywords.push(...matches);
        }
    }

    return [...new Set(keywords)];
}

/**
 * 生成通用量化语句
 *
 * 将验收标准转换为包含 "for all" 的通用量化语句
 *
 * @param statement - 验收标准陈述
 * @returns 通用量化语句
 */
function generateUniversalStatement(statement: string): string {
    // 提取核心操作和对象
    const operation = extractOperation(statement);
    const object = extractObject(statement);

    return `*对于任何*${object}，${operation}应当保持一致`;
}

/**
 * 从陈述中提取操作
 *
 * @param statement - 陈述
 * @returns 操作描述
 */
function extractOperation(statement: string): string {
    // 尝试提取 THEN 后面的内容
    const thenMatch = statement.match(/THEN\s+(.+?)(?:应当|SHALL)/i);
    if (thenMatch) {
        return thenMatch[1].trim();
    }

    // 尝试提取 SHALL 后面的内容
    const shallMatch = statement.match(/SHALL\s+(.+)/i);
    if (shallMatch) {
        return shallMatch[1].trim();
    }

    return "执行操作";
}

/**
 * 从陈述中提取对象
 *
 * @param statement - 陈述
 * @returns 对象描述
 */
function extractObject(statement: string): string {
    // 尝试提取 WHEN 后面的内容
    const whenMatch = statement.match(/WHEN\s+(.+?)\s+THEN/i);
    if (whenMatch) {
        return whenMatch[1].trim();
    }

    // 尝试提取 THE 后面的内容
    const theMatch = statement.match(/THE\s+(.+?)\s+(?:应当|SHALL)/i);
    if (theMatch) {
        return theMatch[1].trim();
    }

    return "输入";
}

/**
 * 生成正确性属性章节内容
 *
 * @param properties - 正确性属性列表
 * @returns Markdown 内容
 */
export function generateCorrectnessPropertiesSection(
    properties: CorrectnessProperty[],
): string {
    const lines: string[] = [];

    lines.push("## 正确性属性");
    lines.push("");
    lines.push(CORRECTNESS_PROPERTIES_DESCRIPTION);
    lines.push("");

    if (properties.length === 0) {
        lines.push("*没有可测试的正确性属性*");
        return lines.join("\n");
    }

    for (const property of properties) {
        lines.push(`### Property ${property.id}: ${property.name}`);
        lines.push("");
        lines.push(property.statement);
        lines.push("");
        lines.push(
            `**验证需求: Requirements ${property.requirementRefs.join(", ")}**`,
        );
        lines.push("");
    }

    return lines.join("\n");
}

/**
 * 生成不可测试标准说明
 *
 * @param analyses - 可测试性分析结果
 * @returns Markdown 内容
 */
export function generateUntestableSection(
    analyses: TestabilityAnalysis[],
): string {
    const untestable = analyses.filter((a) => !a.testable);

    if (untestable.length === 0) {
        return "";
    }

    const lines: string[] = [];
    lines.push("### 不可测试的标准");
    lines.push("");
    lines.push("以下验收标准不适用于自动化测试：");
    lines.push("");

    for (const analysis of untestable) {
        lines.push(`- **${analysis.criterionId}**: ${analysis.reasoning}`);
    }

    return lines.join("\n");
}

// ============================================================================
// 任务列表生成
// ============================================================================

/**
 * 任务生成选项
 */
export interface TaskGenerationOptions {
    /** 是否包含属性测试任务 */
    includePropertyTests?: boolean;
    /** 是否包含单元测试任务 */
    includeUnitTests?: boolean;
    /** 是否添加检查点 */
    includeCheckpoints?: boolean;
}

/**
 * 生成任务列表模板
 *
 * 基于设计文档生成任务列表
 *
 * @param featureName - 特性名称（kebab-case）
 * @param _design - 设计文档内容
 * @param options - 生成选项
 * @returns 任务列表 Markdown 内容
 */
export function generateTasksTemplate(
    featureName: string,
    _design: string,
    options: TaskGenerationOptions = {},
): string {
    const {
        includePropertyTests = true,
        includeUnitTests = true,
        includeCheckpoints = true,
    } = options;

    const displayName = kebabToDisplayName(featureName);

    const sections: string[] = [];

    // 标题
    sections.push("# 实现计划");
    sections.push("");

    // 生成任务
    let taskId = 1;

    // 任务 1: 项目初始化
    sections.push(
        generateTaskSection(taskId, "项目初始化", [
            {
                id: `${taskId}.1`,
                description: "创建项目目录结构",
                optional: false,
                requirementRefs: ["1.1"],
            },
            {
                id: `${taskId}.2`,
                description: "配置开发环境",
                optional: false,
                requirementRefs: ["1.1"],
            },
        ]),
    );
    taskId++;

    // 任务 2: 核心功能实现
    const coreSubtasks: SubtaskInput[] = [
        {
            id: `${taskId}.1`,
            description: `实现${displayName}核心逻辑`,
            optional: false,
            requirementRefs: ["1.1", "1.2"],
        },
        {
            id: `${taskId}.2`,
            description: "实现输入验证",
            optional: false,
            requirementRefs: ["1.3", "2.2"],
        },
    ];

    if (includePropertyTests) {
        coreSubtasks.push({
            id: `${taskId}.3`,
            description: "编写核心功能的属性测试",
            optional: true,
            requirementRefs: ["1.1"],
            propertyRef: 1,
        });
    }

    if (includeUnitTests) {
        coreSubtasks.push({
            id: `${taskId}.4`,
            description: "编写核心功能的单元测试",
            optional: true,
            requirementRefs: ["1.1", "1.2"],
        });
    }

    sections.push(generateTaskSection(taskId, "实现核心功能", coreSubtasks));
    taskId++;

    // 检查点
    if (includeCheckpoints) {
        sections.push(generateCheckpointTask(taskId));
        taskId++;
    }

    // 任务 3: 配置管理
    const configSubtasks: SubtaskInput[] = [
        {
            id: `${taskId}.1`,
            description: "实现配置加载",
            optional: false,
            requirementRefs: ["2.1"],
        },
        {
            id: `${taskId}.2`,
            description: "实现配置验证",
            optional: false,
            requirementRefs: ["2.2"],
        },
    ];

    if (includeUnitTests) {
        configSubtasks.push({
            id: `${taskId}.3`,
            description: "编写配置管理的单元测试",
            optional: true,
            requirementRefs: ["2.1", "2.2"],
        });
    }

    sections.push(generateTaskSection(taskId, "实现配置管理", configSubtasks));
    taskId++;

    // 任务 4: 错误处理
    sections.push(
        generateTaskSection(taskId, "完善错误处理", [
            {
                id: `${taskId}.1`,
                description: "定义错误类型",
                optional: false,
                requirementRefs: ["1.3"],
            },
            {
                id: `${taskId}.2`,
                description: "实现错误处理逻辑",
                optional: false,
                requirementRefs: ["1.3", "2.2"],
            },
        ]),
    );
    taskId++;

    // 最终检查点
    if (includeCheckpoints) {
        sections.push(generateCheckpointTask(taskId, "最终检查点"));
    }

    return sections.join("\n");
}

/**
 * 子任务输入
 */
interface SubtaskInput {
    /** 子任务 ID */
    id: string;
    /** 子任务描述 */
    description: string;
    /** 是否可选 */
    optional: boolean;
    /** 需求引用 */
    requirementRefs: string[];
    /** 属性引用（用于测试任务） */
    propertyRef?: number;
}

/**
 * 生成任务章节
 *
 * @param taskId - 任务 ID
 * @param taskDescription - 任务描述
 * @param subtasks - 子任务列表
 * @returns Markdown 内容
 */
function generateTaskSection(
    taskId: number,
    taskDescription: string,
    subtasks: SubtaskInput[],
): string {
    const lines: string[] = [];

    // 主任务
    lines.push(`- [ ] ${taskId}. ${taskDescription}`);

    // 子任务
    for (const subtask of subtasks) {
        const optionalMark = subtask.optional ? "*" : "";
        const checkbox = `- [ ]${optionalMark}`;

        lines.push(`${checkbox} ${subtask.id} ${subtask.description}`);

        // 添加详情
        const details: string[] = [];

        if (subtask.propertyRef) {
            details.push(`  - **Property ${subtask.propertyRef}**`);
        }

        details.push(`  - _需求: ${subtask.requirementRefs.join(", ")}_`);

        lines.push(details.join("\n"));
    }

    lines.push("");
    return lines.join("\n");
}

/**
 * 生成检查点任务
 *
 * @param taskId - 任务 ID
 * @param title - 检查点标题
 * @returns Markdown 内容
 */
function generateCheckpointTask(
    taskId: number,
    title: string = "检查点",
): string {
    const lines: string[] = [];

    lines.push(`- [ ] ${taskId}. ${title}`);
    lines.push(`  - ${CHECKPOINT_TASK_TEXT}`);
    lines.push("");

    return lines.join("\n");
}

/**
 * 生成任务列表文档结构
 *
 * @param tasks - 任务列表
 * @returns 任务列表文档
 */
export function generateTasksDocument(tasks: Task[]): TasksDocument {
    return { tasks };
}

/**
 * 将任务列表转换为 Markdown
 *
 * @param document - 任务列表文档
 * @returns Markdown 内容
 */
export function tasksDocumentToMarkdown(document: TasksDocument): string {
    const lines: string[] = [];

    lines.push("# 实现计划");
    lines.push("");

    for (const task of document.tasks) {
        // 主任务
        const taskCheckbox = task.completed ? "[x]" : "[ ]";
        const taskOptional = task.optional ? "*" : "";
        lines.push(
            `- ${taskCheckbox}${taskOptional} ${task.id}. ${task.description}`,
        );

        // 子任务
        for (const subtask of task.subtasks) {
            const subtaskCheckbox = subtask.completed ? "[x]" : "[ ]";
            const subtaskOptional = subtask.optional ? "*" : "";
            lines.push(
                `- ${subtaskCheckbox}${subtaskOptional} ${subtask.id} ${subtask.description}`,
            );

            // 属性引用
            if (subtask.propertyRefs && subtask.propertyRefs.length > 0) {
                for (const propRef of subtask.propertyRefs) {
                    lines.push(`  - **Property ${propRef}**`);
                }
            }

            // 需求引用
            if (subtask.requirementRefs.length > 0) {
                lines.push(`  - _需求: ${subtask.requirementRefs.join(", ")}_`);
            }
        }

        lines.push("");
    }

    return lines.join("\n");
}

/**
 * 生成术语表 Markdown
 *
 * @param glossary - 术语表条目列表
 * @returns Markdown 内容
 */
export function generateGlossaryMarkdown(glossary: GlossaryEntry[]): string {
    const lines: string[] = [];

    lines.push("## 术语表");
    lines.push("");

    for (const entry of glossary) {
        lines.push(`- **${entry.term}**: ${entry.definition}`);
    }

    return lines.join("\n");
}
