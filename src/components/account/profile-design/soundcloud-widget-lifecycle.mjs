/**
 * The Widget SDK posts messages through iframe.contentWindow during pause and
 * unbind. React passive cleanups can run after the iframe has been detached.
 * Clear every subscription even if an SDK transport call can no longer run.
 * @param {{pause:()=>void,unbind:(event:string)=>void}|undefined|null} widget
 * @param {Record<string,string>|undefined} events
 * @param {HTMLIFrameElement|null} iframe
 */
export function disposeSoundCloudWidget(widget,events,iframe) {
  if(!widget)return;
  if(iframe?.isConnected&&iframe.contentWindow) {
    try {widget.pause();} catch { /* The frame may detach before the SDK posts. */ }
  }
  if(!events)return;
  for(const name of ['READY','PLAY','PAUSE','PLAY_PROGRESS','ERROR','FINISH']) {
    if(typeof events[name]!=='string')continue;
    try {widget.unbind(events[name]);} catch { /* The SDK clears callbacks before posting its unsubscribe message. */ }
  }
}
