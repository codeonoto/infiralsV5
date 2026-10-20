import test from 'node:test';
import assert from 'node:assert/strict';
import {disposeSoundCloudWidget} from '../src/components/account/profile-design/soundcloud-widget-lifecycle.mjs';
const events={READY:'ready',PLAY:'play',PAUSE:'pause',PLAY_PROGRESS:'playProgress',ERROR:'error',FINISH:'finish'};

test('leaving Overview after the iframe detaches does not call pause through a null contentWindow',()=>{
 let pauses=0;const cleared=[];
 const widget={pause(){pauses++;throw new TypeError("Cannot read properties of null (reading 'postMessage')");},unbind(event){cleared.push(event);throw new TypeError("Cannot read properties of null (reading 'postMessage')");}};
 assert.doesNotThrow(()=>disposeSoundCloudWidget(widget,events,{isConnected:false,contentWindow:null}));
 assert.equal(pauses,0);assert.deepEqual(cleared,Object.values(events));
});
test('connected widgets pause and remove all subscriptions',()=>{
 let pauses=0;const cleared=[];
 disposeSoundCloudWidget({pause(){pauses++;},unbind(event){cleared.push(event);}},events,{isConnected:true,contentWindow:{}});
 assert.equal(pauses,1);assert.deepEqual(cleared,Object.values(events));
});
test('a frame detaching during pause still allows the remaining handlers to be cleared',()=>{
 const cleared=[];
 assert.doesNotThrow(()=>disposeSoundCloudWidget({pause(){throw new TypeError('Frame detached');},unbind(event){cleared.push(event);}},events,{isConnected:true,contentWindow:{}}));
 assert.deepEqual(cleared,Object.values(events));
 assert.doesNotThrow(()=>disposeSoundCloudWidget(undefined,undefined,null));
});
