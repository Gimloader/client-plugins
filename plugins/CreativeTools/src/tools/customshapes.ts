import { nanoId } from "../util";

api.rewriter.exposeVar("App-", {
    check: "world:{customAssets:{customAssets",
    find: /\(\)},{useToken:\w{1,3}}=\w{1,3},(\w{1,3})=/,
    callback: (component) => {
        api.patcher.afterReact(component.type, (_, args, returnVal) => {
            const menu = returnVal.props.children.props.children[1].props.children.props;
            const overlay = menu.overlay;

            // Gimkit's dropdown is broken here for some reason so we need to fix it
            returnVal.props.style = { overflow: "visible" };

            menu.overlay = function() {
                const result = overlay.apply(this, arguments);
                const newChild = api.React.cloneElement(result.props.children) as any;
                newChild.props.children = "Duplicate shape";
                newChild.props.onClick = (e: any) => {
                    e.domEvent.stopPropagation();
                    duplicateShape(args[0].id);
                };

                result.props.children = [newChild, result.props.children];

                return result;
            };
        });
    }
});

function duplicateShape(id: string) {
    const shape = api.stores.world.customAssets.customAssets.get(id);
    if(!shape) return;

    api.net.colyseus.send("ADD_CUSTOM_ASSET", {
        id: nanoId(),
        data: JSON.stringify(shape.data),
        icon: shape.icon,
        name: shape.name + " (copy)",
        optionId: shape.optionId
    });
}
