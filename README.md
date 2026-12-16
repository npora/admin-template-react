# Npora Admin · React

Npora Admin React 是面向自有 API 的后台前端模板，使用 React、TypeScript、Vite 和 Ant Design，统一通过 `@npora/request` 调用后端。适合需要动态菜单、权限管理和多标签工作台的 React 项目。

**1.2.0** 更新了请求层，并支持限制页面缓存数量、离开编辑页面前确认，以及多个浏览器标签协同检查版本。查看[更新记录](CHANGELOG.md)。

[![React 操作演示 GIF：从登录进入工作台，再打开用户管理](docs/showcase/overview.gif)](https://react.npora.live/)

[Npora 官网](https://www.npora.live/) · [React 在线演示](https://react.npora.live/) · [Vue 在线演示](https://vue.npora.live/) · [生成器](https://github.com/npora/create-admin)

GIF 使用隔离示例数据。React 与 Vue 在线演示共用演示 API 和 D1 数据库，账号信息见登录页。请勿在演示站录入真实业务资料。演示服务由 [Npora Online](https://github.com/npora/online/tree/main/react) 维护。

## 模板能力

- **登录与账号** 支持会话管理、个人资料、密码修改和可选的动态验证码。
- **菜单与权限** 支持动态路由、菜单搜索、按钮权限和用户权限预览。后端负责鉴权。
- **系统管理** 提供用户、部门、角色、菜单、字典及操作审计页面。
- **工作台** 支持多标签、页面缓存、锁屏、主题、简体中文与英文切换和时区偏好。

React 与 [Vue 模板](https://github.com/npora/admin-template) 共用接口契约、权限码、动态菜单组件标识和 MySQL 脚本。React 使用 Ant Design 实现交互。模板提供前端源码和数据库脚本，登录及业务操作需要接入自己的后端。

## 开始使用

建议使用 Node.js 24 LTS。项目支持 Node.js 22.18 及以上的 22.x，或 24.11 及以上版本。

使用[生成器](https://github.com/npora/create-admin)创建指定版本的 React 项目。

```sh
npx @npora/create-admin@1.2.0 my-admin --framework react
cd my-admin
```

生成器仅创建项目。已克隆模板的用户可直接进入项目目录。自行选择包管理器安装依赖，以下以 npm 为例。

```sh
npm ci
npm run dev
```

浏览器打开 [本地开发站](http://localhost:9000)。开发服务器将同源 `/api` 请求转发至 `http://localhost:8080`，默认保留前缀。可在 `.env.development.local` 覆盖 `VITE_API_URL`。如果后端只提供 `/auth/login` 等路由，在同一文件设置 `VITE_API_STRIP_PREFIX=true`，修改后重启开发服务器。

## 接入后端

1. 参考[接口契约](https://github.com/npora/admin-template/blob/main/docs/api.md)和 [API 接入指南](https://www.npora.live/api-guide/)实现认证、会话和授权菜单。
2. 按[数据库初始化说明](database/README.md)导入 MySQL 脚本，由后端创建首个管理员。初始化脚本不写入演示用户。
3. 检查授权菜单的组件标识与页面白名单。例如用户管理对应 `system/user/index`，列表权限为 `system:user:list`。

请求层使用 `@npora/request` 2.1。页面从 `src/api/client.ts` 引入 `api` 或 `request`，认证接口位于 `src/api/modules/auth.ts`。接入不同返回格式时，在 `src/api/protocol/response.ts` 调整默认的 `{ code, message, data }` 校验。仅数字 `0` 代表成功。认证读取最多重试两次，写入和登录不自动重试。切换会话时通过 `signal` 取消旧请求。

提交前运行 `npm run check:all` 检查代码、构建和测试。生产环境需要同源转发 `/api`，前端路由回退至 `index.html`，缺失的静态资源应返回 404。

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
- `VITE_I18N_DETECT_BROWSER_LANGUAGE` 默认关闭，与 Vue 模板一致。启用时，未手动选择语言的浏览器会按系统语言匹配。

## 构建产物

`npm run build` 使用 Vite 打包 React 应用。默认生成达到 10 KiB 且压缩后体积更小的静态资源的 `.gz` 副本，并保留原文件。设置 `VITE_BUILD_COMPRESS=false` 关闭预压缩。部署端需要按 `Accept-Encoding` 选择副本并返回相应的 `Content-Encoding`。

设置 `VITE_BUILD_ANALYZE=true` 可生成 `dist/bundle-report.json`，记录每个构建产物的原始、gzip、Brotli 字节数及 JS 分块的模块数量。

## 多页面缓存和版本更新

以下变量在构建时读取，修改后需重新构建。

- `VITE_PAGE_CACHE_LIMIT=10` 控制后台最多保留的非活动页面实例数。使用 React Activity 保留启用了 `keepAlive` 的页面，按最近访问顺序淘汰。设为 `0` 可关闭非活动页面缓存。标签仍可见，重新进入被淘汰的页面会重建组件。
- `VITE_PWA_ENABLED=true` 在生产环境注册版本检查服务。设为 `false` 可停止生成、注册和轮询 `sw.js`。它不预下载所有页面，也不缓存 API。前台每 5 分钟检查一次，返回前台时按 60 秒节流。支持 Web Locks 和本地存储时，同源标签协调检查，但每个标签独立确认刷新。

发布时先上传新资源，再切换入口。对入口 HTML 和 `sw.js` 启用重新验证，至少保留上一版带哈希的 JS 和 CSS。用户长期停留在旧版本时，可按实际会话时长延长保留期。加载失败时请检查网络，保存编辑内容后再手动刷新。

主要编辑表单离开时会提示确认。浏览器刷新或关闭时使用浏览器原生离开提示，不持久化草稿。新业务表单可参照[个人资料](src/views/profile/index.tsx)，调用 [`useUnsavedChanges(dirty)`](src/layout/unsaved.ts) 登记编辑状态。保存或还原后将 `dirty` 重置为 `false`。
