# CLI 项目工程化结构规范

本规范定义了基于 Cobra 的 CLI 项目的标准工程化结构和开发规范。

## 核心原则

1. **使用 Cobra 框架** - 所有 CLI 项目必须使用 Cobra 作为命令行框架
2. **标准化初始化** - 必须使用 `cobra-cli init` 初始化项目
3. **命令管理规范** - 使用 `cobra-cli add` 添加命令，使用 `-p` 参数添加子命令
4. **逻辑分离** - 所有业务逻辑必须放在 `internal/` 目录中
5. **清晰的职责划分** - 每个 internal 子包有明确的职责边界

## 项目结构

### 标准目录结构

```
project-root/
├── cmd/                    # Cobra 命令定义（仅命令结构，不含业务逻辑）
│   ├── root.go            # 根命令
│   ├── command1.go        # 一级子命令
│   ├── command2.go        # 一级子命令
│   └── subcommand.go      # 二级子命令（使用 -p 参数添加）
├── internal/              # 内部实现（所有业务逻辑）
│   ├── runner/           # 命令执行器（cmd 的实际执行逻辑）
│   ├── config/           # 配置管理
│   ├── errors/           # 错误定义和处理
│   ├── parser/           # 解析器（文件、参数、数据等）
│   ├── generator/        # 生成器（代码、文件、模板等）
│   ├── version/          # 版本信息管理
│   ├── validator/        # 验证器（参数、配置、数据验证）
│   ├── template/         # 模板管理
│   ├── logger/           # 日志管理
│   ├── utils/            # 工具函数
│   └── models/           # 数据模型定义
├── pkg/                   # 可导出的公共库（可选）
├── api/                   # API 定义（如适用）
├── configs/               # 配置文件示例
├── scripts/               # 构建和部署脚本
├── docs/                  # 文档
├── main.go               # 程序入口
├── go.mod
├── go.sum
├── Makefile              # 构建任务
└── README.md
```

## 核心目录职责

### 1. cmd/ - 命令定义层

**职责：**
- 定义命令结构和参数
- 绑定 flags 和 arguments
- 调用 internal/runner 执行实际逻辑
- 不包含任何业务逻辑

**规范：**
```go
// cmd/generate.go
package cmd

import (
    "github.com/spf13/cobra"
    "project/internal/runner"
)

// generateCmd 代码生成命令.
var generateCmd = &cobra.Command{
    Use:   "generate",
    Short: "生成代码",
    Long:  `根据配置文件生成代码`,
    RunE: func(cmd *cobra.Command, args []string) error {
        // 仅获取参数，调用 runner 执行
        return runner.Generate(cmd.Context(), &runner.GenerateOptions{
            Output: outputDir,
            Config: configFile,
        })
    },
}

func init() {
    rootCmd.AddCommand(generateCmd)
    generateCmd.Flags().StringVarP(&outputDir, "output", "o", ".", "输出目录")
    generateCmd.Flags().StringVarP(&configFile, "config", "c", "", "配置文件")
}
```

**命令添加规则：**
```bash
# 初始化项目
cobra-cli init

# 添加一级命令
cobra-cli add generate
cobra-cli add config

# 添加二级命令（子命令）
cobra-cli add init -p configCmd
cobra-cli add validate -p configCmd

# 结果：
# - generate (一级命令)
# - config (一级命令)
#   - init (config 的子命令)
#   - validate (config 的子命令)
```

### 2. internal/runner/ - 命令执行器

**职责：**
- 实现 cmd 层调用的实际执行逻辑
- 协调其他 internal 包完成任务
- 处理命令执行流程
- 返回执行结果和错误

**规范：**
```go
// internal/runner/generate.go
package runner

import (
    "context"
    "project/internal/config"
    "project/internal/generator"
    "project/internal/parser"
    "project/internal/errors"
)

// GenerateOptions struct    生成选项.
type GenerateOptions struct {
    Output string
    Config string
}

// Generate function    执行代码生成.
func Generate(ctx context.Context, opts *GenerateOptions) error {
    // 1. 加载配置
    cfg, err := config.Load(opts.Config)
    if err != nil {
        return errors.Wrap(err, "加载配置失败")
    }

    // 2. 解析输入
    data, err := parser.Parse(cfg.Source)
    if err != nil {
        return errors.Wrap(err, "解析失败")
    }

    // 3. 生成代码
    if err := generator.Generate(data, opts.Output); err != nil {
        return errors.Wrap(err, "生成失败")
    }

    return nil
}
```

### 3. internal/config/ - 配置管理

**职责：**
- 配置文件加载和解析
- 配置验证
- 默认配置管理
- 环境变量处理

**规范：**
```go
// internal/config/config.go
package config

// Config struct    项目配置.
type Config struct {
    Source  string            `yaml:"source"`
    Output  string            `yaml:"output"`
    Options map[string]string `yaml:"options"`
}

// Load function    加载配置文件.
func Load(path string) (*Config, error) {
    // 实现配置加载逻辑
}

// Validate method    验证配置.
func (c *Config) Validate() error {
    // 实现配置验证逻辑
}

// Default function    返回默认配置.
func Default() *Config {
    return &Config{
        Output: "./output",
    }
}
```

### 4. internal/errors/ - 错误管理

**职责：**
- 定义项目特定错误类型
- 错误包装和上下文
- 错误码管理
- 用户友好的错误信息

**规范：**
```go
// internal/errors/errors.go
package errors

import (
    "fmt"
)

// ErrorCode type    错误码.
type ErrorCode int

const (
    // ErrCodeConfig 配置错误.
    ErrCodeConfig ErrorCode = 1000
    // ErrCodeParse 解析错误.
    ErrCodeParse ErrorCode = 2000
    // ErrCodeGenerate 生成错误.
    ErrCodeGenerate ErrorCode = 3000
)

// Error struct    项目错误.
type Error struct {
    Code    ErrorCode
    Message string
    Cause   error
}

// Error method    实现 error 接口.
func (e *Error) Error() string {
    if e.Cause != nil {
        return fmt.Sprintf("[%d] %s: %v", e.Code, e.Message, e.Cause)
    }
    return fmt.Sprintf("[%d] %s", e.Code, e.Message)
}

// Wrap function    包装错误.
func Wrap(err error, message string) error {
    return &Error{
        Message: message,
        Cause:   err,
    }
}

// New function    创建新错误.
func New(code ErrorCode, message string) error {
    return &Error{
        Code:    code,
        Message: message,
    }
}
```

### 5. internal/parser/ - 解析器

**职责：**
- 文件解析（JSON、YAML、XML 等）
- 数据结构解析
- 参数解析
- 语法分析

**规范：**
```go
// internal/parser/parser.go
package parser

// Parser interface    解析器接口.
type Parser interface {
    // Parse 解析输入.
    Parse(input string) (interface{}, error)
    // Validate 验证解析结果.
    Validate(data interface{}) error
}

// Parse function    解析文件.
func Parse(path string) (interface{}, error) {
    // 根据文件类型选择解析器
}
```

### 6. internal/generator/ - 生成器

**职责：**
- 代码生成
- 文件生成
- 模板渲染
- 输出管理

**规范：**
```go
// internal/generator/generator.go
package generator

// Generator interface    生成器接口.
type Generator interface {
    // Generate 生成输出.
    Generate(data interface{}, output string) error
}

// Generate function    生成代码.
func Generate(data interface{}, output string) error {
    // 实现生成逻辑
}
```

### 7. internal/version/ - 版本管理

**职责：**
- 版本信息定义
- 构建信息管理
- 版本比较和检查

**规范：**
```go
// internal/version/version.go
package version

import "fmt"

var (
    // Version 版本号（构建时注入）.
    Version = "dev"
    // GitCommit Git 提交哈希（构建时注入）.
    GitCommit = "unknown"
    // BuildTime 构建时间（构建时注入）.
    BuildTime = "unknown"
)

// Info struct    版本信息.
type Info struct {
    Version   string
    GitCommit string
    BuildTime string
}

// Get function    获取版本信息.
func Get() Info {
    return Info{
        Version:   Version,
        GitCommit: GitCommit,
        BuildTime: BuildTime,
    }
}

// String method    格式化版本信息.
func (i Info) String() string {
    return fmt.Sprintf("Version: %s\nGit Commit: %s\nBuild Time: %s",
        i.Version, i.GitCommit, i.BuildTime)
}
```

### 8. internal/validator/ - 验证器

**职责：**
- 参数验证
- 配置验证
- 数据验证
- 业务规则验证

**规范：**
```go
// internal/validator/validator.go
package validator

// Validator interface    验证器接口.
type Validator interface {
    // Validate 验证数据.
    Validate(data interface{}) error
}

// ValidateConfig function    验证配置.
func ValidateConfig(cfg interface{}) error {
    // 实现配置验证逻辑
}
```

### 9. internal/template/ - 模板管理

**职责：**
- 模板加载
- 模板渲染
- 模板函数注册
- 模板缓存

**规范：**
```go
// internal/template/template.go
package template

import "text/template"

// Manager struct    模板管理器.
type Manager struct {
    templates map[string]*template.Template
}

// Load method    加载模板.
func (m *Manager) Load(name, content string) error {
    // 实现模板加载逻辑
}

// Render method    渲染模板.
func (m *Manager) Render(name string, data interface{}) (string, error) {
    // 实现模板渲染逻辑
}
```

### 10. internal/logger/ - 日志管理

**职责：**
- 日志输出
- 日志级别管理
- 日志格式化
- 日志目标配置

**规范：**
```go
// internal/logger/logger.go
package logger

// Logger interface    日志接口.
type Logger interface {
    Debug(msg string, args ...interface{})
    Info(msg string, args ...interface{})
    Warn(msg string, args ...interface{})
    Error(msg string, args ...interface{})
}

// Default function    获取默认日志器.
func Default() Logger {
    // 返回默认日志实现
}
```

## 不同项目类型的结构调整

### Web API 项目

```
internal/
├── runner/
├── config/
├── errors/
├── server/          # HTTP 服务器
├── handler/         # HTTP 处理器
├── middleware/      # 中间件
├── router/          # 路由管理
├── service/         # 业务服务
├── repository/      # 数据访问
└── models/
```

### 数据处理项目

```
internal/
├── runner/
├── config/
├── errors/
├── processor/       # 数据处理器
├── transformer/     # 数据转换
├── loader/          # 数据加载
├── exporter/        # 数据导出
└── pipeline/        # 处理流水线
```

### 代码生成项目

```
internal/
├── runner/
├── config/
├── errors/
├── parser/          # 源码解析
├── analyzer/        # 代码分析
├── generator/       # 代码生成
├── template/        # 模板管理
├── formatter/       # 代码格式化
└── writer/          # 文件写入
```

### 数据库工具项目

```
internal/
├── runner/
├── config/
├── errors/
├── db/              # 数据库连接
├── schema/          # 模式管理
├── migration/       # 迁移管理
├── query/           # 查询构建
└── backup/          # 备份恢复
```

### DevOps 工具项目

```
internal/
├── runner/
├── config/
├── errors/
├── docker/          # Docker 操作
├── k8s/             # Kubernetes 操作
├── deploy/          # 部署管理
├── monitor/         # 监控
└── notify/          # 通知
```

## 开发流程

### 1. 初始化项目

```bash
# 创建项目目录
mkdir myproject && cd myproject

# 初始化 Go 模块
go mod init github.com/username/myproject

# 安装 cobra-cli
go install github.com/spf13/cobra-cli@latest

# 初始化 Cobra 项目
cobra-cli init

# 创建 internal 目录结构
mkdir -p internal/{runner,config,errors,parser,generator,version,validator,template,logger,utils,models}
```

### 2. 添加命令

```bash
# 添加一级命令
cobra-cli add generate
cobra-cli add config
cobra-cli add version

# 添加二级命令
cobra-cli add init -p configCmd
cobra-cli add validate -p configCmd
```

### 3. 实现业务逻辑

1. 在 `cmd/` 中定义命令结构和参数
2. 在 `internal/runner/` 中实现命令执行逻辑
3. 在其他 `internal/` 子包中实现具体功能
4. 在 `cmd/` 的 `RunE` 中调用 runner

### 4. 构建和测试

```bash
# 构建
go build -o myproject

# 测试
go test ./...

# 运行
./myproject --help
```

## 最佳实践

### 1. 命令设计

- 命令名称使用小写，多个单词用连字符分隔（如 `gen-code`）
- 提供清晰的 Short 和 Long 描述
- 合理使用 flags 和 arguments
- 提供默认值和验证

### 2. 错误处理

- 使用 `internal/errors` 包装所有错误
- 提供清晰的错误信息
- 区分用户错误和系统错误
- 在 cmd 层返回适当的退出码

### 3. 配置管理

- 支持配置文件、环境变量、命令行参数
- 优先级：命令行参数 > 环境变量 > 配置文件 > 默认值
- 提供配置验证
- 支持配置文件生成

### 4. 日志输出

- 使用统一的日志接口
- 区分不同日志级别
- 支持日志级别配置
- 避免在库代码中直接输出

### 5. 测试

- 为 internal 包编写单元测试
- 为 runner 编写集成测试
- 使用表驱动测试
- 模拟外部依赖

### 6. 文档

- 每个命令提供详细的帮助信息
- 在 README 中提供使用示例
- 为复杂功能提供文档
- 保持文档与代码同步

## Makefile 示例

```makefile
# 项目信息
PROJECT_NAME := myproject
VERSION := $(shell git describe --tags --always --dirty)
BUILD_TIME := $(shell date -u '+%Y-%m-%d_%H:%M:%S')
GIT_COMMIT := $(shell git rev-parse HEAD)

# 构建标志
LDFLAGS := -ldflags "-X 'internal/version.Version=$(VERSION)' \
                      -X 'internal/version.GitCommit=$(GIT_COMMIT)' \
                      -X 'internal/version.BuildTime=$(BUILD_TIME)'"

.PHONY: all build test clean install

all: test build

build:
	go build $(LDFLAGS) -o $(PROJECT_NAME) .

test:
	go test -v -race -cover ./...

clean:
	rm -f $(PROJECT_NAME)
	go clean

install:
	go install $(LDFLAGS) .

lint:
	golangci-lint run

fmt:
	go fmt ./...
	goimports -w .
```

## 版本注入

在构建时注入版本信息：

```bash
# 使用 Makefile
make build

# 或手动构建
go build -ldflags "\
  -X 'internal/version.Version=v1.0.0' \
  -X 'internal/version.GitCommit=$(git rev-parse HEAD)' \
  -X 'internal/version.BuildTime=$(date -u '+%Y-%m-%d_%H:%M:%S')'" \
  -o myproject .
```

## 质量检查清单

- [ ] 使用 `cobra-cli init` 初始化项目
- [ ] 使用 `cobra-cli add` 添加所有命令
- [ ] cmd 层不包含业务逻辑
- [ ] 所有业务逻辑在 internal 中
- [ ] runner 层协调各个 internal 包
- [ ] 错误使用 internal/errors 包装
- [ ] 配置管理完整（文件、环境变量、参数）
- [ ] 提供版本信息命令
- [ ] 所有导出符号有注释
- [ ] 编写了单元测试
- [ ] 提供了 Makefile
- [ ] README 包含使用说明
- [ ] 遵循 Go 代码规范

## 注意事项

1. **严格分离关注点** - cmd 只负责命令定义，runner 负责执行，其他包负责具体功能
2. **避免循环依赖** - internal 包之间应该有清晰的依赖关系
3. **使用接口** - 在 internal 包之间使用接口解耦
4. **错误处理** - 所有错误必须被正确处理和传递
5. **测试覆盖** - internal 包必须有充分的测试覆盖
6. **文档完整** - 命令帮助信息和代码注释必须完整
7. **灵活扩展** - 根据项目类型调整 internal 目录结构
8. **保持简洁** - 不需要的目录不要创建，按需添加
