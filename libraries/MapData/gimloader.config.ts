import { officialScriptConfig } from "$shared/config";

export default officialScriptConfig({
    name: "MapData",
    isLibrary: true,
    description: "Allows plugins to store and retrieve data from a creative map",
    input: "src/index.ts",
    version: "2.0.0",
    gamemodes: ["2d"],
    changelog: [
        "[2.0.0] Redid how state is handled"
    ]
});
