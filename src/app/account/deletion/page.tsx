import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {createHash} from "node:crypto";
import {createClient} from "@/lib/supabase/server";
import {accountsEnabled} from "@/lib/accounts";
import {accountDeletions} from "@/lib/member-profile/server";
import {ProfileDeleteAccount} from "@/components/account/profile-design/profile-delete-account";
import {ProfileGlassCard} from "@/components/ui/profile-glass-card";
import {cardFont} from "../profile/edit/profile-font";
import styles from "@/components/account/profile-design/profile-settings.module.css";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Account deletion",robots:{index:false,follow:false}};
export default async function AccountDeletionPage() {
 if(!accountsEnabled())redirect("/auth");
 const client=await createClient(),{data:{user},error}=await client.auth.getUser();
 if(error||!user)redirect("/auth");
 const status=await accountDeletions().call(user.id,"account_deletion_status");
 if(!status.pending)redirect("/account/profile/edit?section=account&accountPane=delete-account");
 return <main id="main" data-profile-theme="light" className={`${cardFont.variable} ${styles.deletionPage}`}><ProfileGlassCard className={styles.deletionRecovery}><ProfileDeleteAccount ownerKey={createHash("sha256").update(user.id).digest("hex")} recovery/></ProfileGlassCard></main>;
}
