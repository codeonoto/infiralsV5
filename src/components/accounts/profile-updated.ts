"use client";
export const profileUpdatedEvent="infirals:profile-updated";
export function publishProfileUpdated(){
 window.dispatchEvent(new Event(profileUpdatedEvent));
 window.dispatchEvent(new Event("infirals:contacts-refresh"));
 if(typeof BroadcastChannel!=="undefined"){const channel=new BroadcastChannel(profileUpdatedEvent);channel.postMessage("updated");channel.close();}
}
