import { officialScriptConfig } from "$shared/config";

export default officialScriptConfig({
    input: "src/index.ts",
    name: "CreativeTools",
    description: "Adds various quality of life improvements to the Creative editor",
    version: "0.9.1",
    reloadRequired: "ingame",
    gamemodes: ["creative"],
    changelog: [
        "[0.8.1] Added option to hide certain types of devices",
        "[0.8.2] Fixed hidden devices being selectable",
        "[0.9.0] Added option to duplicate custom shapes",
        "[0.9.1] Fixed device visibility button missing without removing permissions"
    ]
});
