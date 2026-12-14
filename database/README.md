# 后台数据库接入

React 与 [Vue 模板](https://github.com/npora/admin-template/tree/main/database) 使用相同的 MySQL 表结构与权限码。两个前端接入同一套后端时，只需初始化一次数据库。

- **空库** 按 [MySQL 初始化说明](mysql/README.md) 导入用户、部门、角色、菜单与按钮、字典及关联表，再由后端创建管理员。基础脚本不包含账号或默认密码。
- **已有数据库** 先核对现有表结构和迁移记录，只执行尚未应用的脚本。1.1.0 的页面缓存、表单保护和版本检查均由前端实现，无需新增数据表。
- **可选功能** 验证器、操作审计与会话管理需要配套的迁移和后端实现。当前端使用动态菜单时，后端应只下发已启用功能的菜单与权限。

[数据库指南](https://www.npora.live/database/) · [API 接入指南](https://www.npora.live/api-guide/) · [返回模板说明](../README.md)
