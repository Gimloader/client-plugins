<script lang="ts">
    import type { HideState } from "../tools/hider";
    const { Switch, DropdownMenu } = api.Components;
    const deviceIds = api.stores.worldOptions.deviceOptions.map(d => d.id);
    const deviceNames = Object.fromEntries(api.stores.worldOptions.deviceOptions.map(d => [d.id, d.name]));

    interface Props {
        hideState: HideState;
        onChange: (newState: HideState) => void;
    }

    let { hideState, onChange }: Props = $props();
    let itemState = $state(hideState);

    function onSwitchChange() {
        onChange($state.snapshot(itemState));
    }

    function removeDevice(deviceId: string) {
        itemState.hiddenDevices = itemState.hiddenDevices.filter(id => id !== deviceId);
        onSwitchChange();
    }

    function addDevice(deviceId: string) {
        if(itemState.hiddenDevices.includes(deviceId)) return;
        itemState.hiddenDevices.push(deviceId);
        onSwitchChange();
    }
</script>

<div class="layer-control">
    <Switch bind:checked={itemState.aboveHidden} onCheckedChange={onSwitchChange} />
    Hide Above Layer
</div>
<div class="layer-control">
    <Switch bind:checked={itemState.primaryHidden} onCheckedChange={onSwitchChange} />
    Hide Primary Layer
</div>
<div class="layer-control">
    <Switch bind:checked={itemState.belowHidden} onCheckedChange={onSwitchChange} />
    Hide Below Layer
</div>
<div>
    Hide Types of Devices:
    <div class="device-display">
        {#each itemState.hiddenDevices as deviceId}
            <button class="device-button" onclick={() => removeDevice(deviceId)}>
                {deviceNames[deviceId]}
                <span>x</span>
            </button>
        {/each}
        <DropdownMenu.Root>
            <DropdownMenu.Trigger>
                <button class="add-device">+</button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content>
                {#each deviceIds as deviceId}
                    {#if !itemState.hiddenDevices.includes(deviceId)}
                        <DropdownMenu.Item onclick={() => addDevice(deviceId)}>
                            {deviceNames[deviceId]}
                        </DropdownMenu.Item>
                    {/if}
                {/each}
            </DropdownMenu.Content>
        </DropdownMenu.Root>
    </div>
</div>

<style>
    .layer-control {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .device-display {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
    }

    .device-button {
        background-color: var(--input);
        border-radius: 999px;
        padding: 2px 8px;
        display: flex;
        align-items: center;
        font-size: 12px;
        gap: 8px;
    }

    .device-button > span {
        font-size: 10px;
    }

    .add-device {
        background-color: var(--input);
        border-radius: 999px;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
    }
</style>
