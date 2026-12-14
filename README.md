# Npora Admin · React

Npora Admin React 是面向自有 API 的纯净后台前端模板，适合在现有业务系统上继续开发。它提供可扩展的后台框架和常用管理模块，不包含线上演示专用 API、示例数据或 Cloudflare 部署资源。后端接口、数据库和鉴权由使用方维护。

模板采用 React、TypeScript、TSX、Vite 和 Ant Design，使用 `@npora/request` 统一处理 HTTP 请求。核心能力包括登录与会话、动态菜单和菜单搜索、按钮权限、工作台、用户/部门/角色/菜单/字典管理、操作审计、个人中心、国际化、主题和时区偏好，以及 PWA 更新提示与 gzip 构建产物。

React 与 [Vue 模板](https://github.com/npora/admin-template)共享 API 契约、会话与权限语义、动态菜单组件标识和 MySQL 数据库脚本，页面与功能覆盖保持一致。Vue 版使用 Vue 3、TypeScript、Element Plus、Pinia；React 版使用 React、TSX、Ant Design。两者的技术栈不同，控件外观和操作细节按各自组件库实现。本仓库面向希望采用 React 技术栈的团队，提供独立开发和构建的前端源码；线上演示与模板交付物分开维护。

当前模板版本与 Vue 模板、生成器统一为 1.0.27。本仓库是公开 GitHub 源码仓库，通过 GitHub Release 发布，不单独发布 npm 包。

[![React 操作演示 GIF：从登录进入工作台，再打开用户管理](docs/showcase/overview.gif)](https://react.npora.live/)

[Npora 官网](https://www.npora.live/) · [React 在线演示](https://react.npora.live/) · [Vue 在线演示](https://vue.npora.live/) · [生成器](https://github.com/npora/create-admin)

GIF 使用隔离示例数据。React 线上演示使用独立的只读数据。演示账号和密码见登录页，登录与退出仍可正常体验。公开演示通过 [Npora Online](https://github.com/npora/online/tree/main/react) 构建和部署。

## 开始使用

需要 Node.js 22.18 或更新的 22.x，或 Node.js 24.11 及以上版本。建议使用 Node.js 24 LTS。

```sh
npm ci
npm run dev
```

开发服务器默认监听 `http://localhost:9000`，并将同源 `/api` 转发到 `.env.development` 中的后端。模板默认连接 `http://localhost:8080`，可修改 `.env.development` 中的 `VITE_API_URL` 接入其他后端。生产部署需要在同一域名下转发 `/api` 并将前端路由回退到 `index.html`。

页面以 Vue 的 `starter` 预设为参考。找回密码需要账号已绑定验证器。可通过 `VITE_PASSWORD_RESET_CONTACT` 显示管理员联系方式。

React 与 [Vue 模板](https://github.com/npora/admin-template) 共用后端接口。用户列表沿用 `system/user/index` 组件标识与 `system:user:list` 权限。当前仅在导航中展示已有 React 实现的页面。

```sh
npm run check:all
```

正式权限及字典模型见 [数据库初始化](database/README.md)和 [SQL 在线指南](https://www.npora.live/database/)，共享后端协议见 [接口契约](https://github.com/npora/admin-template/blob/main/docs/api.md)。Go 和 Node.js 后端示例的接入步骤与开发进度见 [API 接入指南](https://www.npora.live/api-guide/)。

模板只交付 React 前端、MySQL 初始化与迁移脚本及开发文档。在线演示、演示 API、隔离数据和 Cloudflare 部署由 [Npora Online](https://github.com/npora/online/tree/main/react) 管理。

可使用 [生成器](https://github.com/npora/create-admin)创建 Vue 或 React 纯净项目：运行命令后选择 React 即可，生成器不会询问包管理器、配置 API 地址或安装依赖。项目生成后，请按自己的环境安装依赖，并手动修改 `.env.development` 中的 `VITE_API_URL`；后端接口以[接口契约](https://github.com/npora/admin-template/blob/main/docs/api.md)为准。

## 源码目录

- `src/main.tsx` 是启动入口，`src/app/` 配置应用级 Provider。
- `src/router/` 管理路由入口、动态菜单和页面白名单。系统管理页面按 Vue 主模板的组件标识注册，例如 `system/user/index` 对应 `src/views/system/user/index.tsx`。
- `src/views/` 存放页面，`src/layout/` 存放后台框架，`src/components/` 存放跨页面组件。
- `src/api/`、`src/auth/` 分别维护接口请求、会话凭证和权限。中英文词条与公共 Sass 分别位于 `src/locales/` 和 `src/styles/`。

## 环境配置

- `VITE_API_PREFIX` 配置前端请求和开发代理共同使用的同源前缀，默认 `/api`。
- `VITE_TOKEN_STORAGE` 支持 `session`、`local` 和 `memory`。
- `VITE_AUTHENTICATOR_ENABLED` 控制验证器输入和状态的默认展示。
- `VITE_PASSWORD_RESET_CONTACT` 配置找回密码页的联系提示。

以下国际化变量可按项目需要显式覆盖。默认配置由应用提供。

- `VITE_I18N_ENABLED` 控制切换入口。关闭后固定使用默认语言。
- `VITE_I18N_DEFAULT_LOCALE` 和 `VITE_I18N_FALLBACK_LOCALE` 支持 `zh-CN`、`en-US`。
- `VITE_I18N_DETECT_BROWSER_LANGUAGE` 默认关闭，与 Vue 完整版一致。启用时，未手动选择语言的浏览器会按系统语言匹配。

## 构建产物

`npm run build` 使用 Vite 打包 React 应用。默认生成达到 10 KiB 且压缩后体积更小的静态资源的 `.gz` 副本，并保留原文件。设置 `VITE_BUILD_COMPRESS=false` 关闭预压缩。部署端需要按 `Accept-Encoding` 选择副本并返回相应的 `Content-Encoding`。

设置 `VITE_BUILD_ANALYZE=true` 可生成 `dist/bundle-report.json`，记录每个构建产物的原始、gzip、Brotli 字节数及 JS 分块的模块数量。

生产构建会生成 `sw.js` 用于检测新版本。检测到更新时，用户可以先保存编辑内容，再确认刷新。开发服务器不注册更新服务，更新服务不缓存业务接口。
