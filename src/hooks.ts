import { selection, toolbars } from "./modules/reader.ts";
import { settings } from "./modules/preferences.ts";
import { panels } from "./modules/popup.ts";
import { jobs } from "./utils/jobs.ts";
let paneID: string;
const host = Zotero as typeof Zotero & {
  MagpieReader?: { settings: typeof settings };
};
export async function startup(id: string, rootURI: string) {
  host.MagpieReader = { settings };
  paneID = await Zotero.PreferencePanes.register({
    pluginID: id,
    label: "Magpie Translator",
    src: rootURI + "content/preferences.xhtml",
  });
  Zotero.Reader.registerEventListener(
    "renderTextSelectionPopup",
    selection,
    id,
  );
}
export function shutdown() {
  Zotero.Reader.unregisterEventListener("renderTextSelectionPopup", selection);
  for (const close of panels.values()) close();
  for (const request of jobs) request.close();
  for (const bar of toolbars) bar.remove();
  toolbars.clear();
  if (paneID) Zotero.PreferencePanes.unregister(paneID);
  delete host.MagpieReader;
}
