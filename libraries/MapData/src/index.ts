const deviceId = "GimloaderMapDataStore"; // Can be whatever as long as it's 21 characters long

interface ListenerOptions {
    initial?: boolean;
    local?: boolean;
}

interface Listener extends ListenerOptions {
    callback: (value: any) => void;
}

const listeners: Record<string, Record<PropertyKey, Listener[]>> = {};
let state: Record<string, Record<PropertyKey, any>> = {};
let stateReady = false;
let gridId: string | null = null;
let gridIdReadyRes: () => void;
let gridIdReady = new Promise<void>((res) => gridIdReadyRes = res);

api.net.onLoad(() => {
    const codeGrids = api.net.colyseus.state.world.devices.codeGrids;
    let stopItemsRemove: () => void;
    let stopItemsAdd: () => void;
    let stopListen: () => void;

    const stopDeviceRemove = codeGrids.onRemove((_, id) => {
        if(id !== deviceId) return;
        gridId = null;
        gridIdReady = new Promise<void>((res) => gridIdReadyRes = res);

        stopItemsAdd?.();
        stopItemsRemove?.();
        stopListen?.();
    });

    const stopDeviceAdd = codeGrids.onAdd((device, id) => {
        if(id !== deviceId) return;

        gridId = getEarliestGridId();
        if(gridId) {
            stopListen = device.items.get(gridId).listen("json", onJsonChange);
            gridIdReadyRes?.();
        }

        stopItemsRemove = device.items.onRemove((_: any, id: string) => {
            if(id !== gridId) return;

            stopListen?.();
            gridId = getEarliestGridId();

            if(gridId) {
                stopListen = device.items.get(gridId).listen("json", onJsonChange);
            } else {
                gridIdReady = new Promise<void>((res) => gridIdReadyRes = res);
            }
        });

        stopItemsAdd = device.items.onAdd((grid: any, id: string) => {
            if(gridId) return;

            gridId = id;
            gridIdReadyRes?.();
            stopListen?.();
            stopListen = grid.listen("json", onJsonChange);
        }, false);
    });

    // Everything above runs synchronously so this is fine to set here
    stateReady = true;
    api.onStop(stopDeviceRemove, stopDeviceAdd, () => stopItemsRemove?.(), () => stopItemsAdd?.(), () => stopListen?.());
});

function getEarliestGridId() {
    const device = api.net.colyseus.state.world.devices.codeGrids.get(deviceId);
    if(!device || device.items.size === 0) return null;

    let earliestCreated = Infinity;
    let earliestGridId = "";

    for(const [id, grid] of device.items.entries()) {
        if(grid.createdAt < earliestCreated) {
            earliestCreated = grid.createdAt;
            earliestGridId = id;
        }
    }

    return earliestGridId;
}

function onJsonChange(json: string) {
    if(!json) return;

    try {
        const parsed = JSON.parse(json);
        const jsonState = parsed?.blocks?.blocks?.[0]?.state;
        if(!jsonState) return;

        const oldState = state;
        state = jsonState;

        if(stateReady) {
            // Trigger listeners based on what changed in the state
            for(const id in listeners) {
                for(const key in listeners[id]) {
                    if(JSON.stringify(oldState[id]?.[key]) === JSON.stringify(state[id]?.[key])) continue;
                    for(const listener of listeners[id][key]) listener.callback(state[id]?.[key]);
                }
            }
        } else {
            for(const id in listeners) {
                for(const key in listeners[id]) {
                    for(const listener of listeners[id][key]) {
                        if(listener.initial) listener.callback(jsonState[id]?.[key]);
                    }
                }
            }
        }
    } catch {
        api.logger.error("Failed to parse code grid JSON:", json);
    }
}

export default class MapData<T extends Record<string, any> = Record<string, any>> {
    #id: string;
    #defaultState: T;
    state: T;

    constructor(id: string, defaultState: T) {
        this.#id = id;
        this.#defaultState = defaultState;
        this.state = new Proxy({}, {
            get: (_, key: string) => this.getValue(key),
            set: (_, key: string, value) => {
                this.setValue(key, value);
                return true;
            }
        }) as T;
    }

    get ready() {
        return stateReady;
    }

    get canUpdate() {
        const permissions = api.stores.characters.characters.get(api.stores.network.authId)?.permissions;
        if(!permissions) return false;

        return permissions.adding && permissions.manageCodeGrids;
    }

    getValue<K extends keyof T>(key: K) {
        if(!stateReady) throw new Error("Not in map yet");

        if(state[this.#id] === undefined) return this.#defaultState[key];
        return state[this.#id]?.[key];
    }

    setValue<K extends keyof T>(key: K, value: T[K]) {
        if(!stateReady) throw new Error("Not in map yet");
        if(!this.canUpdate) throw new Error("Missing permissions to set value");

        state[this.#id] ??= {};
        state[this.#id][key] = value;

        // Fire local listeners
        const keyListeners = listeners[this.#id]?.[key];
        if(keyListeners) {
            for(const listener of keyListeners) {
                if(!listener.local) return;
                listener.callback(value);
            }
        }

        updateData();
    }

    listen<K extends keyof T>(key: K, callback: (value: T[K]) => void, options: ListenerOptions = {}) {
        listeners[this.#id] ??= {};
        listeners[this.#id][key] ??= [];

        const listener = { callback, ...options };
        listeners[this.#id][key].push(listener);

        if(options.initial && stateReady) {
            callback(this.getValue(key));
        }

        return () => {
            const index = listeners[this.#id]?.[key]?.indexOf(listener);
            if(index && index !== -1) listeners[this.#id][key].splice(index, 1);
        };
    }

    destroy() {
        delete listeners[this.#id];
    }
}

let updating = false;
async function updateData() {
    if(updating) return;
    updating = true;

    if(!gridId) {
        confirmDeviceCreated();
        api.net.colyseus.send("CREATE_CODE_GRID", {
            deviceId,
            triggerType: "WHEN_TRIGGERED",
            triggerValue: ""
        });

        await gridIdReady;
    }

    if(!gridId) {
        api.logger.error("Grid ID not available somehow");
        return;
    }

    api.net.colyseus.send("JOIN_CODE_GRID", {
        deviceId,
        gridId
    });

    api.net.colyseus.send("SET_CODE_GRID_JSON", {
        json: JSON.stringify({
            blocks: {
                languageVersion: 0,
                blocks: [
                    {
                        state,
                        type: "math_number",
                        id: "block",
                        x: 0,
                        y: 0,
                        fields: {
                            NUM: 0
                        }
                    }
                ]
            }
        }),
        deviceId,
        gridId
    });

    api.net.colyseus.send("LEAVE_CODE_GRID", {
        deviceId,
        gridId
    });

    updating = false;
}

let devicePlaced = false;
function confirmDeviceCreated() {
    if(devicePlaced) return;
    if(api.stores.phaser.scene.worldManager.devices.getDeviceById(deviceId)) return;

    devicePlaced = true;
    api.net.colyseus.send("PLACE_DEVICE", {
        id: deviceId,
        deviceTypeId: "trigger",
        options: JSON.stringify({
            channelToTrigger: "",
            triggerWhenReceivingOnChannel: "",
            visibleInGame: false,
            team: "__ANY_TEAM__",
            scope: "global",
            allowedModeType: "all",
            activeOnGameStart: true,
            activateChannel: "",
            deactivateChannel: "",
            activeScope: "global",
            triggeredByPlayerCollision: false
        }),
        x: 32000,
        y: 32000
    });
}
