// Full Chinese onboarding, rendered into both the standalone file and public README.
export function renderChineseReadme({ def, toolCount, app, pricing, usageUrl, listing, referenceImage, usage, retrieve }) {
  const kind = { image: "图片", video: "视频", music: "音乐" }[def.kind];
  const capabilities = def.service === "midjourney" ? "图片和视频" : kind;
  const requiresMidjourneyAccess = def.service === "midjourney";
  const access = requiresMidjourneyAccess ? "**服务权限。** 请使用已经获准调用 Midjourney API 的 Ace Data Cloud 应用。插件通过 Ace Data Cloud 应用密钥访问 Ace Data Cloud API，服务端逐次检查权限。 [API 定义](https://platform.acedata.cloud/api/v1/services/midjourney/?lang=en)\n\n" : "";
  const keySetup = requiresMidjourneyAccess ? `登录 [Ace Data Cloud → Applications](${app})，打开已经获准调用 Midjourney API 的应用。\n2. 核对应用的 **Allowed APIs** 已覆盖本次操作和任务查询。` : `新用户先注册并登录 [Ace Data Cloud → Applications](${app})。\n2. 打开 **General application**；如果没有，选择 **Initialize General Application**。通用应用可访问账号已经拥有权限的服务；专用服务应用的 Key 仅能使用该服务。`;
  const archive = `${def.packageName.slice(1).replace("/", "-")}-${def.version}.tgz`;
  const install = def.private === true ? `**私有预览。** 使用 ${def.label} 需要有该服务权限的 Ace Data Cloud 账号。

## 1. 安装经过评审的归档

\`\`\`sh
openclaw plugins install npm-pack:./${archive}
\`\`\`

` : `${access}**先核实公开版本。** 源码或 CI 通过不等于已在商店发布；ClawHub 与 npm 是分别验证的渠道。本指南使用 ClawHub 安装，不要求独立 npm 包已发布。

## 1. 在官方商店找到正确插件

在 [ClawHub Plugins](https://clawhub.ai/plugins) 搜索 **${def.label}**，打开 [${def.label} by Ace Data Cloud](${listing})。核对 owner 为 **acedatacloud**、包为 **${def.packageName}**，再查看版本、来源及安全提示。

安装到你实际运行的 OpenClaw：

\x60\x60\x60sh
openclaw plugins install clawhub:${def.packageName}
\x60\x60\x60

若需固定版本，追加商店当前确实公开的 \x60@版本号\x60。检查 OpenClaw/Node 要求与安装权限；最低版本声明不表示每个旧版都逐一实测。不要用关闭安全检查的方式绕过安装失败或来源警告。

本包有独立 runtime ID \x60${def.id}\x60，可与 Ace 合集及其他单服务包共存。只含指令的 Skill 条目与本代码插件不同，安装 Skill 不会自动安装原生媒体 Provider。

`;
  return `# ${def.label} by Ace Data Cloud：OpenClaw 完整接入指南

这是 Ace Data Cloud 维护的 ${def.label} 独立集成，不是 ${def.label} 厂商官方背书。只安装本服务的原生${capabilities}能力、${toolCount} 个可选工具和使用 Skill，不需要 Ace 合集，也不替换你的聊天模型。

${install}## 2. ${requiresMidjourneyAccess ? "取得已经授权的应用密钥" : "注册、登录 Ace 并取得专用 Token"}

1. ${keySetup}
3. 如要复用已有 Key，点击应用卡片复制按钮；如要单独管理这次接入，打开 **Manage Keys → Create**，创建可单独撤销/轮换的 Key。

![真实平台应用页：复制Key或进入Manage Keys；固定源截图，本指南引用日期2026-10-18](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

4. 命名为容易识别的 \x60OpenClaw ${def.label}\x60。检查 **Expiration Time**、**Set Usage Limitation**、**Allowed APIs**。需要哪些限制才启用；若限制接口，必须同时允许本次生成/编辑和任务查询 API。只有查询权限不能生成。
5. 确认 ${def.label} 的模型/服务权限、[当前价格和余额](${pricing})。本指南不承诺固定免费额度；实际费用取决于账号套餐、模型和请求参数。
6. 创建后回到 Key 列表或应用卡片复制完整 token。只复制值，不加 \x60Bearer \x60、引号或空格。\x60platform-...\x60 等账号管理 Token 不能代替生成 API Key。

![真实平台创建Key页：独立命名、有效期/额度/API限制；固定源截图，本指南引用日期2026-10-18](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/create-api-key-en.png)

以上是已经遮蔽真实凭据的平台原截图，不是 OpenClaw 授权对话框。不要把 Key 放进聊天提示、工具参数、截图、工作流导出或 Git 提交。

## 3. 在本服务原生授权提示中粘贴

安装完成后，执行这个 Provider 的交互密钥登录：

\x60\x60\x60sh
openclaw models auth login --provider ${def.id} --method api-key
\x60\x60\x60

确认提示属于 **${def.label} by Ace Data Cloud**，把复制的应用 token 粘贴到该密钥输入提示。使用 OpenClaw 的安全凭据保存/SecretRef方式；不把 Key 作为命令参数写进历史。

可替代配置方式：在实际运行 OpenClaw 的进程环境设置 \x60${def.envVar}\x60；或在插件设置的 \x60plugins.entries.${def.id}.config.apiKey\x60 中使用客户端支持的 SecretRef。不要把示例当成必须保存明文的要求。本服务不会偷偷复用合集/聊天服务商的 Key；已有明确媒体选择会保留。

![官方OpenClaw原生界面原图，2026-08-31，非本服务授权或生成实测](${referenceImage})

这张图只说明官方原生界面布局。它不是这个 Key 提示窗口，也不是当前插件调用成功或官方认可的证明；准确填写位置以上述 Provider 专属命令/字段为准，真实授权窗口截图仍待补拍。

## 4. 检查安装，再按明确预算首次使用

以下为本地插件/凭据目录检查，不发媒体生成：

\x60\x60\x60sh
openclaw plugins inspect ${def.id} --runtime --json
openclaw models auth list --provider ${def.id} --json
\x60\x60\x60

原生媒体能力目录与普通聊天模型列表不同。确认 Key 权限、余额和用户预算后，可以调用本服务的原生${kind}能力，或按需允许可选工具 \x60ace_service_${def.action}\x60。

以下是**收费示例**，不是教程已执行的结果：

\x60\x60\x60sh
${usage}
\x60\x60\x60

模型、数量、分辨率、视频/音乐参数可能改变费用。保持用户选定模型，不擅自换模型作为 fallback；没有预算授权就停在安装/目录检查阶段。

## 5. 保存同一个 task_id，取回终态与结果

若返回异步任务，先保存原 \x60task_id\x60，再允许查询工具 \x60${retrieve}\x60：

\x60\x60\x60json
{ "task_id": "替换为上一步返回的同一个ID", "wait_seconds": 0 }
\x60\x60\x60

\x60wait_seconds=0\x60 是单次查询；需要时可设置工具支持的有界等待。accepted/pending 或预览 URL 都不代表完成。超时、仍在运行、下载失败时查原 ID，不重新提交收费生成。只有终态成功、媒体链接/可用文件与实际交付都核实，才算完成；查询失败也不能声称成功。

在 [Ace 使用历史](${usageUrl}) 按原 task/trace 核对最终费用与计费记录。插件安装/搜索次数不是收入，API返回成功也不能代替唯一账单核验。

## 6. 费用、权限与排错

提示词和参考媒体 URL 会发送到 \x60https://api.acedata.cloud\x60；付费操作消耗 Ace Credits。插件遵守 OpenClaw 正常工具策略，不另加插件专属付款确认，安装同意不代表无限预算。只按需允许工具；删除/归档要求用户请求及 \x60confirm=true\x60。

请求拒绝携带凭据重定向；输出媒体下载不带 API Key，并使用宿主 SSRF 防护。本包不注册 shell、文件系统或后台服务工具。

- **401/认证失败**：核对完整原始 token、应用/服务/API权限、有效期、用量上限和余额，不先盲目重复创建 Key。
${requiresMidjourneyAccess ? "- API 返回 **403** 时，先核对应用的 Midjourney API 权限和 Allowed APIs。\n" : ""}- **找不到 Provider**：核对 \x60${def.id}\x60、本包真实安装状态、OpenClaw/Node 版本与权限。
- **来源/provenance 警告**：检查来源和诊断；允许列表能准许加载，不代表官方可信身份，不关闭保护消除警告。
- **任务 pending/失败**：保留 task/trace，查询原任务；不要重复生成，也不自行替换模型。
- **使用平台托管实例**：创建向导默认初始化所选聊天模型与实例凭据，不自动安装本媒体插件。先确认实例版本/安装权限，再单独安装并授权本服务；部署时长与模型/API使用分别计费。

[官方安装与完整指南](${listing}) · [实时价格](${pricing}) · [问题反馈](https://github.com/AceDataCloud/OpenClawProvider/issues)
`;
}
