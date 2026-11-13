type ConsentData = { gdprApplies?: boolean; listenerId?: number };
type ConsentCallback = () => void;
export type AdvertisingChoiceState = "loading" | "ready" | "not-required" | "unavailable";
export type ConsentBrowser = {
  googlefc?: {
    callbackQueue: Array<ConsentCallback | { CONSENT_API_READY: ConsentCallback }>;
    showRevocationMessage?: () => void;
  };
  __tcfapi?: (command: string, version: number, callback: (data: ConsentData, success: boolean) => void, parameter?: number) => void;
};
declare global {
  interface Window {
    googlefc?: ConsentBrowser["googlefc"];
    __tcfapi?: ConsentBrowser["__tcfapi"];
  }
}

export function publicAdvertisingPath(path: string) {
  return !/^\/(admin|auth|account|u|api|dev)(\/|$)/.test(path);
}

// Only Google's certified CMP interprets the reader's consent. Notification
// memory and the presence of a saved preference never grant advertising consent.
export function watchAdvertisingChoices(browser: ConsentBrowser, update: (state: AdvertisingChoiceState) => void) {
  let active = true;
  let listenerId: number | undefined;
  browser.googlefc ??= { callbackQueue: [] };
  browser.googlefc.callbackQueue ??= [];
  browser.googlefc.callbackQueue.push({ CONSENT_API_READY: () => {
    if (!active) return;
    if (!browser.__tcfapi) { update("unavailable"); return; }
    browser.__tcfapi("addEventListener", 2, (data, success) => {
      if (!active) {
        if (data?.listenerId !== undefined) browser.__tcfapi?.("removeEventListener", 2, () => {}, data.listenerId);
        return;
      }
      listenerId = data?.listenerId;
      if (!success) update("unavailable");
      else if (data?.gdprApplies === true) update("ready");
      else if (data?.gdprApplies === false) update("not-required");
    });
  } });
  return () => {
    active = false;
    if (listenerId !== undefined) browser.__tcfapi?.("removeEventListener", 2, () => {}, listenerId);
  };
}

export function openAdvertisingChoices(browser: ConsentBrowser) {
  const api = browser.googlefc;
  if (!api?.showRevocationMessage) return false;
  api.callbackQueue.push(() => api.showRevocationMessage?.());
  return true;
}
