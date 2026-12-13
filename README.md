# moonlog

月相。记经期的，本地存，不上传。

## 这是什么

一个 Operit ToolPkg。在 Operit 里点开是一张卡片：今天第几天、距下次还有几天，按一下「今天来了」就把当天记进本地记录。

## 文件

- `manifest.json` 包信息，`toolpkg_id` 是 moonlog，入口 `main.js`
- `main.js` 逻辑和界面（Compose DSL 画的那张卡片）
- `types/` 官方类型定义，写代码时参照用
- `data/` 运行时数据，不进仓库

## 数据结构

`data/state.json`：

```json
{ "startDate": "2026-12-02", "cycleLength": 28, "periodLength": 5 }
```

`data/log.json`：

```json
{ "starts": ["2026-12-02"] }
```

## 状态

0.1.0 骨架，语法通了，还没在实机上装过。
