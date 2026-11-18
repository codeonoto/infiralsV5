"use client";

import { useContext, type CSSProperties, type ReactNode } from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { esportsRocketAsset, type EsportsAccent } from "@/lib/esports/accent-color";
import { esportsThemeVariables, type EsportsColorMode } from "@/lib/esports/accent-color";
import { useNavbarAccount } from "@/components/accounts/use-navbar-account";
import { RegisterButton } from "@/components/register-button";
import { ProfileMenu } from "@/components/accounts/profile-menu";
import { ProfileUtilities } from "@/components/account/profile-design/profile-toolbar";
import { ProfileNotificationBell } from "@/components/account/profile-design/profile-notification-bell";
import { EsportsSessionContext } from "./esports-initial-session";
import { esportsDefault, esportsDefaultDisplay } from "./hub-fonts";
import { useEsportsAccent } from "./use-esports-accent";
import { useEsportsColorMode } from "./use-esports-color-mode";
import s from "./esports-sidebar.module.css";
import "../account/profile-design/profile-notification-menu.css";
import "./esports-account-theme.css";

function accountPanelStyle(accent: EsportsAccent, colorMode: EsportsColorMode, publicTheme: boolean): CSSProperties {
  return {
    ...esportsThemeVariables(accent, colorMode),
    ...(publicTheme && {
      "--font-esports-ui": esportsDefault.style.fontFamily,
      "--font-esports-default-display": esportsDefaultDisplay.style.fontFamily,
    }),
  } as CSSProperties;
}

export function EsportsNotificationMenuPreview() {
  const { accent } = useEsportsAccent();
  const { colorMode } = useEsportsColorMode();
  return <div data-appearance="esports">
    <ProfileNotificationBell appearance="esports" navbar preview panelStyle={accountPanelStyle(accent, colorMode, true)} />
  </div>;
}

function EsportsThemeSwitcher({ colorMode, onColorModeChange }: {
  colorMode: EsportsColorMode; onColorModeChange: (mode: EsportsColorMode) => void;
}) {
  return <div className={s.themeSwitcher} role="group" aria-label="Theme">
    <button type="button" className={s.themeOption} onClick={() => onColorModeChange("light")} aria-label="Light theme" aria-pressed={colorMode === "light"} title="Light theme">
      <SunIcon size={17} aria-hidden="true" />
    </button>
    <button type="button" className={s.themeOption} onClick={() => onColorModeChange("dark")} aria-label="Dark theme" aria-pressed={colorMode === "dark"} title="Dark theme">
      <MoonIcon size={17} aria-hidden="true" />
    </button>
  </div>;
}

export function EsportsThemeSwitcherPreview() {
  const { colorMode, setColorMode } = useEsportsColorMode();
  return <EsportsThemeSwitcher colorMode={colorMode} onColorModeChange={setColorMode} />;
}

export function EsportsAccountControls({ accent, colorMode, onColorModeChange, accentControl }: {
  accent: EsportsAccent; colorMode: EsportsColorMode;
  onColorModeChange?: (mode: EsportsColorMode) => void; accentControl?: ReactNode;
}) {
  const initial = useContext(EsportsSessionContext);
  const account = useNavbarAccount(initial.account);
  const panelStyle = accountPanelStyle(accent, colorMode, Boolean(onColorModeChange));
  return <div className={`${s.accountActions} esports-account-controls`} data-appearance="esports" aria-label="Account controls" aria-busy={account === undefined}>
    {accentControl && <><span className={s.accountDivider} aria-hidden="true" />{accentControl}<span className={s.accountDivider} aria-hidden="true" /></>}
    {onColorModeChange && <>
      <EsportsThemeSwitcher colorMode={colorMode} onColorModeChange={onColorModeChange} />
      <span className={s.accountDivider} aria-hidden="true" />
    </>}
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
