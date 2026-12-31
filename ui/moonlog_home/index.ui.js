// moonlog 主页 - 日历版 (compose_dsl)
var BASE_DIR = "/sdcard/Download/Operit/plugins/moonlog/";
var REC_PATH = BASE_DIR + "records.json";
var CFG_PATH = BASE_DIR + "state.json";
var LOG_PATH = BASE_DIR + "log.json";
var OLD_REC_PATH = "/sdcard/Download/periods/records.json";
var DAILY_PATH = BASE_DIR + "daily.json";
var AI_CFG_PATH = BASE_DIR + "config.json";

var C_PERIOD = "#FF6E8A";
var C_PRED = "#FFE1E8";
var C_PRED_FG = "#C9597A";
var C_OVU = "#A9C8FF";
var C_OVU_FG = "#3B5A8F";
var C_OVUD = "#C9B8F3";
var C_OVUD_FG = "#4A3A85";
var C_SUB = "#8A8589";
var C_TEXT = "#1D1B20";

function pad2(n) { return (n < 10 ? "0" : "") + n; }
function fmt(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function todayDate() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function toDate(s) { var p = String(s).split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
function addStr(s, n) { return fmt(addDays(toDate(s), n)); }
function diffDays(a, b) { return Math.round((a.getTime() - b.getTime()) / 86400000); }
function inRange(t, a, b) { return !!(a && b) && t >= a.getTime() && t <= b.getTime(); }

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

function cleanRecords(list) {
    var out = [];
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (!r || !r.start) continue;
        var s = String(r.start).trim();
        var e = (r.end === undefined || r.end === null) ? "" : String(r.end).trim();
        if (s.length !== 10) continue;
        if (e.length !== 10) e = "";
        if (e && s > e) { var tmp = s; s = e; e = tmp; }
        out.push({ start: s, end: e });
    }
    out.sort(function (a, b) {
        if (a.start !== b.start) return a.start < b.start ? -1 : 1;
        var ae = a.end || "9999-12-31", be = b.end || "9999-12-31";
        return ae < be ? -1 : (ae > be ? 1 : 0);
    });
    var merged = [];
    var todayK = fmt(todayDate());
    for (var k = 0; k < out.length; k++) {
        var cur = out[k];
        if (!merged.length) { merged.push({ start: cur.start, end: cur.end }); continue; }
        var last = merged[merged.length - 1];
        var lastEnd = last.end || (todayK > last.start ? todayK : last.start);
        if (cur.start <= addStr(lastEnd, 1)) {
            if (!last.end) {
                if (cur.end && cur.end > todayK) last.end = cur.end;
            } else if (!cur.end) {
                last.end = "";
            } else if (cur.end > last.end) {
                last.end = cur.end;
            }
        } else {
            merged.push({ start: cur.start, end: cur.end });
        }
    }
    return merged;
}

function autoCycle(records) {
    var a = cleanRecords(records);
    if (a.length < 2) return 0;
    var gaps = [];
    for (var i = 1; i < a.length; i++) {
        var g = diffDays(toDate(a[i].start), toDate(a[i - 1].start));
        if (g >= 18 && g <= 60) gaps.push(g);
    }
    gaps = gaps.slice(-6);
    if (!gaps.length) return 0;
    var sum = 0;
    for (var j = 0; j < gaps.length; j++) sum += gaps[j];
    return Math.round(sum / gaps.length);
}

async function loadModel() {
    var rec = await readJson(REC_PATH, null);
    var cfg = await readJson(CFG_PATH, {});
    var cycle = Number(cfg && cfg.cycleLength) || 0;
    var len = Number(cfg && cfg.periodLength) || 6;
    var records = null;
    var needSave = false;
    var haveRec = !!(rec && Array.isArray(rec.records));
    if (haveRec) {
        records = cleanRecords(rec.records);
    } else {
        var old = await readJson(OLD_REC_PATH, null);
        if (old && Array.isArray(old.records) && old.records.length) {
            records = cleanRecords(old.records);
        } else {
            records = [];
        }
        needSave = true;
    }
    if (!haveRec) {
        var log = await readJson(LOG_PATH, { starts: [] });
        var starts = (log && Array.isArray(log.starts)) ? log.starts.slice().sort() : [];
        var todayK = fmt(todayDate());
        for (var i = 0; i < starts.length; i++) {
            var sk = String(starts[i] || "").trim();
            if (sk.length !== 10) continue;
            var covered = false;
            for (var j = 0; j < records.length; j++) {
                if (sk >= records[j].start && sk <= (records[j].end || todayK)) { covered = true; break; }
            }
            if (covered) continue;
            var ek = addStr(sk, len - 1);
            if (ek > todayK) ek = todayK;
            if (ek < sk) ek = sk;
            records.push({ start: sk, end: ek });
            needSave = true;
        }
    }
    records = cleanRecords(records);
    if (needSave) {
        try { await writeJson(REC_PATH, { records: records }); } catch (e) {}
    }
    if (!cycle) cycle = autoCycle(records) || 28;
    var daily = await readJson(DAILY_PATH, {});
    if (!daily || typeof daily !== "object" || Array.isArray(daily)) daily = {};
    var acfg = await readJson(AI_CFG_PATH, {});
    if (!acfg || typeof acfg !== "object" || Array.isArray(acfg)) acfg = {};
    return {
        records: records, cycle: cycle, len: len, cycleText: String(cycle), lenText: String(len),
        daily: daily, err: null,
        cardText: acfg.character_card_name ? String(acfg.character_card_name) : "",
        chatText: acfg.chat_title ? String(acfg.chat_title) : ""
    };
}

async function saveRecords(records) {
    await writeJson(REC_PATH, { records: records });
    var starts = [];
    for (var i = 0; i < records.length; i++) starts.push(records[i].start);
    await writeJson(LOG_PATH, { starts: starts });
}

async function saveConfig(cycle, len) {
    await writeJson(CFG_PATH, { cycleLength: cycle, periodLength: len });
}

var aiChain = Promise.resolve();
function saveAiCfg(key, value) {
    aiChain = aiChain.then(function () { return writeAiKey(key, value); }).catch(function () {});
    return aiChain;
}

async function writeAiKey(key, value) {
    var cfg = await readJson(AI_CFG_PATH, {});
    if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) cfg = {};
    var v = String(value === undefined || value === null ? "" : value).trim();
    if (v) cfg[key] = v;
    else delete cfg[key];
    await writeJson(AI_CFG_PATH, cfg);
}

function calc(model) {
    var today = todayDate();
    var a = cleanRecords(model.records);
    var recs = [];
    for (var i = 0; i < a.length; i++) {
        recs.push({ start: a[i].start, end: a[i].end, s: toDate(a[i].start), e: toDate(a[i].end || fmt(today)) });
    }
    var cycle = Number(model.cycle) || 28;
    var len = Number(model.len) || 6;
    var preds = [], predStart = null, predEnd = null, ovuS = null, ovuE = null, ovuD = null;
    if (recs.length) {
        var limit = addDays(today, cycle * 2);
        var last = recs[0];
        for (var q = 1; q < recs.length; q++) { if (recs[q].s.getTime() > last.s.getTime()) last = recs[q]; }
        var p = addDays(last.s, cycle);
        var guard = 0;
        while (p.getTime() <= limit.getTime() && guard < 80) {
            guard++;
            var pe = addDays(p, len - 1);
            var overlap = false;
            for (var k = 0; k < recs.length; k++) {
                var r = recs[k];
                if (p.getTime() <= r.e.getTime() && pe.getTime() >= r.s.getTime()) { overlap = true; break; }
            }
            if (!overlap) preds.push({ s: p, e: pe });
            p = addDays(p, cycle);
        }
        var nxt = null;
        for (var m = 0; m < preds.length; m++) {
            if (preds[m].e.getTime() >= today.getTime()) { nxt = preds[m]; break; }
        }
        if (!nxt && preds.length) nxt = preds[preds.length - 1];
        if (nxt) {
            predStart = nxt.s;
            predEnd = nxt.e;
            ovuD = addDays(predStart, -14);
            ovuS = addDays(ovuD, -2);
            ovuE = addDays(ovuD, 2);
        }
    }
    return {
        today: today, recs: recs, preds: preds,
        predStart: predStart, predEnd: predEnd,
        ovuS: ovuS, ovuE: ovuE, ovuD: ovuD,
        cycle: cycle, len: len
    };
}

function cellTone(t, cal) {
    var i;
    for (i = 0; i < cal.recs.length; i++) {
        var r = cal.recs[i];
        if (t >= r.s.getTime() && t <= r.e.getTime()) {
            return (t <= cal.today.getTime())
                ? { bg: C_PERIOD, fg: "#FFFFFF", bold: true }
                : { bg: C_PRED, fg: C_PRED_FG, bold: false };
        }
    }
    for (i = 0; i < cal.preds.length; i++) {
        if (inRange(t, cal.preds[i].s, cal.preds[i].e)) return { bg: C_PRED, fg: C_PRED_FG, bold: false };
    }
    if (cal.ovuD && t === cal.ovuD.getTime()) return { bg: C_OVUD, fg: C_OVUD_FG, bold: true };
    if (inRange(t, cal.ovuS, cal.ovuE)) return { bg: C_OVU, fg: C_OVU_FG, bold: false };
    return null;
}

function statusLine(model, cal) {
    var t = cal.today;
    if (!cal.recs.length) return { big: "还没记录", small: "点日历上经期第一天开始标" };
    var i;
    for (i = 0; i < cal.recs.length; i++) {
        var r = cal.recs[i];
        if (t >= r.s.getTime() && t <= r.e.getTime()) {
            return { big: "今天经期第 " + (diffDays(t, r.s) + 1) + " 天", small: r.end ? ("这段 " + r.start + " 到 " + r.end) : ("从 " + r.start + " 开始，还没记结束") };
        }
    }
    if (cal.ovuD && t === cal.ovuD.getTime()) return { big: "今天排卵日", small: "预计 " + fmt(cal.ovuD) };
    for (i = 0; i < cal.preds.length; i++) {
        var p = cal.preds[i];
        if (inRange(t, p.s, p.e)) return { big: "今天预测经期第 " + (diffDays(t, p.s) + 1) + " 天", small: "按周期估的，还没实际记" };
    }
    if (inRange(t, cal.ovuS, cal.ovuE)) return { big: "今天排卵期第 " + (diffDays(t, cal.ovuS) + 1) + " 天", small: "从 " + fmt(cal.ovuS) + " 到 " + fmt(cal.ovuE) };
    var dPer = cal.predStart ? diffDays(cal.predStart, t) : null;
    var dOvu = cal.ovuS ? diffDays(cal.ovuS, t) : null;
    if (dOvu !== null && dOvu > 0 && (dPer === null || dOvu < dPer)) {
        return { big: "距排卵期还有 " + dOvu + " 天", small: "预计 " + fmt(cal.ovuS) };
    }
    if (dPer !== null) {
        return { big: "距经期还有 " + Math.max(dPer, 0) + " 天", small: "预计 " + fmt(cal.predStart) };
    }
    return { big: "—", small: "" };
}

function findRec(records, d) {
    var k = fmt(d);
    for (var i = 0; i < records.length; i++) {
        var r = records[i];
        var ek = r.end || fmt(todayDate());
        if (k >= r.start && k <= ek) {
            return { i: i, r: r, pos: (k === r.start) ? "start" : ((r.end && k === r.end) ? "end" : "mid") };
        }
    }
    if (records.length) {
        var lr = records[records.length - 1];
        if (lr.end) {
            var g = diffDays(d, toDate(lr.end));
            if (g >= 1 && g <= 5) return { i: records.length - 1, r: lr, pos: "after", gap: g };
        }
    }
    return null;
}

function makeDialog(model, d, hit) {
    var k = fmt(d);
    if (!hit) {
        return {
            date: k, idx: -1, kind: "begin",
            title: k,
            text: "从这天开始记一段经期？没到的日子先按预测显示",
            ok: "标记开始"
        };
    }
    if (hit.pos === "start") {
        return {
            date: k, idx: hit.i, kind: "unmark",
            title: k,
            text: "取消这天的开始标记？整段会退回预测经期",
            ok: "取消标记"
        };
    }
    if (hit.pos === "end") {
        return {
            date: k, idx: hit.i, kind: "unend",
            title: k,
            text: "取消这天的结束标记？结束日退到前一天",
            ok: "取消结束"
        };
    }
    if (hit.pos === "mid") {
        return {
            date: k, idx: hit.i, kind: "end",
            title: k,
            text: "把这天作为经期最后一天？",
            ok: "标记结束"
        };
    }
    return {
        date: k, idx: hit.i, kind: "extend",
        title: k,
        text: "把经期延长到这天？",
        ok: "标记结束"
    };
}

function applyDialog(model, dlg) {
    var k = dlg.date;
    var arr = [];
    for (var i = 0; i < model.records.length; i++) {
        arr.push({ start: model.records[i].start, end: model.records[i].end });
    }
    if (dlg.kind === "begin") {
        arr.push({ start: k, end: addStr(k, model.len - 1) });
    } else if (dlg.idx >= 0 && dlg.idx < arr.length) {
        if (dlg.kind === "unmark") arr.splice(dlg.idx, 1);
        else if (dlg.kind === "unend") arr[dlg.idx].end = addStr(k, -1);
        else arr[dlg.idx].end = k;
    }
    arr = cleanRecords(arr);
    return arr;
}

async function commitDialog(model, dlg) {
    var arr = applyDialog(model, dlg);
    await saveRecords(arr);
    return arr;
}

function legendItem(UI, color, label) {
    return UI.Row({ spacing: 4, verticalAlignment: "center" }, [
        UI.Box({ width: 10, height: 10, background: color, backgroundShape: { type: "circle" } }),
        UI.Text({ text: label, fontSize: 12, color: C_SUB })
    ]);
}

var SYM = {
    flow: { title: "血量", txt: ["", "少", "中", "多"], bg: ["", "#FFD1DC", "#FF9AAF", "#E85A7C"], fg: ["", "#7A2C42", "#FFFFFF", "#FFFFFF"] },
    pain: { title: "疼痛", txt: ["", "轻", "中", "重"], bg: ["", "#FFE0BF", "#F9B26A", "#E07B2E"], fg: ["", "#8A5416", "#FFFFFF", "#FFFFFF"] },
    mood: { title: "心情", txt: ["", "差", "一般", "好"], bg: ["", "#2E5B7D", "#6FA5CB", "#C6DEEE"], fg: ["", "#FFFFFF", "#FFFFFF", "#1F4363"] }
};
var MOOD_FACE = ["-_-", "T_T", "•_•", "^_^"];
function Screen(ctx) {
    var UI = ctx.UI;
    var dataPair = ctx.useState("moonlog_data", null);
    var data = dataPair[0];
    var setData = dataPair[1];
    var viewPair = ctx.useState("moonlog_view", null);
    var view = viewPair[0];
    var setView = viewPair[1];
    var dlgPair = ctx.useState("moonlog_dlg", null);
    var dlg = dlgPair[0];
    var setDlg = dlgPair[1];
    var selPair = ctx.useState("moonlog_selday", null);
    var selDay = selPair[0];
    var setSelDay = selPair[1];
    var guard = ctx.useRef("moonlog_guard", { loading: false, loaded: false });

    var viewRef = ctx.useRef("moonlog_viewref", null);
    var today = todayDate();
    if (!view) view = { y: today.getFullYear(), m: today.getMonth() };
    viewRef.current = view;

    function loadNow() {
        if (guard.current.loading || guard.current.loaded) return Promise.resolve();
        guard.current.loading = true;
        return loadModel().then(function (d) {
            guard.current.loading = false;
            guard.current.loaded = true;
            setData(d);
        }).catch(function (e) {
            guard.current.loading = false;
            guard.current.loaded = true;
            if (ctx.reportError) ctx.reportError(e);
            setData({ records: [], cycle: 28, len: 6, cycleText: "28", lenText: "6", daily: {}, cardText: "", chatText: "", err: "读不到数据" });
        });
    }

    if (!data && !guard.current.loading) loadNow();
    var model = data || { records: [], cycle: 28, len: 6, cycleText: "28", lenText: "6", daily: {}, cardText: "", chatText: "", err: null };

    function withModel(patch) {
        var o = {
            records: model.records, cycle: model.cycle, len: model.len,
            cycleText: model.cycleText, lenText: model.lenText, daily: model.daily,
            cardText: model.cardText || "", chatText: model.chatText || "", err: model.err
        };
        for (var k in patch) { if (patch.hasOwnProperty(k)) o[k] = patch[k]; }
        return o;
    }
    var cal = calc(model);
    var st = statusLine(model, cal);

    function goPrev() {
        var m = view.m - 1, y = view.y;
        if (m < 0) { m = 11; y = y - 1; }
        setView({ y: y, m: m });
    }
    function goNext() {
        var m = view.m + 1, y = view.y;
        if (m > 11) { m = 0; y = y + 1; }
        setView({ y: y, m: m });
    }
    function goToday() {
        setView({ y: today.getFullYear(), m: today.getMonth() });
    }
    function reload() {
        setData(null);
        guard.current.loading = false;
        guard.current.loaded = false;
    }
    function onCycleChange(v) {
        var t = String(v).replace(/[^0-9]/g, "");
        var n = parseInt(t, 10);
        var next = withModel({ cycleText: t, err: null });
        if (n >= 15 && n <= 60) {
            next.cycle = n;
            saveConfig(n, model.len).catch(function () {});
        }
        setData(next);
    }
    function onLenChange(v) {
        var t = String(v).replace(/[^0-9]/g, "");
        var n = parseInt(t, 10);
        var next = withModel({ lenText: t, err: null });
        if (n >= 1 && n <= 15) {
            next.len = n;
            saveConfig(model.cycle, n).catch(function () {});
        }
        setData(next);
    }
    function onCardChange(v) {
        setData(withModel({ cardText: String(v) }));
        saveAiCfg("character_card_name", v).catch(function () {});
    }
    function onChatChange(v) {
        setData(withModel({ chatText: String(v) }));
        saveAiCfg("chat_title", v).catch(function () {});
    }
    var todayKey = fmt(today);
    var curKey = selDay || todayKey;
    var curRec = (model.daily && model.daily[curKey]) ? model.daily[curKey] : {};
    var isTodaySel = (curKey === todayKey);
    var inPeriodSel = false;
    for (var pi = 0; pi < model.records.length; pi++) {
        var pr = model.records[pi];
        if (curKey >= pr.start && curKey <= (pr.end || todayKey)) inPeriodSel = true;
    }
    function curTitle() {
        if (isTodaySel) return "今天什么感觉";
        var pp = String(curKey).split("-");
        return Number(pp[1]) + "月" + Number(pp[2]) + "日什么感觉";
    }
    function stepDay(n) {
        var nk = addStr(curKey, n);
        if (nk > todayKey) {
            if (ctx.showToast) ctx.showToast("还没到那天");
            return;
        }
        setSelDay(nk === todayKey ? null : nk);
    }
    function onSym(key, val) {
        onSymAt(curKey, key, val);
    }
    function onSymAt(k, key, val) {
        if (k > todayKey) {
            if (ctx.showToast) ctx.showToast("还没到那天");
            return;
        }
        if (!data) {
            if (ctx.showToast) ctx.showToast("数据已读取！请再次记录");
            return;
        }
        var src = (model.daily && model.daily[k]) ? model.daily[k] : {};
        var cur = { flow: src.flow || 0, pain: src.pain || 0, mood: src.mood || 0 };
        cur[key] = (cur[key] === val) ? 0 : val;
        var nd = {};
        if (model.daily) {
            for (var kk in model.daily) {
                if (model.daily.hasOwnProperty(kk)) nd[kk] = model.daily[kk];
            }
        }
        if (cur.flow || cur.pain || cur.mood) nd[k] = cur;
        else delete nd[k];
        setData(withModel({ daily: nd, err: model.err }));
        var parts = [];
        if (cur.flow) parts.push("血量" + SYM.flow.txt[cur.flow]);
        if (cur.pain) parts.push("疼痛" + SYM.pain.txt[cur.pain]);
        if (cur.mood) parts.push("心情" + SYM.mood.txt[cur.mood]);
        var tip = parts.length ? (k.slice(5) + "：" + parts.join("、")) : (k.slice(5) + " 清空了");
        writeJson(DAILY_PATH, nd).then(function () {
            if (ctx.showToast) ctx.showToast(tip);
        }).catch(function (e) {
            if (ctx.reportError) ctx.reportError(e);
            if (ctx.showToast) ctx.showToast("没写进去，再点一次");
        });
    }
    function symRow(key) {
        var cfg = SYM[key];
        var sel = curRec[key] || 0;
        var label = cfg.title;
        if (key === "mood") label = cfg.title + " " + MOOD_FACE[sel];
        var cells = [];
        var order = (key === "mood") ? [3, 2, 1] : [1, 2, 3];
        for (var oi = 0; oi < order.length; oi++) {
            var si = order[oi];
            var on = sel === si;
            cells.push(UI.Row({
                weight: 1,
                height: 34,
                background: on ? cfg.bg[si] : "#F6F1F3",
                backgroundShape: { type: "rounded", cornerRadius: 10 },
                horizontalArrangement: "center",
                verticalAlignment: "center",
                onClick: (function (k2, v2) { return function () { onSym(k2, v2); }; })(key, si),
                content: [UI.Text({
                    text: cfg.txt[si],
                    fontSize: 13,
                    fontWeight: on ? "bold" : "normal",
                    color: on ? cfg.fg[si] : "#8A8388"
                })]
            }));
        }
        var head = UI.Row({ fillMaxWidth: true, verticalAlignment: "center", height: 22, horizontalArrangement: "spaceBetween" }, [
            UI.Text({ text: label, fontSize: 13, color: C_TEXT }),
            UI.Text({ text: sel ? cfg.txt[sel] : "未记", fontSize: 11, color: "#B0A9AD" })
        ]);
        return UI.Column({ fillMaxWidth: true, spacing: 6 }, [head, UI.Row({ fillMaxWidth: true, spacing: 8 }, cells)]);
    }
    var symHead = UI.Row({ fillMaxWidth: true, verticalAlignment: "center" }, [
        UI.IconButton({ onClick: function () { stepDay(-1); }, icon: "arrowBack" }),
        UI.Text({ text: curTitle(), fontSize: 12, fontWeight: "bold", color: "#4A4548", textAlign: "center", weight: 1 }),
        UI.IconButton({ onClick: function () { stepDay(1); }, icon: "arrowForward" })
    ]);
    var symNote = null;
    if (!isTodaySel) {
        symNote = UI.Row({ fillMaxWidth: true, verticalAlignment: "center", horizontalArrangement: "spaceBetween" }, [
            UI.Text({ text: inPeriodSel ? "这天在经期里" : "这天不在预测期", fontSize: 11, color: "#B0A9AD" }),
            UI.Row({ onClick: function () { setSelDay(null); }, paddingHorizontal: 8, paddingVertical: 4 }, [UI.Text({ text: "回今天", fontSize: 11, color: C_PERIOD })])
        ]);
    } else if (!inPeriodSel) {
        symNote = UI.Row({ fillMaxWidth: true }, [UI.Text({ text: "这天不在预测期", fontSize: 11, color: "#B0A9AD" })]);
    }
    var symCard = UI.Card({
        fillMaxWidth: true,
        containerColor: "#FFFFFF",
        shape: { type: "rounded", cornerRadius: 16 }
    }, [
        UI.Column({ padding: { horizontal: 16, vertical: 12 }, spacing: 10, fillMaxWidth: true }, [
            symHead,
            symNote,
            symRow("flow"),
            symRow("pain"),
            symRow("mood")
        ].filter(Boolean))
    ]);
    function onDayTap(d) {
        if (d.getTime() > today.getTime()) {
            if (ctx.showToast) ctx.showToast("还没到，不能标");
            return;
        }
        setSelDay(fmt(d));
        var nd = makeDialog(model, d, findRec(model.records, d));
        nd.mode = "period";
        setDlg(nd);
    }
    function onConfirm() {
        var cur = dlg;
        if (!cur) return;
        var arr = applyDialog(model, cur);
        var p = saveRecords(arr);
        setDlg(null);
        setData(withModel({ records: arr, err: null }));
        p.then(function () {
            if (ctx.showToast) ctx.showToast(cur.ok + "，已存");
        }).catch(function (e) {
            if (ctx.reportError) ctx.reportError(e);
            if (ctx.showToast) ctx.showToast("没写进去，再点一次");
        });
    }
    function onDismiss() { setDlg(null); }

    var header = UI.Row({
        fillMaxWidth: true,
        verticalAlignment: "center",
        horizontalArrangement: "spaceBetween"
    }, [
        UI.Text({ text: view.y + "年" + (view.m + 1) + "月", fontSize: 20, fontWeight: "bold", color: C_TEXT }),
        UI.Row({ spacing: 8, verticalAlignment: "center" }, [
            UI.IconButton({
                onClick: goPrev,
                icon: "arrowBack"
            }),
            UI.IconButton({
                onClick: goNext,
                icon: "arrowForward"
            })
        ])
    ]);

    var weekNames = ["日", "一", "二", "三", "四", "五", "六"];
    var weekCells = [];
    for (var wi = 0; wi < 7; wi++) {
        weekCells.push(UI.Row({
            weight: 1, height: 20,
            horizontalArrangement: "center",
            verticalAlignment: "center"
        }, [UI.Text({ text: weekNames[wi], fontSize: 12, color: C_SUB })]));
    }
    var weekBar = UI.Row({ fillMaxWidth: true, spacing: 4 }, weekCells);

    var first = new Date(view.y, view.m, 1);
    var startPad = first.getDay();
    var dayCount = new Date(view.y, view.m + 1, 0).getDate();
    var slots = [];
    var pi;
    for (pi = 0; pi < startPad; pi++) slots.push(null);
    for (var dd = 1; dd <= dayCount; dd++) slots.push(new Date(view.y, view.m, dd));
    while (slots.length % 7 !== 0) slots.push(null);

    var weekRows = [];
    for (var w = 0; w < slots.length / 7; w++) {
        var cells = [];
        for (var ci = 0; ci < 7; ci++) {
            var d = slots[w * 7 + ci];
            if (!d) {
                cells.push(UI.Row({ weight: 1, height: 44 }, []));
                continue;
            }
            var t = d.getTime();
            var tone = cellTone(t, cal);
            var isToday = t === today.getTime();
            var isPending = dlg && dlg.date === fmt(d);
            if (isToday && !isPending) {
                var frameC = tone ? tone.bg : "#E0A800";
                cells.push(UI.Row({
                    weight: 1,
                    height: 44,
                    background: frameC,
                    backgroundShape: { type: "rounded", cornerRadius: 14 },
                    onClick: (function (day) { return function () { onDayTap(day); }; })(d),
                    content: [UI.Column({
                        fillMaxWidth: true,
                        padding: { horizontal: 2, vertical: 2 },
                        content: [UI.Row({
                            fillMaxWidth: true,
                            height: 40,
                            background: "#FFFFFF",
                            backgroundShape: { type: "rounded", cornerRadius: 12 },
                            horizontalArrangement: "center",
                            verticalAlignment: "center",
                            content: [UI.Text({
                                text: String(d.getDate()),
                                fontSize: 14,
                                fontWeight: "bold",
                                color: frameC
                            })]
                        })]
                    })]
                }));
                continue;
            }
            var bg = tone ? tone.bg : "#00000000";
            var fg = tone ? tone.fg : "#3A3538";
            if (isPending) { bg = "#FFF2B8"; fg = "#8A6300"; }
            var cellProps = {
                weight: 1,
                height: 44,
                background: bg,
                backgroundShape: { type: "rounded", cornerRadius: 14 },
                horizontalArrangement: "center",
                verticalAlignment: "center",
                onClick: (function (day) { return function () { onDayTap(day); }; })(d),
                content: [UI.Text({
                    text: String(d.getDate()),
                    fontSize: 14,
                    fontWeight: (tone && tone.bold) || isPending ? "bold" : "normal",
                    color: fg
                })]
            };
            cells.push(UI.Row(cellProps));
        }
        weekRows.push(UI.Row({ fillMaxWidth: true, spacing: 4 }, cells));
    }

    var legend = UI.Row({ fillMaxWidth: true, spacing: 12 }, [
        legendItem(UI, C_PERIOD, "经期"),
        legendItem(UI, C_PRED, "预测经期"),
        legendItem(UI, C_OVU, "排卵期"),
        legendItem(UI, C_OVUD, "排卵日")
    ]);

    var settings = UI.Card({
        fillMaxWidth: true,
        containerColor: "#FFFFFF",
        shape: { type: "rounded", cornerRadius: 16 }
    }, [
        UI.Column({ padding: { horizontal: 16, vertical: 12 }, spacing: 2, fillMaxWidth: true }, [
            UI.Row({ fillMaxWidth: true, verticalAlignment: "center", height: 22 }, [
                UI.Text({ text: "周期设置", fontSize: 12, fontWeight: "bold", color: "#4A4548" })
            ]),
            UI.Row({ fillMaxWidth: true, verticalAlignment: "center", height: 56, horizontalArrangement: "spaceBetween" }, [
                UI.Text({ text: "周期长度", fontSize: 13, color: C_TEXT }),
                UI.Row({ spacing: 6, verticalAlignment: "center" }, [
                    UI.Box({ width: 76, height: 56 }, [UI.TextField({ value: model.cycleText, onValueChange: onCycleChange, singleLine: true, style: { fontSize: 14 } })]),
                    UI.Text({ text: "天", fontSize: 12, color: C_SUB })
                ])
            ]),
            UI.Row({ fillMaxWidth: true, height: 1, background: "#F3EDEF" }, []),
            UI.Row({ fillMaxWidth: true, verticalAlignment: "center", height: 56, horizontalArrangement: "spaceBetween" }, [
                UI.Text({ text: "经期天数", fontSize: 13, color: C_TEXT }),
                UI.Row({ spacing: 6, verticalAlignment: "center" }, [
                    UI.Box({ width: 76, height: 56 }, [UI.TextField({ value: model.lenText, onValueChange: onLenChange, singleLine: true, style: { fontSize: 14 } })]),
                    UI.Text({ text: "天", fontSize: 12, color: C_SUB })
                ])
            ])
        ])
    ]);
    var aiCard = UI.Card({
        fillMaxWidth: true,
        containerColor: "#FFFFFF",
        shape: { type: "rounded", cornerRadius: 16 }
    }, [
        UI.Column({ padding: { horizontal: 16, vertical: 12 }, spacing: 2, fillMaxWidth: true }, [
            UI.Row({ fillMaxWidth: true, verticalAlignment: "center", height: 22 }, [
                UI.Text({ text: "AI 设置", fontSize: 12, fontWeight: "bold", color: "#4A4548" })
            ]),
            UI.Text({ text: "填角色卡名和对话标题，提醒就发到那条对话里。留空不发。", fontSize: 11, color: "#B0A9AD" }),
            UI.Row({ fillMaxWidth: true, verticalAlignment: "center", height: 52, horizontalArrangement: "spaceBetween" }, [
                UI.Text({ text: "角色卡名", fontSize: 13, color: C_TEXT }),
                UI.Box({ width: 150, height: 48 }, [UI.TextField({ value: model.cardText, onValueChange: onCardChange, singleLine: true, style: { fontSize: 14 } })])
            ]),
            UI.Row({ fillMaxWidth: true, height: 1, background: "#F3EDEF" }, []),
            UI.Row({ fillMaxWidth: true, verticalAlignment: "center", height: 52, horizontalArrangement: "spaceBetween" }, [
                UI.Text({ text: "对话标题", fontSize: 13, color: C_TEXT }),
                UI.Box({ width: 150, height: 48 }, [UI.TextField({ value: model.chatText, onValueChange: onChatChange, singleLine: true, style: { fontSize: 14 } })])
            ])
        ])
    ]);
    var infoCard = UI.Card({
        fillMaxWidth: true,
        containerColor: "#FFFFFF",
        shape: { type: "rounded", cornerRadius: 16 }
    }, [
        UI.Column({ padding: 14, spacing: 4, fillMaxWidth: true }, [
            UI.Text({ text: st.big, fontSize: 18, fontWeight: "bold", color: C_TEXT }),
            UI.Text({ text: st.small, fontSize: 12, color: C_SUB }),
            UI.Text({
                text: "上一段 " + (cal.recs.length ? (cal.recs[cal.recs.length - 1].start + " → " + (cal.recs[cal.recs.length - 1].end || "进行中")) : "无") +
                    " · 周期 " + cal.cycle + " 天",
                fontSize: 11,
                color: "#B0A9AD"
            })
        ])
    ]);

    var footer = UI.Column({ fillMaxWidth: true, spacing: 6 }, [
        UI.Row({ spacing: 8, verticalAlignment: "center" }, [
            UI.OutlinedButton({
                onClick: goToday,
                height: 36,
                shape: { type: "rounded", cornerRadius: 10 },
                contentPadding: { horizontal: 14 }
            }, [UI.Text({ text: "回到本月", fontSize: 13, color: "#4A4548" })]),
            UI.Text({ text: model.err ? model.err : "点日期可以标记或取消", fontSize: 11, color: "#B0A9AD" })
        ])
    ]);
    var body = [];
    body.push(header);
    if (!data) {
        body.push(UI.Spacer({ height: 8 }));
        body.push(UI.OutlinedButton({
            onClick: loadNow,
            height: 36,
            shape: { type: "rounded", cornerRadius: 10 },
            contentPadding: { horizontal: 14 }
        }, [UI.Text({ text: "还没读到数据，点这里读一次", fontSize: 13, color: "#4A4548" })]));
    }
    body.push(UI.Spacer({ height: 10 }));
    body.push(weekBar);
    body.push(UI.Spacer({ height: 6 }));
    for (var ri = 0; ri < weekRows.length; ri++) {
        body.push(weekRows[ri]);
        if (ri < weekRows.length - 1) body.push(UI.Spacer({ height: 4 }));
    }
    body.push(UI.Spacer({ height: 14 }));
    body.push(legend);
    body.push(UI.Spacer({ height: 12 }));
    body.push(symCard);
    body.push(UI.Spacer({ height: 12 }));
    body.push(settings);
    body.push(UI.Spacer({ height: 12 }));
    body.push(aiCard);
    body.push(UI.Spacer({ height: 14 }));
    body.push(infoCard);
    body.push(UI.Spacer({ height: 10 }));
    body.push(footer);
    body.push(UI.Spacer({ height: 28 }));

    var dlgNode = null;
    if (dlg) {
        var dk = dlg.date;
        var dsrc = (model.daily && model.daily[dk]) ? model.daily[dk] : {};
        var dParts = [];
        if (dsrc.flow) dParts.push("血量" + SYM.flow.txt[dsrc.flow]);
        if (dsrc.pain) dParts.push("疼痛" + SYM.pain.txt[dsrc.pain]);
        if (dsrc.mood) dParts.push("心情" + SYM.mood.txt[dsrc.mood]);
        var dSum = dParts.length ? ("这天记的：" + dParts.join("、")) : "这天还没记";
        var dTitle = Number(dk.slice(5, 7)) + "月" + Number(dk.slice(8, 10)) + "日";
        var dlgRow = function (key) {
            var cfg = SYM[key];
            var sel = dsrc[key] || 0;
            var order2 = (key === "mood") ? [3, 2, 1] : [1, 2, 3];
            var cells2 = [];
            for (var q = 0; q < order2.length; q++) {
                var sv = order2[q];
                var on2 = (sel === sv);
                cells2.push(UI.Row({
                    weight: 1,
                    height: 32,
                    background: on2 ? cfg.bg[sv] : "#F6F1F3",
                    backgroundShape: { type: "rounded", cornerRadius: 10 },
                    horizontalArrangement: "center",
                    verticalAlignment: "center",
                    onClick: (function (k3, s3) { return function () { onSymAt(dk, k3, s3); }; })(key, sv),
                    content: [UI.Text({
                        text: cfg.txt[sv],
                        fontSize: 13,
                        fontWeight: on2 ? "bold" : "normal",
                        color: on2 ? cfg.fg[sv] : "#8A8388"
                    })]
                }));
            }
            return UI.Column({ fillMaxWidth: true, spacing: 5 }, [
                UI.Text({ text: cfg.title, fontSize: 12, color: C_TEXT }),
                UI.Row({ fillMaxWidth: true, spacing: 8 }, cells2)
            ]);
        };
        if (dlg.mode === "daily") {
            dlgNode = UI.AlertDialog({
                title: dTitle + "状态记录",
                content: UI.Column({ fillMaxWidth: true, spacing: 10 }, [dlgRow("flow"), dlgRow("pain"), dlgRow("mood")]),
                confirmText: "好了",
                dismissText: "返回",
                onConfirm: function () { setDlg(null); },
                onDismiss: function () { setDlg(dlg.back || null); },
                onDismissRequest: function () { setDlg(null); },
                closeOnConfirm: true,
                closeOnDismiss: true,
                closeOnDismissRequest: true
            });
        } else {
            dlgNode = UI.AlertDialog({
                title: dlg.title,
                text: dlg.text,
                content: UI.Column({ fillMaxWidth: true, spacing: 8 }, [
                    UI.Text({ text: dSum, fontSize: 12, color: C_SUB }),
                    UI.Row({ fillMaxWidth: true, horizontalArrangement: "end" }, [
                        UI.Row({ onClick: function () { setDlg({ mode: "daily", date: dk, back: dlg }); }, paddingHorizontal: 8, paddingVertical: 4 }, [
                            UI.Text({ text: "记录这天的状态 →", fontSize: 12, color: C_PERIOD })
                        ])
                    ])
                ]),
                confirmText: dlg.ok,
                dismissText: "取消",
                onConfirm: onConfirm,
                onDismiss: onDismiss,
                onDismissRequest: onDismiss,
                closeOnConfirm: true,
                closeOnDismiss: true,
                closeOnDismissRequest: true
            });
        }
    }

    return UI.Box({
        fillMaxSize: true,
        background: "#FDF7F8"
    }, [UI.LazyColumn({
        fillMaxSize: true,
        spacing: 10,
        padding: { horizontal: 14, vertical: 12 },
        onLoad: async function () { await loadNow(); }
    }, body), dlgNode].filter(Boolean));
}

module.exports = { Screen: Screen, default: Screen };