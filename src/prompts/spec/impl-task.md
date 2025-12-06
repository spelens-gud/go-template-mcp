---
id: impl-task
name: 实现任务
version: 1.0.0
description: 在规范工作流完成后实现任务
variables:
    taskFilePath:
        type: string
        required: true
        description: 任务文件路径
    taskDescription:
        type: string
        required: true
        description: 任务描述
    specBasePath:
        type: string
        required: true
        description: 规范目录基础路径
---

<user_input>
我刚刚完成了规范工作流，现在需要实现其中一个具体任务。

任务文件路径：{{taskFilePath}}
任务描述：{{taskDescription}}
规范基础路径：{{specBasePath}}

请帮我：

1. 审查规范文件夹中的 requirements.md 和 design.md 文档
2. 根据现有代码库模式和约定实现此任务
3. 确保代码质量，包括错误处理、性能和安全性
4. 为实现的代码添加全面的单元测试

让我们开始实现这个任务！
</user_input>
