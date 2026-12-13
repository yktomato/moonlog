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
        }
    ]
}
*/
var BASE_DIR = "/sdcard/Download/Operit/plugins/moonlog/";
var STATE_PATH = BASE_DIR + "state.json";
var LOG_PATH = BASE_DIR + "log.json";
var DAILY_PATH = BASE_DIR + "daily.json";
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
async function readJson(path, fallback) {
    try {
        var raw = await Tools.Files.read(path);
        var c = typeof raw === "string" ? raw : (raw && (raw.content || (raw.data && raw.data.content))) || "";
        if (Array.isArray(c)) c = c[0] || "";
        c = String(c).trim();
        if (!c) return fallback;
        var v = JSON.parse(c);
        return (v === null || v === undefined) ? fallback : v;
    } catch (e) {
        return fallback;
    }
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
function computeStatus(st, log) {
    var starts = ((log && log.starts) || []).slice().sort();
    var cycle = Number(st && st.cycleLength) || 28;
    var len = Number(st && st.periodLength) || 5;
    var today = todayStr();
    var out = { lastStart: "", nextStart: "", dayIndex: 0, cycle: cycle, periodLength: len, phase: "还没记过", hint: "点一下「今天来了」就开始记" };
    if (!starts.length) return out;
    var last = starts[starts.length - 1];
    var idx = daysBetween(last, today) + 1;
    out.lastStart = last;
    out.nextStart = addDays(last, cycle);
    out.dayIndex = idx;
    if (idx >= 1 && idx <= len) {
        out.phase = "经期第 " + idx + " 天";
        out.hint = "还有 " + (len - idx + 1) + " 天结束";
    } else if (idx > len) {
        out.phase = "结束后第 " + (idx - len) + " 天";
        out.hint = "距下次 " + Math.max(0, daysBetween(today, out.nextStart)) + " 天";
    } else {
        out.phase = "记的日子比今天还晚";
        out.hint = "看看日期对不对";
    }
    return out;
}
exports.moonlog_status = async function (params) {
    var st = await readJson(STATE_PATH, DEFAULT_STATE);
    var log = await readJson(LOG_PATH, DEFAULT_LOG);
    var s = computeStatus(st, log);
    var daily = await readJson(DAILY_PATH, {});
    if (!daily || typeof daily !== "object" || Array.isArray(daily)) daily = {};
    var feel = dayFeeling(daily[todayStr()]);
    var lines = [
        "今天 " + todayStr(),
        "状态：" + s.phase,
        s.hint ? "" + s.hint : "",
        "上次开始：" + (s.lastStart || "无"),
        "预计下次：" + (s.nextStart || "无"),
        "周期 " + s.cycle + " 天，经期 " + s.periodLength + " 天",
        feel.length ? "今天感觉：" + feel.join("、") : "今天感觉：还没记"
    ];
    return lines.filter(function (x) { return !!x; }).join("\n");
};
exports.moonlog_mark = async function (params) {
    var date = (params && params.date) ? String(params.date).trim() : todayStr();
    var log = await readJson(LOG_PATH, DEFAULT_LOG);
    if (!Array.isArray(log.starts)) log.starts = [];
    if (log.starts.indexOf(date) < 0) log.starts.push(date);
    log.starts.sort();
    await writeJson(LOG_PATH, log);
    var st = await readJson(STATE_PATH, DEFAULT_STATE);
    await writeJson(STATE_PATH, st);
    return "记下了：" + date + " 开始";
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
exports.main = function () {};
