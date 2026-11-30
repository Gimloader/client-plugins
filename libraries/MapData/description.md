MapData is a library which allows plugins to save arbitrary data to creative maps they can edit, which can then be retrieved by anyone viewing the map.

## Usage

```js
/**
 * @needsLib MapData | https://raw.githubusercontent.com/Gimloader/builds/main/libraries/MapData.js
 */

const MapData = api.lib("MapData");

api.net.onLoad(() => {
    const mapData = new MapData("PluginName");

    const someValue = mapData.getValue("someValue");
    const otherValue = mapData.getValue("otherValue", 100); // Optionally supply a default

    const canChangeValues = mapData.canUpdate; // This can change if the user's permissions are updated
    if(canChangeValues) {
        mapData.setValue("someValue", 50);
        mapData.deleteValue("otherValue");
    }

    // Fires a callback whenever a different person updates a value
    mapData.listen("changeThis", (value) => console.log(value));
    mapData.listen("alsoChangeThis", (value) => console.log(value), true); // Pass true to fire on initial state load too

    // Clean up listeners afterwards
    api.onStop(() => mapData.destroy());
});
```