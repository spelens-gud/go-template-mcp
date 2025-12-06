/**
 * kebab-case 转换工具
 *
 * 将字符串转换为 kebab-case 格式
 */

/**
 * 将字符串转换为 kebab-case 格式
 *
 * @param input - 输入字符串
 * @returns kebab-case 格式的字符串
 *
 * @example
 * toKebabCase("User Authentication") // "user-authentication"
 * toKebabCase("userAuth") // "user-auth"
 * toKebabCase("user_auth") // "user-auth"
 */
export function toKebabCase(input: string): string {
    if (!input || typeof input !== "string") {
        return "";
    }

    return (
        input
            // 处理驼峰命名：在大写字母前插入连字符
            .replace(/([a-z])([A-Z])/g, "$1-$2")
            // 处理连续大写字母后跟小写字母
            .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
            // 将下划线和空格替换为连字符
            .replace(/[_\s]+/g, "-")
            // 移除非字母数字和连字符的字符
            .replace(/[^a-zA-Z0-9-]/g, "")
            // 移除连续的连字符
            .replace(/-+/g, "-")
            // 移除首尾的连字符
            .replace(/^-|-$/g, "")
            // 转换为小写
            .toLowerCase()
    );
}

/**
 * 验证字符串是否为有效的 kebab-case 格式
 *
 * @param input - 输入字符串
 * @returns 是否为有效的 kebab-case
 */
export function isValidKebabCase(input: string): boolean {
    if (!input || typeof input !== "string") {
        return false;
    }

    // kebab-case 只包含小写字母、数字和连字符
    // 不能以连字符开头或结尾
    // 不能有连续的连字符
    const kebabCaseRegex = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
    return kebabCaseRegex.test(input);
}
