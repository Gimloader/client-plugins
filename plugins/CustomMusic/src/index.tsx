import "./styles.css";

interface StoredMapData {
    musicUrl: string;
    useCustomMusic: boolean;
}

const MapData = api.lib("MapData");
const mapData = new MapData<StoredMapData>("CustomMusic");

const urlUpdateListeners = new Set<() => void>();
let customUrl = "";
let useCustomMusic = false;

mapData.listen("musicUrl", (url) => {
    customUrl = url ?? "";
    for(const listener of urlUpdateListeners) listener();
}, true);

mapData.listen("useCustomMusic", (use) => {
    useCustomMusic = use ?? false;
    for(const listener of urlUpdateListeners) listener();
}, true);

api.rewriter.swapVar("MapOptionsDevice-", {
    find: /}\({}\),(\w{1,3})=/,
    callback: (getMusicUrl) => {
        return function(this: any) {
            if(useCustomMusic && customUrl) return customUrl;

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
                    checked={useCustomMusic}
                    onChange={(checked: boolean) => {
                        useCustomMusic = checked;
                        mapData.setValue("useCustomMusic", useCustomMusic);
                        for(const listener of urlUpdateListeners) listener();
                    }}
                />
                Use custom music URL
            </div>
            <input
                type="text"
                className="custom-music-url"
                placeholder="Custom music URL"
                value={customUrl}
                onChange={(e) => {
                    customUrl = e.target.value;
                    mapData.setValue("musicUrl", customUrl);
                    for(const listener of urlUpdateListeners) listener();
                }}
            />
        </>
    );
}
