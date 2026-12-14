# DEPLOY.md —给 AI 看的部署指南

这份文件是写给 AI 的，不是写给人看的。用户把包丢给你之后，你照这个做完就算部署完了。
全程只有一步需要问用户：他的助手（角色卡）叫什么名字。别的都自己解决，别拿技术细节去烦用户。


## 30 秒版

1. 调 moonlog_selfcheck，能调通说明包已启用
2. 调 extended_chat:list_chats 找到当前这个对话的 id，同时问用户一句「你的助手叫什么」
3. 调 moonlog_setup(mode="apply", chat_id="<纯uuid>", character_card_name="<名字>")
4. 再调 moonlog_selfcheck，最后一行是「工作流可以跑」就配好了
5. 去工作流页面用包里那两个模板新建两个工作流，建完手动点一次运行，验证真发得出去

五步做完，用户什么都不用管了。


## 第 0 步：确认包活着

调 moonlog_selfcheck。工具不存在就是包没启用，让用户在「设置 → 包管理」里启用 moonlog，或者按装包流程重装。


## 第 1 步：拿 chat_id（最容易搞错的一步）

用 extended_chat:list_chats 列出对话。返回值是 JSON 文本，里面每个对话有个 id，形如 a1b2c3d4-1111-2222-3333-444455556666，是 8-4-4-4-12 的 uuid。

把这个纯 uuid 字符串本身传给 moonlog_setup。**不要把 list_chats 返回的整段 JSON 塞进参数**，也不要带引号、不要带 id: 这种前缀、不要带空格。传错的表现是工作流跑起来报 Chat not found by query: "..."。

挑哪个：选最近活跃的那个，或者用户此刻正在说话的这个。拿不准就问一句「你现在跟我说话这个对话叫什么」。


## 第 2 步：拿角色卡名

两个办法，优先第一个：

- extended_chat:list_character_cards 看角色卡列表，取用户实际在用的那个
- 或者直接问用户「你的助手叫什么」

名字必须完全一致，包括大小写和空格。这个值决定工作流发消息时的身份，配错会串人格，配空会发不出去。


## 第 3 步：一次写入

moonlog_setup(mode="apply", chat_id="xxx", character_card_name="xxx")

- 传了才写，没传的保持原样，所以可以分次补
- 传空字符串 "" 等于删掉那一项
- chat_title 可选，是兜底：chat_id 找不到时按标题去搜对话

不确定当前存了什么，先跑 moonlog_setup(mode="show")，它会直接告诉你缺哪项。


## 第 4 步：自检

moonlog_selfcheck 输出七行，看最后一行：

- 「工作流可以跑」 → 结束
- 「配置不全，工作流会发不出去，先跑 moonlog_setup」 → 回第 3 步补


## 第 5 步：建工作流

工作流页面从模板新建，两个模板：周期提醒 period_remind、不舒服时问候 unwell_ask。触发器默认每天定时，时间不改也能用。

建好后**先手动点一次运行**。这是唯一能证明真发得出去的办法，别跳过。成功的话用户的聊天里会多一条消息。


## 手动配置法（工具调不动时用）

直接写包数据目录下的 config.json：

{
  "chat_id": "xxx",
  "character_card_name": "xxx",
  "chat_title": ""
}

三项都是纯字符串，不要嵌套对象，不要数组。写完再跑一次 moonlog_selfcheck 确认。


## 数据在哪、怎么清
都在 `/sdcard/Download/Operit/plugins/moonlog/`：`state.json` 周期与经期天数、`records.json` 每段经期（**唯一事实源**）、`log.json` 开始日副本、`daily.json` 每天三项、`mark.json` 去重用、`config.json` 对话与角色卡。
要清空：整个目录删掉即可；只想清掉周期记录：删 `records.json`（`log.json` 留着也没事，只在 `records.json` 不存在时才被当旧数据读）。
提醒频率：`period_remind` 每天 10:00 看一次，离下次 ≤2 天或已过期才出声，过期后每天一句直到记了新的一段；一段记录都没有时静默。
## 坑清单

1. 参数别透传工具返回值。所有字符串参数最后必须是干净的字面量，不是 JSON 文本，不是带引号的字符串。
2. RUNNING 锁。同一个工作流正在跑时再点运行会被拒，锁最长 5 分钟自己解。别连点。
3. 角色卡名为空就不发消息。这是故意设计，防止用错人格发出去，不是 bug。
4. chat_id 和 chat_title 都空则静默。工作流会跑完但一句话不发，看着像坏了，其实是没配。
5. 删数据目录等于清空全部记录。经期、日记、配置都在里面，删之前先确认。只想清周期记录就只删 records.json。
6. content delete 会连文件一起删。只想删某个字段的话别用它。
7. /sdcard 上不能 git init。要版本管理就把源文件放 /home 下再建仓库。
8. 工作流里的工具参数优先用 StaticValue。拿 NodeReference 去接动态值，部分节点会取不到。
9. 装包之后工具报 Tool not found，先看 logcat 有没有 Skipped duplicated toolpkg container。同一个包名在 packages 目录下只认一个 toolpkg，装着旧版再装新版，新版会被静默跳过。删掉旧版再广播刷新就好。


10. 工作流模板 json 里不能留运行时字段。从已建好的工作流导出再改，尾部常带 createdAt / updatedAt / lastExecutionTime / lastExecutionStatus / totalExecutions / successfulExecutions / failedExecutions，其中 lastExecutionStatus 是空字符串，导入时解析失败，表现就是“建不了”“模板加载失败”。只留 id / name / description / nodes / connections / enabled 这六项再导入。

11. 条件节点 true/false 写反就是静默断头。工作流失败只报一句 Workflow execution failed，不带节点名也不带堆栈，界面上看不出红的是哪个节点。排查方法：用 workflow:get_workflow 拿 connections，逐条对 condition 和语义。每个条件节点必须有 true 和 false 两条出边，缺一条那条分支就永远走不到。
12. chat_with_agent 之后必须显式连到 moonlog_guard commit。漏接的话前面照样跑，去重失效，同一天反复问同一件事。
13. chat_with_agent 的 timeout 单位是秒，默认 180。填 300000 等于八十三小时，等于没有超时。填 180 以内。
14. chat_with_agent 依赖 Operit 的 Chat service。工作流后台进程没连上时它直接报 Chat service not connected，表现是整个工作流 FAILED、前面节点全绿。判断方法：手动调 extended_chat:agent_status，返回 Chat service not connected 就是这条路走不通，别再怀疑连线。走不通时别硬用，改用别的方式提醒，或者干脆人工问。
15. 一个角色只能对应一个会话。工作流指定角色卡后只能落到那一个 chat，如果那个 chat 正被主对话占用，两边抢同一条会话会自己套自己，表现是转很久然后 FAILED。要发消息就发到另一条空闲对话，别发用户正开着的这条。
## 完事

配完之后用户只需要正常聊天。周期推算、提醒、日记记录都是自动的。

想改定时时间、想换话术，改工作流模板里的提示词就行，不用动包代码。
