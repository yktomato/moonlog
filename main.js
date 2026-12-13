// moonlog - ToolPkg entry
var uiMod = require("./ui/moonlog_home/index.ui.js");
var Screen = uiMod && (uiMod.default || uiMod);
function registerToolPkg() {
    ToolPkg.registerUiRoute({
        id: "moonlog_home",
        runtime: "compose_dsl",
        screen: Screen,
        params: {},
        title: { zh: "月相", en: "Moonlog" }
    });
    ToolPkg.registerNavigationEntry({
        id: "moonlog_home_entry",
        route: "toolpkg:moonlog:ui:moonlog_home",
        surface: "main_sidebar_plugins",
        title: { zh: "月相", en: "Moonlog" },
        order: 9
    });
    return true;
}
exports.registerToolPkg = registerToolPkg;
