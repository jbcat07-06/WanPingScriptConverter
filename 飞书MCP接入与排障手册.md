# 飞书连接与排障手册（官方 CLI 直连版）

## 1. 文档目的
这份文档用于后续线程快速接手飞书接入工作，避免重复踩坑。  
本版以飞书开放平台官方 CLI（`larksuite/cli`）为主路径，MCP 作为备选路径。

---

## 2. 当前结论（2026-04-20）
1. 官方 `lark-cli` 已在本机打通，并完成用户授权。
2. 已验证可对原 Docx 文档执行直接编辑（`append` + `delete_range` 可逆 PoC）。
3. 后续修改 PRD 不必再走“导入新文档替换旧文档”，可以原位更新。

---

## 3. 环境与关键资源
- 系统：Windows（PowerShell）
- 工作目录：`D:\Portfolio\宛平小镇脚本转换器`
- 飞书应用：`cli_a96aee7a8038dbd2`
- 官方 CLI 二进制：`D:\Portfolio\宛平小镇脚本转换器\.tools\lark-cli\lark-cli.exe`
- 原 PRD 文档 token：`Q7jSd0HtqoHPZGxxc5ccKHepnid`
- 项目总览 Wiki 根：`Ifv2w8tXUiz47dkmryUcUkhFncd`

---

## 4. 推荐接入方式（官方）

### 4.1 安装方式（推荐二进制）
由于 `npm install -g @larksuite/cli` 在本机可能触发 postinstall 解压失败（`Expand-Archive`/`EPERM`），建议直接使用 release 二进制：

1. 下载：
```powershell
Invoke-WebRequest `
  -Uri "https://github.com/larksuite/cli/releases/download/v1.0.14/lark-cli-1.0.14-windows-amd64.zip" `
  -OutFile ".tools\lark-cli-1.0.14-windows-amd64.zip"
```

2. 解压：
```powershell
New-Item -ItemType Directory -Force -Path ".tools\lark-cli" | Out-Null
tar -xf ".tools\lark-cli-1.0.14-windows-amd64.zip" -C ".tools\lark-cli"
```

3. 验证：
```powershell
.tools\lark-cli\lark-cli.exe --help
```

### 4.2 初始化配置
建议通过 `--app-secret-stdin` 传密钥，避免进程参数泄漏：

```powershell
$appId = "cli_xxx"
$appSecret = "REDACTED"
$appSecret | .tools\lark-cli\lark-cli.exe config init --app-id $appId --app-secret-stdin --brand feishu
```

### 4.3 登录授权（Device Flow）
1. 发起授权（非阻塞）：
```powershell
.tools\lark-cli\lark-cli.exe auth login --domain docs,wiki,drive --json --no-wait
```

2. 打开返回的 `verification_url` 完成授权。
3. 回到终端轮询完成：
```powershell
.tools\lark-cli\lark-cli.exe auth login --device-code "<device_code>"
```

4. 校验状态：
```powershell
.tools\lark-cli\lark-cli.exe auth status --verify
```

---

## 5. 原文档直接编辑（核心流程）

### 5.1 读取文档
```powershell
.tools\lark-cli\lark-cli.exe docs +fetch --doc "Q7jSd0HtqoHPZGxxc5ccKHepnid" --format pretty
```

### 5.2 追加内容
```powershell
.tools\lark-cli\lark-cli.exe docs +update `
  --doc "Q7jSd0HtqoHPZGxxc5ccKHepnid" `
  --mode append `
  --markdown "@.tools/payload.md"
```

### 5.3 按范围删除（可逆验证/回滚）
```powershell
.tools\lark-cli\lark-cli.exe docs +update `
  --doc "Q7jSd0HtqoHPZGxxc5ccKHepnid" `
  --mode delete_range `
  --selection-with-ellipsis "BEGIN_MARK...END_MARK"
```

### 5.4 常用更新模式
- `append`
- `overwrite`
- `replace_range`
- `replace_all`
- `insert_before`
- `insert_after`
- `delete_range`

---

## 6. 实测通过的 PoC（本次会话）
目标：验证“原文档可直接改，且可无痕回滚”。

1. 追加唯一标记段落（`POC_EDIT_BEGIN_xxx` 到 `POC_EDIT_END_xxx`）。
2. 使用 `delete_range` 按标记范围删除。
3. 读回确认标记不存在。

结果：成功，说明官方 CLI 链路已满足原位编辑需求。

---

## 7. 权限（Scopes）建议清单
最小建议（文档直改 + Wiki 协作）：
- `auth:user.id:read`
- `docx:document:create`
- `docx:document:readonly`
- `docx:document:write_only`
- `wiki:node:read`
- `wiki:node:create`
- `wiki:node:move`
- `wiki:space:read`
- `drive:drive.metadata:readonly`
- `offline_access`

若要继续维护多维表：
- `bitable:app`
- `base:app:*`、`base:table:*`、`base:field:*`、`base:record:*`（按需最小化）

---

## 8. 常见问题与解决方式

### 8.1 `npm install -g @larksuite/cli` 失败（`Expand-Archive` / `EPERM`）
现象：postinstall 安装二进制失败。  
处理：直接下载 GitHub release 二进制并本地解压使用（见 4.1）。

### 8.2 `docs +update` 报 `unknown flag: --format`
原因：`+update` 子命令不支持 `--format`。  
处理：移除该参数，直接执行。

### 8.3 `--markdown @file` 报路径非法
现象：`invalid file path ... must be a relative path within the current directory`。  
处理：使用相对路径，例如 `@.tools/payload.md`，不要用绝对路径。

### 8.4 授权成功但命令仍未拿到 token
原因：只执行了 `--no-wait`，未执行第二步 `--device-code` 轮询。  
处理：完成浏览器授权后，务必执行 `auth login --device-code "<code>"`。

### 8.5 token 过期
处理：重新执行一次设备授权流程（4.3）。

---

## 9. 与 MCP 的关系（建议）
1. 官方 `lark-cli`：主路径，尤其适合原文档直改。
2. MCP：适合作为对话式补充能力（如现有工具编排），但实际可用接口受当前会话工具暴露影响。
3. 当出现“能读不能写”时，优先切回 `lark-cli` 执行原位编辑。

---

## 10. 安全注意事项
1. 不要在仓库中明文保存 `app_secret`、`access_token`、`refresh_token`。
2. 终端日志若需保留，先脱敏。
3. 若怀疑泄漏，立即在飞书开放平台重置密钥并重新授权。
4. 建议将历史配置中的明文密钥迁移到本地安全存储（环境变量或密钥管理器）。

---

## 11. 下一线程建议动作
1. 把 PRD 更新流程脚本化：`fetch -> 生成 patch -> update -> fetch 校验`。
2. 为关键文档定义统一标记锚点（`BEGIN/END`），降低 `replace_range` 风险。
3. 统一收敛一个 `.tools\feishu` 目录，存放 payload 模板与执行脚本。
4. 在 CI 外的本地任务中增加“变更后读回校验”作为固定步骤。

