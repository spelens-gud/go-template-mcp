/**
 * index.ts 测试
 *
 * 测试服务器入口模块的导出
 */

import {
    VERSION,
    SERVER_NAME,
    PROTOCOL_VERSION,
    DEFAULT_SPECS_DIR,
} from "./index";

describe("index.ts", () => {
    describe("常量导出", () => {
        it("应该导出正确的版本号", () => {
            expect(VERSION).toBe("1.0.0");
        });

        it("应该导出正确的服务器名称", () => {
            expect(SERVER_NAME).toBe("kiro-spec-mcp-server");
        });

        it("应该导出正确的协议版本", () => {
            expect(PROTOCOL_VERSION).toBe("1.0.0");
        });

        it("应该导出正确的默认规范目录", () => {
            expect(DEFAULT_SPECS_DIR).toBe(".kiro/specs");
        });
    });
});
