import { officialScriptConfig } from "$shared/config";

export default officialScriptConfig({
    name: "MapData",
    isLibrary: true,
    description: "Allows plugins to store and retrieve data from a creative map",
    input: "src/index.ts",
    version: "1.0.0",
    gamemodes: ["2d"]
});
