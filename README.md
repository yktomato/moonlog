# moonlog 月相
记经期的 Operit 包。数据只写在这台手机上，本包自己不联网、不要账号、不上传。只有你启用「提醒」工作流时，才会把「当前阶段、距下次几天」这几个数字拼进提示词交给你的 AI 说一句——那一句的对话内容按你自己对话的设置走，用云端模型的话会经过云端。
工作流会自动挑时候问一句，需要先告诉它「发到哪条对话、用哪张角色卡」。

## 三步上手
1. 把 `moonlog-0.4.7.toolpkg` 发给 Operit，导入，重启一次包列表。
2. 对你的 AI 说一句：「照 DEPLOY.md 把月相配好」。它会自己查对话 ID、角色卡名，写进配置，再跑一遍自检。
3. 自检最后一行写「工作流可以跑」就完事了。想手动看一眼：打开侧栏「月相」。

不想让 AI 动手也行，DEPLOY.md 里写了手动四步，每一步都给了工具名。

## 打开能看到什么
- 一张月历，粉色是记下的经期，淡粉是按周期推的预测
- 上一段经期结束五天内点日期，弹窗只给「延长到这天」，不会跳出「新的一期」，防手滑
- 卡片：今天第几天、距下次还有几天
- 「今天什么感觉」卡：血量、疼痛、心情各三档，点一下记下，再点同一格就清掉
- 那张卡可以往左翻看前几天的记录，也能改，改到哪天标题就写着哪天，未来日期点了会拦
- 心情从左到右是好、一般、差，跟血量「少到多」、疼痛「轻到重」一个方向
- 点日历上任意一天，弹窗里直接写着那天记了什么；点「记录这天的状态」能当场改那天的三项

## 自带工作流
工作流里点「从模板新建」，有两个可选。

「🩹 不舒服就问一句」
- 每天中午 12 点、夜里 23 点各看一次
- 当天记了血量、疼痛或心情里的任何一项，就让 AI 顺口问一句；什么都没记就不出声
- 同一份记录只问一次，问过就不再问

「🌙 经期提醒」
- 每天上午 10 点看一次周期
- 离下次不到两天，提一句别喝冰的、包里备着点
- 日子到了还没来，照实说过了几天、问一句是不是推迟了，不追问原因
- 其余时间不出声
- 日子过了还没来，往后每天都会照实说一句过了几天，直到你记下新的一段为止
- 一段都还没记过时它不出声（算不出日子），先 `moonlog_mark` 记一次
- 「手动跑一次」也走同一个日期门槛，日子没到不会发，别当成坏了

两个模板共用的几点：
- 不写死任何人的对话。ID 从 `config.json` 读，没配就按对话名去搜，都找不到就安静结束，不会自己新开一条空对话
- 角色卡从设置读，不写死。没配就不出声，不会乱套别人的人格
- 想换时间，改那几个定时就行

## 第一次配置
配置就三项，存在 `/sdcard/Download/Operit/plugins/moonlog/config.json`：
- `chat_id` 提醒发到哪条对话
- `chat_title` 对话标题，`chat_id` 没配时按这个去搜
- `character_card_name` 用哪张角色卡说话
`chat_id` 和 `chat_title` 至少给一个。三项都齐才发得出去。
配法见 DEPLOY.md，或者直接跟 AI 说「照 DEPLOY.md 配月相」。

## 数据文件
都在 `/sdcard/Download/Operit/plugins/moonlog/`：
- `state.json` 周期天数、经期天数
- `records.json` 每段经期的开始和结束
- `log.json` 所有开始日的扁平列表，给别的脚本看的副本，**不是准的**；`records.json` 才是唯一事实源，要删要改都改它，`mark` 和界面都会两边一起写
- `daily.json` 每天的血量、疼痛、心情
- `mark.json` 最近一次问过的是哪天的哪份记录（自动生成）
- `config.json` 角色卡名、要发到哪条对话
删掉这个目录等于清空，想留个备份就整个拷走。

## 工具
包里有九个工具，也能让 AI 直接调：
- `moonlog_status` 今天什么阶段、上次开始、预计下次
- `moonlog_mark` 把某天记为开始日
- `moonlog_daily_set` 记某天的血量、疼痛、心情，0 是清掉那一项
- `moonlog_daily_get` 读某天记了什么
- `moonlog_guard` `check` 看今天要不要问、`commit` 记下问过了
- `moonlog_chat` `get` 读保存的对话 ID、`save` 存一个新的
- `moonlog_settings` `get` / `set` 角色卡名和对话名，`get_title` 读对话名
- `moonlog_setup` `show` 一次看全部配置和缺什么，`apply` 一次写完全部（配置就用这个）
- `moonlog_selfcheck` 自检，一次列出配置、数据、周期、结论

## 打包
仓库里没有现成脚本也能打：toolpkg 就是一个 zip，把 `manifest.json` `main.js` `packages/` `resources/` `ui/` 打进去改名就行。
```
python3 -c "import zipfile,os;z=zipfile.ZipFile('moonlog-0.4.3.toolpkg','w',zipfile.ZIP_DEFLATED);[z.write(os.path.join(r,f),os.path.relpath(os.path.join(r,f))) for r,d,fs in os.walk('.') for f in fs if '.toolpkg' not in f]"
```
装进 Operit：拷到 `Android/data/com.ai.assistance.operit/files/packages/`，`chmod 660`，再发广播 `com.ai.assistance.operit.DEBUG_REFRESH_PACKAGES`。
注意 `/sdcard` 上不能直接 `git init`，版本库放 ext4 的目录里。

## 版本
- 0.4.7 修一个会丢数据的坑：页面刚打开、数据还没读出来时点今天的状态或日期，会把整份空数据写回 daily.json，盖掉之前记的。现在这种情况不会再写盘，改成弹一句「数据已读取！请再次记录」；预测日期改成从最近一次经期起算（原来从最早那条记录起算）。
- 0.4.6 修模板里的透传坑：两个工作流模板把 `moonlog_settings` 的返回直接当角色卡名、把 `moonlog_chat` 的返回直接当对话 ID，返回里带引号，模板新建后必报 Character card not found / Chat not found。现在各加一层提取节点（去引号、抠 UUID）再用，模板里仍不写死角色卡和对话名；顺手修了「🩹 不舒服就问一句」模板里条件节点和连线同叫 `c1` 的撞名。
- 0.4.3 修市场退修：`records.json` 定为唯一事实源，`moonlog_mark` 改成两边一起写（以前只写 `log.json`）；旧目录 `periods/records.json` 只在 `records.json` 不存在时才回退，不会再盖住新写入；经期天数按记录里的结束日算，不再写死；`moonlog_selfcheck` 改成能验证的结论（配置齐 + 真算得出日期），没记过时直接提示先 `moonlog_mark`，并多列一行数据文件情况；模板连线修了几处 true/false 接反和顺序错位；chat_with_agent 超时从 300000 改成 180 秒；描述里「只存在本机、不上传」改成说清楚哪一步会交给 AI
- 0.4.2 配置收成三项一次写；新增 `moonlog_setup` 和 `moonlog_selfcheck`；角色卡读不到时不再回落成「Operit」（会误发到别人人格）；README 和模板描述里的写死对话名全部拿掉；补 DEPLOY.md
- 0.4.1 读对话名改成走 `mode=get_title`，不再依赖新加的参数（老的插件运行时只认老参数，加了 key 传不进去）
- 0.4.0 卡片里能直接填角色卡名和对话标题；两个模板改成按填的对话名找对话，找不到就安静结束，不再新开一条空的
- 0.3.4 经期提醒模板第一次跑先认对话名，认得出来就记 ID，不再自己新开一条
- 0.3.3 补上「🌙 经期提醒」工作流模板；两个模板都不再写死角色卡和对话 ID
- 0.3.2 模板里的提示不再提别的插件
- 0.3.1 修 `moonlog_guard` 在当天什么都没记时仍判「要问」的漏洞
- 0.3.0 加 `moonlog_guard`、`moonlog_chat`、`moonlog_settings`，自带「🩹 不舒服就问一句」模板
- 0.2.2 修正弹窗文字链接点不动，点日期后下面卡片也切到那一天
- 0.2.1 点日期弹窗里直接显示那天记的三项，也能当场改
- 0.2.0 卡片左右翻看往日记录、未来日期拦截、配色统一
- 0.1.0 骨架，能记开始日、算预测
