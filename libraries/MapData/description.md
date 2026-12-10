MapData is a library which allows plugins to save arbitrary data to creative maps they can edit, which can then be retrieved by anyone viewing the map.

## Usage

```js
/**
 * @needsLib MapData | https://raw.githubusercontent.com/Gimloader/builds/main/libraries/MapData.js
 */

const MapData = api.lib("MapData");

api.net.onLoad(() => {
    const mapData = new MapData("PluginName", {
        someValue: 100,
        otherValue: 150,
        anotherValue: "hello"
    });

    const someValue = mapData.getValue("someValue"); // or, mapData.state.someValue

    const canChangeValues = mapData.canUpdate; // This can change if the user's permissions are updated
    if(canChangeValues) {
        mapData.setValue("someValue", 50); // or, mapData.state.someValue = 50
    }

    // Fires a callback whenever a different person updates a value
    mapData.listen("otherValue", (value) => console.log(value));

    // Pass initial to fire when loading into a game, or when loading a plugin while in game
    mapData.listen("anotherValue", (value) => console.log(value), { initial: true });
    mapData.listen("someValue", (value) => console.log(value), { local: true });

    // Clean up listeners afterwards
    api.onStop(() => mapData.destroy());
});
```