"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";
import { MemberAvatar } from "@/components/accounts/member-avatar";
import { Dialog, DropdownMenu } from "radix-ui";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock, DotsThreeVertical, MagnifyingGlass, Plus, ShieldSlash, Trash, UserPlus, Users, UsersThree, X } from "@phosphor-icons/react";
import { ProfileGlassCard } from "@/components/ui/profile-glass-card";
import { ProfileDialogContent, ProfileDialogOverlay } from "./profile-dialog";
import { useProfileRuntime } from "./profile-runtime";
import { profileToast } from "./profile-toast";
import { ProfileAddFriendDialog } from "./profile-add-friend-dialog";
import { friendAction, type FriendDirectory } from "./profile-friend-model";
import styles from "./profile-socials.module.css";

export type SocialGroup = { id: string; name: string; members: string[] };
export type SocialDirectory = FriendDirectory;
type FriendAction = Parameters<typeof friendAction>[2];

export function ProfileSocials({ directory, onChange, username }: { directory: SocialDirectory; onChange: (next: SocialDirectory) => void; username: string }) {
  const runtime = useProfileRuntime();
  const [mobileList, setMobileList] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width:767px), (max-width:1023px) and (pointer:coarse)");
    const update = () => setMobileList(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [pane, setPane] = useState("friends");
  const [requestCategory, setRequestCategory] = useState<"incoming" | "outgoing">("incoming");
  const [requestPage, setRequestPage] = useState(0);
  const [blockedPage, setBlockedPage] = useState(0);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);


  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState<{ member: string; action: "block" | "unblock" } | null>(null);
  const cancelConfirmation = useRef<HTMLButtonElement>(null);
  const actionInFlight = useRef(false);
  const busy = pending || Boolean(runtime?.busy);
  const filtered = directory.friends.filter(friend => friend.toLowerCase().includes(query.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(filtered.length / 8));
  const currentPage = Math.min(page, pages - 1);
  const incoming = directory.requests.filter(request => request.direction === "incoming").length;
  const visibleRequests = directory.requests.filter(request => request.direction === requestCategory);
  const requestPages = Math.max(1, Math.ceil(visibleRequests.length / 6));
  const currentRequestPage = Math.min(requestPage, requestPages - 1);
  const blockedPages = Math.max(1, Math.ceil(directory.blocked.length / 2));
  const currentBlockedPage = Math.min(blockedPage, blockedPages - 1);

  useEffect(() => {
    const add = () => setOpen(true);
    window.addEventListener("infirals:open-add-friend", add);
    return () => window.removeEventListener("infirals:open-add-friend", add);
  }, []);
  function addFriend() { setOpen(true); }
  function profileLink(member: string, iconOnly = false) {
    const content = <>{!iconOnly && "Visit profile"}<ArrowUpRight size={iconOnly ? 17 : 14} aria-hidden="true" /></>;
    const label = `Visit profile of ${member}`;
    return <Link className={iconOnly ? `${styles.visitProfile} ${styles.iconOnly}` : styles.visitProfile} title={label} href={`/u/${encodeURIComponent(member)}`} prefetch={false} aria-label={label}>{content}</Link>;
  }
  async function act(member: string, action: FriendAction, confirmed = false) {
    if (actionInFlight.current || busy) return false;
    if (!confirmed && (action === "block" || action === "unblock")) {
      setConfirmation({ member, action });
      return false;
    }
    actionInFlight.current = true;
    setPending(true);
    try {
      if (runtime) await runtime.friend(member, action);
      else onChange(friendAction(directory, member, action));
      const messages: Partial<Record<FriendAction, string>> = { send: "Friend request sent.", accept: "Friend request accepted.", decline: "Friend request declined.", cancel: "Friend request cancelled.", block: "Member blocked.", unblock: "Member unblocked.", remove: "Friend removed." };
      profileToast.success(runtime ? messages[action] ?? "Friends updated." : "Updated in this design preview.");
      return true;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not update your friends. Please try again.";

      profileToast.error(message);
      return false;
    } finally { actionInFlight.current = false; setPending(false); }
  }
  return <section className={styles.workspace} data-social-pane={pane} aria-labelledby="social-directory-title">
    <header className={styles.pageHeading}><h1 id="social-directory-title">Socials</h1></header>
    <div className={styles.tabs} data-profile-selection aria-label="Social sections">
      {[{id:"friends",label:"Friends",count:directory.friends.length},{id:"requests",label:"Requests",count:directory.requests.length},{id:"team",label:"Team",count:null},{id:"blocked",label:"Blocked",count:directory.blocked.length}].map(item => <button key={item.id} aria-pressed={pane === item.id} onClick={() => setPane(item.id)}>{item.label}{item.count !== null && <span>{item.count}</span>}</button>)}
    </div>    <div className={styles.grid}>
      <ProfileGlassCard className={styles.friends} aria-label="Friends">
        <div className={styles.heading}><div><h2>Friends <span className={styles.count}>{directory.friends.length}</span></h2></div><button className={styles.primary} onClick={addFriend}><UserPlus size={16} aria-hidden="true" />Add friend</button></div>
        <label className={styles.search}><MagnifyingGlass size={18} aria-hidden="true" /><input aria-label="Search friends" placeholder="Search by username" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} />{query && <button aria-label="Clear search" onClick={() => { setQuery(""); setPage(0); }}><X size={15} aria-hidden="true" /></button>}</label>
        <div className={styles.friendRows} aria-busy={pending}>
          {filtered.length ? (mobileList ? filtered : filtered.slice(currentPage * 8, currentPage * 8 + 8)).map(friend => <div className={styles.friend} key={friend}>
            <MemberAvatar className={styles.avatar} username={friend} avatar={directory.avatars?.[friend]} /><div className={styles.identity}><strong title={`@${friend}`}>@{friend}</strong><small>Friend</small></div>
            <div className={styles.friendActions}>{profileLink(friend, true)}<DropdownMenu.Root><DropdownMenu.Trigger disabled={busy} aria-label={`Actions for ${friend}`} title="Friend actions"><DotsThreeVertical size={19} weight="bold" aria-hidden="true" /></DropdownMenu.Trigger><DropdownMenu.Portal><DropdownMenu.Content className={styles.friendMenu} align="end" sideOffset={7} collisionPadding={12}><DropdownMenu.Item className={styles.removeMenuItem} disabled={busy} onSelect={() => void act(friend, "remove")}><Trash size={16} aria-hidden="true" />Remove</DropdownMenu.Item><DropdownMenu.Separator className={styles.menuDivider} /><DropdownMenu.Item className={styles.blockMenuItem} disabled={busy} onSelect={() => void act(friend, "block")}><ShieldSlash size={16} aria-hidden="true" />Block</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root></div>
          </div>) : <div className={styles.empty}><span className={styles.emptyIcon}><Users size={30} weight="light" aria-hidden="true" /></span><h3>{query ? "No matching friends" : "Make your first connection"}</h3><p>{query ? "Try another username or clear your search." : "Send a request using an INFIRALS username. Accepted friends appear here."}</p><button onClick={() => query ? setQuery("") : addFriend()}>{query ? "Clear search" : "Add friend"}{!query && <Plus size={15} aria-hidden="true" />}</button></div>}
        </div>
        {filtered.length > 0 && <footer className={styles.pagination}><span>{currentPage * 8 + 1}–{Math.min((currentPage + 1) * 8, filtered.length)} of {filtered.length} friends</span>{pages > 1 && <><button aria-label="Previous friends" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ArrowLeft size={16} aria-hidden="true" /></button><button aria-label="Next friends" disabled={currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)}><ArrowRight size={16} aria-hidden="true" /></button></>}</footer>}
      </ProfileGlassCard>
      <div className={styles.sideCards}>
        <ProfileGlassCard className={styles.requests} aria-label="Friend requests">
          <div className={styles.heading}><div><h2>Friend requests <span className={styles.count}>{directory.requests.length}</span></h2></div><Clock size={20} weight="light" aria-hidden="true" /></div>
          <div className={styles.requestCategories} role="group" aria-label="Friend request categories">
            <button aria-pressed={requestCategory === "incoming"} onClick={() => { setRequestCategory("incoming"); setRequestPage(0); }}>Incoming <span>{incoming}</span></button>
            <button aria-pressed={requestCategory === "outgoing"} onClick={() => { setRequestCategory("outgoing"); setRequestPage(0); }}>Outgoing <span>{directory.requests.length - incoming}</span></button>
          </div>
          <div className={styles.requestList} aria-label={`${requestCategory === "incoming" ? "Incoming" : "Outgoing"} friend requests`} aria-busy={pending}>{visibleRequests.length ? (mobileList ? visibleRequests : visibleRequests.slice(currentRequestPage * 6, currentRequestPage * 6 + 6)).map(request => <div className={styles.requestRow} key={request.username}><button className={styles.requestBlock} disabled={busy} aria-label={`Block request from ${request.username}`} title="Block member" onClick={() => void act(request.username, "block")}><ShieldSlash size={15} aria-hidden="true" /></button>
            <MemberAvatar className={styles.requestAvatar} username={request.username} avatar={directory.avatars?.[request.username]} /><div className={styles.identity}><strong title={`@${request.username}`}>@{request.username}</strong><small>{request.direction === "outgoing" ? "Request sent" : "Wants to connect with you"}</small></div>
            <div className={styles.requestActions}>{request.direction === "incoming" && <button className={styles.primary} disabled={busy} aria-label={`Accept request from ${request.username}`} title="Accept request" onClick={() => void act(request.username, "accept")}><Check size={15} aria-hidden="true" />Accept</button>}<button disabled={busy} aria-label={`${request.direction === "incoming" ? "Decline" : "Cancel"} request ${request.direction === "incoming" ? "from" : "to"} ${request.username}`} title={request.direction === "incoming" ? "Decline request" : "Cancel request"} onClick={() => void act(request.username, request.direction === "incoming" ? "decline" : "cancel")}>{request.direction === "incoming" ? "Decline" : "Cancel"}</button>{profileLink(request.username)}</div>
          </div>) : <div className={styles.requestEmpty}><Check size={24} weight="light" aria-hidden="true" /><div><h3>{requestCategory === "incoming" ? "No incoming requests" : "No outgoing requests"}</h3><p>{requestCategory === "incoming" ? "Requests you receive will appear here." : "Requests you send will appear here."}</p></div></div>}</div>
          {visibleRequests.length > 0 && <footer className={styles.pagination}><span>{currentRequestPage * 6 + 1}–{Math.min((currentRequestPage + 1) * 6, visibleRequests.length)} of {visibleRequests.length} requests</span>{requestPages > 1 && <><button aria-label="Previous requests" disabled={currentRequestPage === 0} onClick={() => setRequestPage(currentRequestPage - 1)}><ArrowLeft size={16} aria-hidden="true" /></button><button aria-label="Next requests" disabled={currentRequestPage >= requestPages - 1} onClick={() => setRequestPage(currentRequestPage + 1)}><ArrowRight size={16} aria-hidden="true" /></button></>}</footer>}
        </ProfileGlassCard>
        <ProfileGlassCard className={styles.blocked} aria-label="Blocked users">
          <div className={styles.heading}><div><h2>Blocked users <span className={styles.count}>{directory.blocked.length}</span></h2><p>Manage who can connect with you.</p></div><ShieldSlash size={20} weight="light" aria-hidden="true" /></div>
          <div className={styles.blockedList} aria-busy={pending}>{directory.blocked.length ? (mobileList ? directory.blocked : directory.blocked.slice(currentBlockedPage * 2, currentBlockedPage * 2 + 2)).map(member => <div className={styles.blockedRow} key={member}><MemberAvatar className={styles.requestAvatar} username={member} avatar={directory.avatars?.[member]} /><div className={styles.identity}><strong title={`@${member}`}>@{member}</strong><small>Blocked</small></div><div className={styles.blockedActions}><button disabled={busy} aria-label={`Unblock ${member}`} onClick={() => void act(member, "unblock")}>Unblock</button>{profileLink(member)}</div></div>) : <div className={styles.requestEmpty}><ShieldSlash size={24} weight="light" aria-hidden="true" /><div><h3>No blocked users</h3><p>Members you block will appear here.</p></div></div>}</div>
          {directory.blocked.length > 0 && <footer className={styles.pagination}><span>{currentBlockedPage * 2 + 1}–{Math.min((currentBlockedPage + 1) * 2, directory.blocked.length)} of {directory.blocked.length} blocked</span>{blockedPages > 1 && <><button aria-label="Previous blocked users" disabled={currentBlockedPage === 0} onClick={() => setBlockedPage(currentBlockedPage - 1)}><ArrowLeft size={16} aria-hidden="true" /></button><button aria-label="Next blocked users" disabled={currentBlockedPage >= blockedPages - 1} onClick={() => setBlockedPage(currentBlockedPage + 1)}><ArrowRight size={16} aria-hidden="true" /></button></>}</footer>}
        </ProfileGlassCard>
        <ProfileGlassCard className={styles.team} aria-label="Team">
          <div className={styles.heading}><h2>Team</h2><span className={styles.badge}>Coming soon</span></div>
          <div className={styles.teamBody}><span className={styles.emptyIcon}><UsersThree size={32} weight="light" aria-hidden="true" /></span><h3>Better together</h3><p>A space for your squad to come together. Team creation is under development.</p></div>
          <button className={styles.teamAction} onClick={() => profileToast.info("Feature under development")}><Plus size={17} aria-hidden="true" />Create Team</button>
        </ProfileGlassCard>
      </div>
    </div>
    {open && <ProfileAddFriendDialog directory={directory} preview={!runtime} username={username} ownerKey={runtime?.ownerKey} busy={busy} onClose={() => setOpen(false)} onRequestAction={(member, action) => act(member, action)} onSend={async member => { const saved = await act(member, "send"); if (saved) { setRequestCategory("outgoing"); setRequestPage(0); } return saved; }} />}
    <Dialog.Root open={confirmation !== null} onOpenChange={value => { if (!value && !busy) setConfirmation(null); }}><Dialog.Portal><ProfileDialogOverlay className={styles.overlay} /><ProfileDialogContent className={styles.dialog} role="alertdialog" onOpenAutoFocus={event => { event.preventDefault(); cancelConfirmation.current?.focus(); }} onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
      <div className={styles.heading}><Dialog.Title>{confirmation?.action === "block" ? "Block" : "Unblock"} @{confirmation?.member}?</Dialog.Title><Dialog.Close disabled={busy} aria-label="Close confirmation"><X size={18} aria-hidden="true" /></Dialog.Close></div>
      <Dialog.Description>{confirmation?.action === "block" ? "This will remove them from your friends and clear any pending friend requests between you. You can unblock them later." : "This member will be able to send you friend requests again. Your previous friendship will not be restored automatically."}</Dialog.Description>
      <div className={styles.confirmActions}><button ref={cancelConfirmation} disabled={busy} onClick={() => setConfirmation(null)}>Cancel</button><button className={confirmation?.action === "block" ? styles.confirmBlock : styles.primary} disabled={busy} onClick={async () => { if (confirmation && await act(confirmation.member, confirmation.action, true)) setConfirmation(null); }}>{busy ? "Please wait…" : confirmation?.action === "block" ? "Block" : "Unblock"}</button></div>
    </ProfileDialogContent></Dialog.Portal></Dialog.Root>
  </section>;
}



















