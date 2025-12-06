/**
 * 工具模块导出
 *
 * 导出所有 12 个 MCP 工具
 */

// create_spec 工具
export {
    CREATE_SPEC_NAME,
    CREATE_SPEC_DESCRIPTION,
    CREATE_SPEC_SCHEMA,
    validateCreateSpecArgs,
    executeCreateSpec,
} from "./create-spec";
export type { CreateSpecResult } from "./create-spec";

// read_requirements 工具
export {
    READ_REQUIREMENTS_NAME,
    READ_REQUIREMENTS_DESCRIPTION,
    READ_REQUIREMENTS_SCHEMA,
    validateReadRequirementsArgs,
    executeReadRequirements,
} from "./read-requirements";
export type { ReadRequirementsResult } from "./read-requirements";

// create_design 工具
export {
    CREATE_DESIGN_NAME,
    CREATE_DESIGN_DESCRIPTION,
    CREATE_DESIGN_SCHEMA,
    validateCreateDesignArgs,
    executeCreateDesign,
} from "./create-design";
export type { CreateDesignResult } from "./create-design";

// read_design 工具
export {
    READ_DESIGN_NAME,
    READ_DESIGN_DESCRIPTION,
    READ_DESIGN_SCHEMA,
    validateReadDesignArgs,
    executeReadDesign,
} from "./read-design";
export type { ReadDesignResult } from "./read-design";

// create_tasks 工具
export {
    CREATE_TASKS_NAME,
    CREATE_TASKS_DESCRIPTION,
    CREATE_TASKS_SCHEMA,
    validateCreateTasksArgs,
    executeCreateTasks,
} from "./create-tasks";
export type { CreateTasksResult } from "./create-tasks";

// read_tasks 工具
export {
    READ_TASKS_NAME,
    READ_TASKS_DESCRIPTION,
    READ_TASKS_SCHEMA,
    validateReadTasksArgs,
    executeReadTasks,
} from "./read-tasks";
export type { ReadTasksResult } from "./read-tasks";

// update_document 工具
export {
    UPDATE_DOCUMENT_NAME,
    UPDATE_DOCUMENT_DESCRIPTION,
    UPDATE_DOCUMENT_SCHEMA,
    validateUpdateDocumentArgs,
    executeUpdateDocument,
} from "./update-document";
export type { UpdateDocumentResult } from "./update-document";

// list_specs 工具
export {
    LIST_SPECS_NAME,
    LIST_SPECS_DESCRIPTION,
    LIST_SPECS_SCHEMA,
    executeListSpecs,
} from "./list-specs";
export type { ListSpecsResult } from "./list-specs";

// validate_spec 工具
export {
    VALIDATE_SPEC_NAME,
    VALIDATE_SPEC_DESCRIPTION,
    VALIDATE_SPEC_SCHEMA,
    validateValidateSpecArgs,
    executeValidateSpec,
} from "./validate-spec";
export type { ValidateSpecResult, ValidationSummary } from "./validate-spec";

// format_feature_name 工具
export {
    FORMAT_FEATURE_NAME_NAME,
    FORMAT_FEATURE_NAME_DESCRIPTION,
    FORMAT_FEATURE_NAME_SCHEMA,
    validateFormatFeatureNameArgs,
    executeFormatFeatureName,
} from "./format-feature-name";
export type { FormatFeatureNameResult } from "./format-feature-name";

// validate_ears 工具
export {
    VALIDATE_EARS_NAME,
    VALIDATE_EARS_DESCRIPTION,
    VALIDATE_EARS_SCHEMA,
    validateValidateEARSArgs,
    executeValidateEARS,
} from "./validate-ears";
export type { ValidateEARSResult } from "./validate-ears";

// validate_incose 工具
export {
    VALIDATE_INCOSE_NAME,
    VALIDATE_INCOSE_DESCRIPTION,
    VALIDATE_INCOSE_SCHEMA,
    validateValidateINCOSEArgs,
    executeValidateINCOSE,
} from "./validate-incose";
export type { ValidateINCOSEResult } from "./validate-incose";

// get_spec_prompt 工具
export {
    GET_SPEC_PROMPT_NAME,
    GET_SPEC_PROMPT_DESCRIPTION,
    GET_SPEC_PROMPT_SCHEMA,
    validateGetSpecPromptArgs,
    executeGetSpecPrompt,
} from "./get-spec-prompt";
export type { GetSpecPromptResult, GetSpecPromptArgs } from "./get-spec-prompt";

// get_task_prompt 工具
export {
    GET_TASK_PROMPT_NAME,
    GET_TASK_PROMPT_DESCRIPTION,
    GET_TASK_PROMPT_SCHEMA,
    validateGetTaskPromptArgs,
    executeGetTaskPrompt,
} from "./get-task-prompt";
export type { GetTaskPromptResult, GetTaskPromptArgs } from "./get-task-prompt";

/**
 * 所有工具名称列表
 */
export const ALL_TOOL_NAMES = [
    "create_spec",
    "read_requirements",
    "create_design",
    "read_design",
    "create_tasks",
    "read_tasks",
    "update_document",
    "list_specs",
    "validate_spec",
    "format_feature_name",
    "validate_ears",
    "validate_incose",
    "get_spec_prompt",
    "get_task_prompt",
] as const;

/**
 * 工具名称类型
 */
export type ToolName = (typeof ALL_TOOL_NAMES)[number];
