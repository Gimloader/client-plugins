import { officialScriptConfig } from "$shared/config";

export default officialScriptConfig({
    input: "src/index.tsx",
    name: "CustomMusic",
    description: "Allows creative maps to use custom music",
    version: "1.1.0",
    needsLibs: ["MapData"],
    changelog: [
        "[1.1.0] Updated for new MapData version"
    ]
});
