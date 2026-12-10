import "./styles.css";

const MapData = api.lib("MapData");
const mapData = new MapData("CustomMusic", {
    musicUrl: "",
    useCustomMusic: false
});

const urlUpdateListeners = new Set<() => void>();
const fireListeners = () => {
    for(const listener of urlUpdateListeners) listener();
};

mapData.listen("musicUrl", fireListeners, { local: true });
mapData.listen("useCustomMusic", fireListeners, { local: true });

api.rewriter.swapVar("MapOptionsDevice-", {
    find: /}\({}\),(\w{1,3})=/,
    callback: (getMusicUrl) => {
        return function(this: any) {
            if(mapData.state.useCustomMusic && mapData.state.musicUrl) return mapData.state.musicUrl;

            return getMusicUrl.apply(this, arguments);
        };
    }
});

api.rewriter.exposeVar("useDeviceEditingEssentials-", {
    find: /padding: 0;\n`,(\w{1,3})=/,
    callback: (deviceSetting, initial) => {
        if(!initial) api.UI.forceReactUpdate();

        api.patcher.afterReact(deviceSetting, (_, args, returnVal) => {
            if(args[0].deviceType !== "mapOptions" || args[0].option.key !== "presetMusicId") return;

            returnVal.props.children.push(<MusicSettingWrapper />);
        });
    }
});

let GimkitSwitch: any;
api.rewriter.exposeVar("switch-", {
    find: /},(\w{1,3})=\w{1,3}\.forwardRef\(\(/,
    callback: (component) => GimkitSwitch = component
});

function MusicSettingWrapper() {
    const [_, forceUpdate] = api.React.useReducer((x) => x + 1, 0);

    api.React.useEffect(() => {
        urlUpdateListeners.add(forceUpdate);
        return () => void urlUpdateListeners.delete(forceUpdate);
    });

    return (
        <>
            <div className="use-custom-music">
                <GimkitSwitch
                    checked={mapData.state.useCustomMusic}
                    onChange={(checked: boolean) => mapData.state.useCustomMusic = checked}
                />
                Use custom music URL
            </div>
            <input
                type="text"
                className="custom-music-url"
                placeholder="Custom music URL"
                value={mapData.state.musicUrl}
                onChange={(e) => mapData.state.musicUrl = e.target.value}
            />
        </>
    );
}
