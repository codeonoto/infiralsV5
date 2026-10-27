"use client";

import { useContext, type CSSProperties } from "react";
import { esportsRocketAsset, type EsportsAccent } from "@/lib/esports/accent-color";
import { esportsThemeVariables, type EsportsColorMode } from "@/lib/esports/accent-color";
import { useNavbarAccount } from "@/components/accounts/use-navbar-account";
import { RegisterButton } from "@/components/register-button";
import { ProfileMenu } from "@/components/accounts/profile-menu";
import { ProfileUtilities } from "@/components/account/profile-design/profile-toolbar";
import { EsportsSessionContext } from "./esports-initial-session";
import s from "./esports-sidebar.module.css";
import "../account/profile-design/profile-notification-menu.css";
import "./esports-account-theme.css";

export function EsportsAccountControls({ accent, colorMode }: { accent: EsportsAccent; colorMode: EsportsColorMode }) {
  const initial = useContext(EsportsSessionContext);
  const account = useNavbarAccount(initial.account);
  const panelStyle = esportsThemeVariables(accent, colorMode) as CSSProperties;
  return <div className={`${s.accountActions} esports-account-controls`} data-appearance="esports" aria-label="Account controls" aria-busy={account === undefined}>
    {account ? <>
      <ProfileUtilities className={s.accountUtilities} navbar appearance="esports" panelStyle={panelStyle} />
      <ProfileMenu {...account} appearance="esports" xpRocket={esportsRocketAsset(accent)} panelStyle={panelStyle} />
    </> : account === undefined ? <span className={s.accountLoading} aria-hidden="true" /> : <RegisterButton className={s.register} />}
  </div>;
}

export function EsportsAccountSamples({ accent, colorMode }: { accent: EsportsAccent; colorMode: EsportsColorMode }) {
  const panelStyle = esportsThemeVariables(accent, colorMode) as CSSProperties;
  return <div className={`${s.accountActions} esports-account-controls`} data-appearance="esports" aria-label="Example account controls">
    <ProfileUtilities className={s.accountUtilities} navbar decorative coinBalance={120} appearance="esports" panelStyle={panelStyle} />
    <ProfileMenu displayName="Preview" level={12} xpFill={45} decorative appearance="esports" xpRocket={esportsRocketAsset(accent)} panelStyle={panelStyle} />
  </div>;
}
