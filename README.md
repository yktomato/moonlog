# moonlog 月相

记经期的 Operit 包。数据只在本机，不上传，没有账号，没有联网请求。

## 装法

把 `moonlog.toolpkg` 发给 Operit，导入后重启一下包列表就能用。

## 打开能看到什么

- 一张月历，粉色是记下的经期，淡粉是按周期推的预测
- 上一段经期结束五天内点日期，弹窗只给「延长到这天」，不会跳出「新的一期」，防手滑
- 卡片：今天第几天、距下次还有几天
- 「今天什么感觉」卡：血量、疼痛、心情各三档，点一下记下，再点同一格就清掉
- 那张卡可以往左翻看前几天的记录，也能改，改到哪天标题就写着哪天，未来日期点了会拦
- 心情从左到右是好、一般、差，跟血量「少到多」、疼痛「轻到重」一个方向

## 数据文件

都在 `/sdcard/Download/Operit/plugins/moonlog/`：

- `state.json` 周期天数、经期天数
- `records.json` 每段经期的开始和结束
- `log.json` 所有开始日，方便别的脚本读
- `daily.json` 每天的血量、疼痛、心情

删掉这个目录等于清空，想留个备份就整个拷走。

## 工具

包里有四个工具，也能让 AI 直接调：

- `moonlog_status` 今天什么阶段、上次开始、预计下次
- `moonlog_mark` 把某天记为开始日
- `moonlog_daily_set` 记某天的血量、疼痛、心情，0 是清掉那一项
- `moonlog_daily_get` 读某天记了什么

## 开发

改完代码走这几步：

1. `node --check` 三个 js 文件
2. `python3 pack_moonlog.py` 打包成 toolpkg
3. 拷进 Operit 的 `files/packages/`，`chmod 660`
4. 广播 `com.ai.assistance.operit.DEBUG_REFRESH_PACKAGES` 刷新

注意 `/sdcard` 上不能直接 `git init`，版本库要放在 ext4 的目录里。

## 版本

- 0.1.0 骨架，能记开始日、算预测
- 0.2.0 加卡片左右翻看往日记录、未来日期拦截、心情顺序和配色统一