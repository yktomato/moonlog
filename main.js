/*
METADATA
{
    "name": "moonlog",
    "display_name": { "zh": "月相", "en": "Moonlog" },
    "description": { "zh": "经期记录，像记月相一样。本地文件保存，不上传。", "en": "Period log, kept like moon phases. Stored locally, never uploaded." },
    "enabledByDefault": true,
    "category": "Life",
    "tools": [
        {
            "name": "moonlog_status",
            "description": { "zh": "查看当前周期状态：今天第几天、距下次还有几天。", "en": "Show current cycle status: day index and days until next period." },
            "parameters": []
        }
    ]
}
*/

const DATA_DIR = '/storage/emulated/0/Download/moonlog/data';
const STATE_PATH = DATA_DIR + '/state.json';
const LOG_PATH = DATA_DIR + '/log.json';

const DEFAULT_STATE = { startDate: '2026-12-02', cycleLength: 28, periodLength: 5 };

async function readJson(path, fallback) {
    try {
        const info = await Files.exists(path);
        if (!info || !info.exists) return fallback;
        const data = await Files.read(path);
        const text = typeof data === 'string' ? data : data.content;
        const parsed = JSON.parse(text);
        return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (e) {
        return fallback;
    }
}

async function writeJson(path, value) {
    try {
        await Files.mkdir(DATA_DIR, true);
    } catch (e) {
    }
    await Files.write(path, JSON.stringify(value, null, 2));
}

function pad2(n) {
    return n < 10 ? '0' + n : String(n);
}

function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function addDays(dateStr, n) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function daysBetween(a, b) {
    const t1 = new Date(a + 'T00:00:00').getTime();
    const t2 = new Date(b + 'T00:00:00').getTime();
    return Math.round((t2 - t1) / 86400000);
}

async function loadRaw() {
    const state = Object.assign({}, DEFAULT_STATE, await readJson(STATE_PATH, {}));
    const log = await readJson(LOG_PATH, { starts: [] });
    if (!Array.isArray(log.starts)) log.starts = [];
    if (log.starts.length === 0) log.starts = [state.startDate];
    log.starts.sort();
    return { state, log };
}

async function computeStatus() {
    const { state, log } = await loadRaw();
    const today = todayStr();
    const lastStart = log.starts[log.starts.length - 1];
    const cycle = Number(state.cycleLength) || 28;
    const periodLen = Number(state.periodLength) || 5;

    const sinceLast = daysBetween(lastStart, today);
    let dayIndex = sinceLast + 1;
    let untilNext = cycle - sinceLast;
    let phase = '';

    if (sinceLast < 0) {
        phase = '还没开始';
        dayIndex = 0;
        untilNext = -sinceLast;
    } else if (dayIndex <= periodLen) {
        phase = '第 ' + dayIndex + ' 天';
    } else if (untilNext > 0) {
        phase = '第 ' + dayIndex + ' 天';
    } else {
        phase = '已经晚了 ' + (-untilNext) + ' 天';
    }

    return {
        today,
        lastStart,
        dayIndex,
        untilNext,
        phase,
        cycle,
        periodLen,
        expectedNext: addDays(lastStart, cycle),
        subText: sinceLast < 0
            ? '从 ' + lastStart + ' 起算还有 ' + untilNext + ' 天'
            : '上次 ' + lastStart + '，下次大概 ' + addDays(lastStart, cycle)
    };
}

async function moonlog_status() {
    const s = await computeStatus();
    return [
        '今天 ' + s.today,
        '状态：' + s.phase,
        '上次开始：' + s.lastStart,
        '预计下次：' + s.expectedNext,
        '周期 ' + s.cycle + ' 天，经期 ' + s.periodLen + ' 天'
    ].join('\n');
}

async function markToday() {
    const { log } = await loadRaw();
    const today = todayStr();
    if (log.starts.indexOf(today) === -1) {
        log.starts.push(today);
        log.starts.sort();
    }
    await writeJson(LOG_PATH, log);
    return today;
}

const homeScreen = async (ctx) => {
    const UI = ctx.UI;
    const s = await computeStatus();
    const big = s.phase;
    const hint = s.untilNext > 0 ? ('距离下次大约 ' + s.untilNext + ' 天') : '该记一天了';

    return UI.Column({ padding: 16, spacing: 10, fillMaxWidth: true }, [
        UI.Text({ text: '月相', fontSize: 26, fontWeight: 'bold' }),
        UI.Text({ text: big, fontSize: 20 }),
        UI.Text({ text: hint, fontSize: 15, color: '#777777' }),
        UI.Text({ text: s.subText, fontSize: 13, color: '#999999' }),
        UI.Button({
            text: '今天来了',
            onClick: async () => {
                await markToday();
                if (ctx.showToast) ctx.showToast('记下了');
            }
        })
    ]);
};

try {
    ToolPkg.registerUiRoute({
        id: 'moonlog-home',
        route: 'home',
        title: '月相',
        screen: homeScreen
    });
} catch (e) {
    if (typeof reportError === 'function') {
        reportError(String(e));
    }
}

exports.moonlog_status = moonlog_status;
exports.markToday = markToday;
