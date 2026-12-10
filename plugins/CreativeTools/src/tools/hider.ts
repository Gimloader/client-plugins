import { mount, unmount } from "svelte";
import HideOptions from "../ui/HideOptions.svelte";

export interface HideState {
    aboveHidden: boolean;
    primaryHidden: boolean;
    belowHidden: boolean;
    hiddenDevices: string[];
}

let hideState: HideState = Object.assign({
    aboveHidden: false,
    primaryHidden: false,
    belowHidden: false,
    hiddenDevices: []
}, api.storage.getValue("hideState", {}));

let GimkitButton: any;
api.rewriter.exposeVar("ActionButton-", {
    find: /\(\),(\w{1,3})=\w{1,3}=>{let\[/,
    callback: (component) => GimkitButton = component
});

api.rewriter.exposeVar("App-", {
    check: "Eraser (Q)",
    find: /: flex-start;\n`,(\w{1,3})=/,
    callback: (component) => {
        api.patcher.afterReact(component.type, (_, __, returnVal) => {
            try {
                const newButton = api.React.createElement(GimkitButton, {
                    tooltip: "Device Visibility",
                    onClick: showHidingOptions,
                    children: api.React.createElement("i", {
                        className: "fas fa-eye"
                    })
                });

                const buttons = returnVal.props.children[0].props.children[0];
                if(buttons.props.children) {
                    buttons.props.children.props.children.push(newButton);
                } else {
                    buttons.props.children = [newButton];
                }
            } catch (e) {
                api.logger.error(e);
            }
        });
    }
});

function showHidingOptions() {
    const element = document.createElement("div");
    const options = mount(HideOptions, {
        target: element,
        props: {
            hideState,
            onChange: (newState: HideState) => {
                hideState = newState;
                api.storage.setValue("hideState", hideState);
                applyHideState();
            }
        }
    });

    api.UI.showModal(element, {
        id: "HideOptions",
        title: "Device Visibility Options",
        className: "preflight",
        style: "width: min(90%, 450px); height: min(90%, 325px);",
        onClosed: () => unmount(options),
        buttons: [
            {
                text: "Apply",
                style: "primary"
            }
        ]
    });
}

api.net.onLoad(() => {
    const devices = api.stores.phaser.scene.worldManager.devices;
    api.patcher.after(devices, "addDevice", (_, args) => {
        const device = args[0];
        updateDeviceHidden(device);
    });

    applyHideState();
});

export function isDeviceHidden(device: Gimloader.Stores.Device) {
    if(device.layers.layer === "DevicesAboveCharacters" && hideState.aboveHidden) return true;
    if(device.layers.layer === "DepthSortedCharactersAndDevices" && hideState.primaryHidden) return true;
    if(device.layers.layer === "DevicesUnderCharacters" && hideState.belowHidden) return true;
    if(hideState.hiddenDevices.includes(device.deviceOption.id)) return true;
    return false;
}

function applyHideState() {
    for(const device of api.stores.phaser.scene.worldManager.devices.allDevices) {
        updateDeviceHidden(device);
    }
}

function updateDeviceHidden(device: Gimloader.Stores.Device) {
    if(isDeviceHidden(device)) hideDevice(device);
    else showDevice(device);
}

function hideDevice(device: Gimloader.Stores.Device) {
    device.shadows.hide();
    device.parts.forceHide();
    device.colliders.hideDebug();
}

function showDevice(device: Gimloader.Stores.Device) {
    device.shadows.show();
    device.parts.forceShow();
    device.colliders.showDebug();
}
