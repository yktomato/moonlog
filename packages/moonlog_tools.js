/*
METADATA
{
    "name": "moonlog_tools",
    "display_name": { "zh": "月相·工具", "en": "Moonlog Tools" },
    "description": { "zh": "读写经期周期数据，记今天来了，算出当前阶段与预计下次。", "en": "Read and write cycle data: mark a start, compute the current phase and next expected date." },
    "enabledByDefault": true,
    "category": "LIFE",
    "tools": [
        {
            "name": "moonlog_status",
            "description": { "zh": "读取当前周期状态：今天处于什么阶段、上次开始日、预计下次、周期与经期天数。", "en": "Read cycle status: phase today, last start date, next expected date, cycle and period length." },
            "parameters": []
        },
        {
            "name": "moonlog_mark",
            "description": { "zh": "把某一天记为一次开始日，默认今天。只在用户明确说记下来的时候调用。", "en": "Mark a date as a cycle start. Defaults to today. Only call when the user explicitly asks to record it." },
            "parameters": [
                { "name": "date", "description": { "zh": "日期，格式 YYYY-MM-DD，不传就是今天", "en": "Date in YYYY-MM-DD, defaults to today" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "moonlog_daily_set",
            "description": { "zh": "记录某一天的身体感觉：血量、疼痛、心情各 1-3 档，0 表示清掉这一项。不传日期就是今天。", "en": "Record how the day felt: flow, pain, mood on a 1-3 scale; 0 clears that item. Defaults to today." },
            "parameters": [
                { "name": "date", "description": { "zh": "日期 YYYY-MM-DD，不传就是今天", "en": "Date YYYY-MM-DD, defaults to today" }, "type": "string", "required": false },
                { "name": "flow", "description": { "zh": "血量：1 少、2 中、3 多", "en": "Flow: 1 light, 2 medium, 3 heavy" }, "type": "number", "required": false },
                { "name": "pain", "description": { "zh": "疼痛：1 轻、2 中、3 重", "en": "Pain: 1 mild, 2 medium, 3 severe" }, "type": "number", "required": false },
                { "name": "mood", "description": { "zh": "心情：1 差、2 一般、3 好", "en": "Mood: 1 bad, 2 so-so, 3 good" }, "type": "number", "required": false }
            ]
        },
        {
            "name": "moonlog_daily_get",
            "description": { "zh": "读某一天记的血量、疼痛、心情。不传日期就是今天。", "en": "Read flow, pain and mood recorded for a day. Defaults to today." },
            "parameters": [
                { "name": "date", "description": { "zh": "日期 YYYY-MM-DD，不传就是今天", "en": "Date YYYY-MM-DD, defaults to today" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "moonlog_guard",
            "description": { "zh": "工作流用的开关：mode=check 判断今天记了没记、有没有重复问过；mode=commit 把今天的状态记为已处理。", "en": "Workflow gate: check whether today was logged and already asked; commit marks today as handled." },
            "parameters": [
                { "name": "mode", "description": { "zh": "check 或 commit", "en": "check or commit" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "moonlog_chat",
            "description": { "zh": "读或存这条工作流用的对话 ID。mode=get 返回已存的 ID（空表示还没存），mode=save 存一个。", "en": "Get or save the chat id used by the workflow. get returns saved id or empty; save stores one." },
            "parameters": [
                { "name": "mode", "description": { "zh": "get 或 save", "en": "get or save" }, "type": "string", "required": false },
                { "name": "chat_id", "description": { "zh": "要保存的对话 ID", "en": "Chat id to save" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "moonlog_settings",
            "description": { "zh": "读或改设置：角色卡名、对话名。mode=get 返回角色卡名，mode=get_title 返回对话名（空表示没设），mode=set 写入或清空（传空字符串即清空）。", "en": "Get or set config: character card name and chat title. get returns card name; set writes or clears." },
            "parameters": [
                { "name": "mode", "description": { "zh": "get 或 set", "en": "get or set" }, "type": "string", "required": false },
                { "name": "key", "description": { "zh": "get 时读哪一项：character_card_name（默认）或 chat_title", "en": "Which field get returns: character_card_name (default) or chat_title" }, "type": "string", "required": false },
                { "name": "character_card_name", "description": { "zh": "角色卡名称", "en": "Character card name" }, "type": "string", "required": false },
                { "name": "chat_title", "description": { "zh": "对话标题", "en": "Chat title" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "moonlog_setup",
            "description": { "zh": "一次性读写全部配置。mode=show 返回 chat_id、角色卡名、对话名的当前值和还缺哪几项；mode=apply 一次写入（传了才写，传空字符串即清空）。装完包先跑 show，缺什么补什么，一次调用配完。", "en": "Read or write all config at once. show returns chat_id, card name, chat title and what is missing; apply writes any of them in one call." },
            "parameters": [
                { "name": "mode", "description": { "zh": "show 或 apply", "en": "show or apply" }, "type": "string", "required": false },
                { "name": "chat_id", "description": { "zh": "要发的对话 ID（apply 时用）", "en": "Chat id to send to" }, "type": "string", "required": false },
                { "name": "character_card_name", "description": { "zh": "角色卡名（apply 时用，可空）", "en": "Character card name" }, "type": "string", "required": false },
                { "name": "chat_title", "description": { "zh": "对话标题（apply 时用，找不到 chat_id 时按这个搜）", "en": "Chat title used as fallback search" }, "type": "string", "required": false }
            ]
        },
        {
            "name": "moonlog_selfcheck",
            "description": { "zh": "自检：一次输出配置是否齐全、数据文件在不在、周期算出来是什么、安装包版本。装完包或工作流不出声的时候先跑这个。", "en": "Self check: config completeness, data files, computed cycle and package version." },
            "parameters": []
        }
    ]
}
*/
var BASE_DIR = "/sdcard/Download/Operit/plugins/moonlog/";
var STATE_PATH = BASE_DIR + "state.json";
var LOG_PATH = BASE_DIR + "log.json";
var DAILY_PATH = BASE_DIR + "daily.json";
var RECORDS_PATH = BASE_DIR + "records.json";
var OLD_RECORDS_PATH = "/sdcard/Download/periods/records.json";
var FLOW_TXT = ["", "少", "中", "多"];
var PAIN_TXT = ["", "轻", "中", "重"];
var MOOD_TXT = ["", "差", "一般", "好"];
var DEFAULT_STATE = { cycleLength: 28, periodLength: 5 };
var DEFAULT_LOG = { starts: [] };
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function fmt(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function todayStr() { return fmt(new Date()); }
function toDate(s) { var p = String(s).split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
function addDays(s, n) { var d = toDate(s); d.setDate(d.getDate() + n); return fmt(d); }
function daysBetween(a, b) { return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000); }
async function readJsonInfo(path, fallback) {
    try {
        var raw = await Tools.Files.read(path);
        var c = typeof raw === "string" ? raw : (raw && (raw.content || (raw.data && raw.data.content))) || "";
        if (Array.isArray(c)) c = c[0] || "";
        c = String(c).trim();
        if (!c) return { ok: false, v: fallback };
        var v = JSON.parse(c);
        if (v === null || v === undefined) return { ok: false, v: fallback };
        return { ok: true, v: v };
    } catch (e) {
        return { ok: false, v: fallback };
    }
}
async function readJson(path, fallback) {
    var r = await readJsonInfo(path, fallback);
    return r.v;
}
async function writeJson(path, obj) {
    try { await Tools.Files.mkdir(BASE_DIR, true); } catch (e) {}
    await Tools.Files.write(path, JSON.stringify(obj, null, 2));
}
function lvlOf(v) {
    var n = Number(v);
    if (!isFinite(n)) return 0;
    n = Math.round(n);
    return n < 1 ? 0 : (n > 3 ? 3 : n);
}
function dayFeeling(d) {
    var out = [];
    if (d && d.flow) out.push("血量" + FLOW_TXT[lvlOf(d.flow)]);
    if (d && d.pain) out.push("疼痛" + PAIN_TXT[lvlOf(d.pain)]);
    if (d && d.mood) out.push("心情" + MOOD_TXT[lvlOf(d.mood)]);
    return out;
}
function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")); }
function normRecs(recs, log) {
    var src = [];
    if (recs && Array.isArray(recs.records)) src = recs.records;
    else if (Array.isArray(recs)) src = recs;
    var out = [];
    var i, j, s, e, dup;
    for (i = 0; i < src.length; i++) {
        var r = src[i] || {};
        s = String(r.start || r.s || "").trim();
        if (!isDate(s)) continue;
        e = String(r.end || r.e || "").trim();
        if (!isDate(e) || e < s) e = "";
        dup = false;
        for (j = 0; j < out.length; j++) if (out[j].start === s) dup = true;
        if (dup) continue;
        out.push({ start: s, end: e });
    }
    var starts = (log && Array.isArray(log.starts)) ? log.starts : [];
    for (i = 0; i < starts.length; i++) {
        s = String(starts[i] || "").trim();
        if (!isDate(s)) continue;
        dup = false;
        for (j = 0; j < out.length; j++) if (out[j].start === s) dup = true;
        if (!dup) out.push({ start: s, end: "" });
    }
    out.sort(function (a, b) { return a.start < b.start ? -1 : (a.start > b.start ? 1 : 0); });
    return out;
}
async function loadCycle() {
    var st = (await readJson(STATE_PATH, DEFAULT_STATE));
    if (!st || typeof st !== "object" || Array.isArray(st)) st = DEFAULT_STATE;
    var log = (await readJson(LOG_PATH, DEFAULT_LOG));
    if (!log || typeof log !== "object" || Array.isArray(log)) log = DEFAULT_LOG;
    var ri = await readJsonInfo(RECORDS_PATH, null);
    var li = await readJsonInfo(LOG_PATH, null);
    var oi = { ok: false, v: null };
    var recs = [];
    if (ri.ok) {
        recs = normRecs(ri.v, log);
    } else {
        // records.json 不存在时才回退旧目录，避免旧文件盖住新写入
        oi = await readJsonInfo(OLD_RECORDS_PATH, null);
        if (oi.ok) recs = normRecs(oi.v, log);
        else recs = normRecs(null, log);
    }
    return { st: st, log: log, recs: recs, files: { records: ri.ok, log: li.ok, old: oi.ok } };
}
function computeStatus(st, recs) {
    var cycle = Number(st && st.cycleLength) || 28;
    var defLen = Number(st && st.periodLength) || 5;
    var today = todayStr();
    var out = { lastStart: "", lastEnd: "", nextStart: "", dayIndex: 0, cycle: cycle, periodLength: defLen, phase: "还没记过", hint: "点一下「今天来了」就开始记" };
    if (!recs || !recs.length) return out;
    var last = recs[recs.length - 1];
    var len = defLen;
    if (last.end) {
        var real = daysBetween(last.start, last.end) + 1;
        if (real >= 1 && real <= 15) len = real;
    }
    out.lastStart = last.start;
    out.lastEnd = last.end || "";
    out.periodLength = len;
    out.nextStart = addDays(last.start, cycle);
    var idx = daysBetween(last.start, today) + 1;
    out.dayIndex = idx;
    var endRef = last.end || addDays(last.start, len - 1);
    var endIdx = daysBetween(last.start, endRef) + 1;
    if (idx < 1) {
        out.phase = "记的日子比今天还晚";
        out.hint = "看看日期对不对";
    } else if (idx <= endIdx) {
        out.phase = "经期第 " + idx + " 天";
        out.hint = "还有 " + (endIdx - idx + 1) + " 天结束";
    } else {
        out.phase = "结束后第 " + (idx - endIdx) + " 天";
        out.hint = "距下次 " + Math.max(0, daysBetween(today, out.nextStart)) + " 天";
    }
    return out;
}
async function statusText(withFeel) {
    var c = await loadCycle();
    var s = computeStatus(c.st, c.recs);
    var lines = [
        "今天 " + todayStr(),
        "状态：" + s.phase,
        s.hint ? "" + s.hint : "",
        "上次开始：" + (s.lastStart ? (s.lastStart + (s.lastEnd ? "（到 " + s.lastEnd + "）" : "")) : "无"),
        "预计下次：" + (s.nextStart || "无"),
        "周期 " + s.cycle + " 天，经期 " + s.periodLength + " 天"
    ];
    if (withFeel) {
        var daily = await readJson(DAILY_PATH, {});
        if (!daily || typeof daily !== "object" || Array.isArray(daily)) daily = {};
        var feel = dayFeeling(daily[todayStr()]);
        lines.push(feel.length ? "今天感觉：" + feel.join("、") : "今天感觉：还没记");
    }
    return lines.filter(function (x) { return !!x; }).join("\n");
}
exports.moonlog_status = async function (params) { return await statusText(true); };
exports.moonlog_cycle = async function (params) { return await statusText(false); };
exports.moonlog_mark = async function (params) {
    var date = (params && params.date) ? String(params.date).trim() : todayStr();
    if (!isDate(date)) return "日期格式不对，要 YYYY-MM-DD";
    var c = await loadCycle();
    var log = c.log;
    if (!Array.isArray(log.starts)) log.starts = [];
    if (log.starts.indexOf(date) < 0) log.starts.push(date);
    log.starts.sort();
    await writeJson(LOG_PATH, log);
    // records.json 是统一事实源，mark 也往里写，别只写 log.json
    var recs = c.recs.slice();
    var hit = false;
    for (var i = 0; i < recs.length; i++) if (recs[i].start === date) hit = true;
    if (!hit) recs.push({ start: date, end: "" });
    recs = normRecs({ records: recs }, null);
    await writeJson(RECORDS_PATH, { records: recs });
    var st = c.st;
    await writeJson(STATE_PATH, st);
    return "记下了：" + date + " 开始。现在共 " + recs.length + " 条记录";
};
exports.moonlog_daily_set = async function (params) {
    var date = (params && params.date) ? String(params.date).trim() : todayStr();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "日期格式不对，要 YYYY-MM-DD";
    var daily = await readJson(DAILY_PATH, {});
    if (!daily || typeof daily !== "object" || Array.isArray(daily)) daily = {};
    var cur = (daily[date] && typeof daily[date] === "object") ? daily[date] : {};
    var key;
    var keys = ["flow", "pain", "mood"];
    for (var i = 0; i < keys.length; i++) {
        key = keys[i];
        if (params && params[key] !== undefined && params[key] !== null && String(params[key]) !== "") {
            var n = lvlOf(params[key]);
            if (n) cur[key] = n;
            else delete cur[key];
        }
    }
    if (cur.flow || cur.pain || cur.mood) daily[date] = cur;
    else delete daily[date];
    var all = Object.keys(daily).sort();
    while (all.length > 400) delete daily[all.shift()];
    await writeJson(DAILY_PATH, daily);
    var f = dayFeeling(daily[date]);
    return "记下了 " + date + "：" + (f.length ? f.join("、") : "都清空了");
};
exports.moonlog_daily_get = async function (params) {
    var date = (params && params.date) ? String(params.date).trim() : todayStr();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "日期格式不对，要 YYYY-MM-DD";
    var daily = await readJson(DAILY_PATH, {});
    if (!daily || typeof daily !== "object" || Array.isArray(daily)) daily = {};
    var d = daily[date] || {};
    var lines = [
        "日期：" + date,
        "血量：" + (d.flow ? FLOW_TXT[lvlOf(d.flow)] : "没记"),
        "疼痛：" + (d.pain ? PAIN_TXT[lvlOf(d.pain)] : "没记"),
        "心情：" + (d.mood ? MOOD_TXT[lvlOf(d.mood)] : "没记")
    ];
    return lines.join("\n");
};
var MARK_PATH = BASE_DIR + "mark.json";
var CONFIG_PATH = BASE_DIR + "config.json";
function snapOf(d) {
    var f = [lvlOf(d && d.flow), lvlOf(d && d.pain), lvlOf(d && d.mood)];
    if (!f[0] && !f[1] && !f[2]) return "";
    return f.join("/");
}
exports.moonlog_guard = async function (params) {
    var mode = (params && params.mode) ? String(params.mode).trim() : "check";
    var daily = await readJson(DAILY_PATH, {});
    if (!daily || typeof daily !== "object" || Array.isArray(daily)) daily = {};
    var today = todayStr();
    var todayData = daily[today] || {};
    var snap = snapOf(todayData);
    var mark = await readJson(MARK_PATH, {});
    if (!mark || typeof mark !== "object" || Array.isArray(mark)) mark = {};
    if (mode === "commit") {
        if (!snap) {
            delete mark.date;
            delete mark.snap;
        } else {
            mark.date = today;
            mark.snap = snap;
        }
        await writeJson(MARK_PATH, mark);
        return "记下了";
    }
    if (!snap) return "静默";
    if (mark.date === today && String(mark.snap) === snap) return "静默";
    var f = dayFeeling(todayData);
    return "问：" + f.join("、");
};
exports.moonlog_chat = async function (params) {
    var mode = (params && params.mode) ? String(params.mode).trim() : "get";
    var cfg = await readJson(CONFIG_PATH, {});
    if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) cfg = {};
    if (mode === "save") {
        var id = (params && params.chat_id) ? String(params.chat_id).trim() : "";
        if (id) cfg.chat_id = id;
        await writeJson(CONFIG_PATH, cfg);
        return "记下了";
    }
    return (cfg.chat_id ? String(cfg.chat_id) : "");
};
exports.moonlog_settings = async function (params) {
    var mode = (params && params.mode) ? String(params.mode).trim() : "get";
    var cfg = await readJson(CONFIG_PATH, {});
    if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) cfg = {};
    if (mode === "set") {
        if (params && params.character_card_name !== undefined) {
            var name = String(params.character_card_name).trim();
            if (name) cfg.character_card_name = name;
            else delete cfg.character_card_name;
        }
        if (params && params.chat_title !== undefined) {
            var title = String(params.chat_title).trim();
            if (title) cfg.chat_title = title;
            else delete cfg.chat_title;
        }
        await writeJson(CONFIG_PATH, cfg);
        return "记下了";
    }
    if (mode === "get_title") return (cfg.chat_title ? String(cfg.chat_title) : "");
    var key = (params && params.key) ? String(params.key).trim() : "character_card_name";
    if (key === "chat_title") return (cfg.chat_title ? String(cfg.chat_title) : "");
    return (cfg.character_card_name ? String(cfg.character_card_name) : "");
};
function pick(params, name) {
    if (!params || params[name] === undefined || params[name] === null) return null;
    return String(params[name]).trim();
}
exports.moonlog_setup = async function (params) {
    var mode = (params && params.mode) ? String(params.mode).trim() : "show";
    var cfg = await readJson(CONFIG_PATH, {});
    if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) cfg = {};
    if (mode === "apply") {
        var id = pick(params, "chat_id");
        var name = pick(params, "character_card_name");
        var title = pick(params, "chat_title");
        if (id !== null) { if (id) cfg.chat_id = id; else delete cfg.chat_id; }
        if (name !== null) { if (name) cfg.character_card_name = name; else delete cfg.character_card_name; }
        if (title !== null) { if (title) cfg.chat_title = title; else delete cfg.chat_title; }
        await writeJson(CONFIG_PATH, cfg);
    }
    var miss = [];
    if (!cfg.chat_id && !cfg.chat_title) miss.push("chat_id 和 chat_title 至少要有一个");
    if (!cfg.character_card_name) miss.push("character_card_name（角色卡名，用来让 AI 按人格说话）");
    var lines = [
        "配置：" + CONFIG_PATH,
        "chat_id：" + (cfg.chat_id ? String(cfg.chat_id) : "（空）"),
        "character_card_name：" + (cfg.character_card_name ? String(cfg.character_card_name) : "（空）"),
        "chat_title：" + (cfg.chat_title ? String(cfg.chat_title) : "（空）"),
        miss.length ? "还缺：" + miss.join("、") : "配齐了"
    ];
    return lines.join("\n");
};
exports.moonlog_selfcheck = async function (params) {
    var cfg = await readJson(CONFIG_PATH, {});
    if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) cfg = {};
    var c = await loadCycle();
    var s = computeStatus(c.st, c.recs);
    var daily = await readJson(DAILY_PATH, {});
    if (!daily || typeof daily !== "object" || Array.isArray(daily)) daily = {};
    var keys = Object.keys(daily);
    var cfgOk = !!((cfg.chat_id || cfg.chat_title) && cfg.character_card_name);
    var dataOk = c.recs.length > 0 && !!s.lastStart && !!s.nextStart;
    var src = c.files.records ? "records.json 有 " + c.recs.length + " 条"
        : (c.files.old ? "records.json 没有，回退读到旧目录 /sdcard/Download/periods/records.json（" + c.recs.length + " 条）"
            : "records.json 和旧目录都没有，记录 0 条");
    var concl;
    if (!cfgOk) concl = "配置不全，工作流会发不出去，先跑 moonlog_setup";
    else if (!dataOk) concl = "配置齐但没有周期记录，status 只会显示「还没记过」，先跑 moonlog_mark";
    else concl = "配置齐、数据能算出来（上次 " + s.lastStart + "，预计下次 " + s.nextStart + "），工作流可以跑";
    var lines = [
        "【月相 自检】",
        "数据目录：" + BASE_DIR,
        "1 配置 chat_id：" + (cfg.chat_id ? "有 " + String(cfg.chat_id) : "空"),
        "2 配置角色卡名：" + (cfg.character_card_name ? String(cfg.character_card_name) : "空"),
        "3 配置对话名：" + (cfg.chat_title ? String(cfg.chat_title) : "空"),
        "4 数据文件：" + src + "；log.json " + (c.files.log ? "在" : "不在") + "；daily.json " + keys.length + " 天",
        "5 周期：" + s.phase + "｜上次 " + (s.lastStart || "无") + (s.lastEnd ? "（到 " + s.lastEnd + "）" : "") + "｜预计下次 " + (s.nextStart || "无"),
        "6 今天感觉：" + (dayFeeling(daily[todayStr()]).join("、") || "还没记"),
        "7 结论：" + concl
    ];
    return lines.join("\n");
};
exports.main = function () {};
