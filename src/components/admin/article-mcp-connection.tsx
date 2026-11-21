"use client";

import {useEffect,useState} from "react";
import {CopyIcon,KeyIcon} from "@phosphor-icons/react";
import {formatContentDate} from "@/lib/content/format";
import {AdminButton,AdminPanel} from "./admin-ui";
import s from "./article-mcp-connection.module.css";

const endpoint="/api/admin/articles/mcp-token";
type TokenStatus={expiresAt:string|null;token?:string;error?:string};

export function ArticleMcpConnection(){
  const [status,setStatus]=useState<TokenStatus|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");

  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      try{
        const response=await fetch(endpoint,{cache:"no-store",signal:controller.signal});
        const data:TokenStatus=await response.json();
        if(!response.ok)throw Error(data.error);
        setStatus(data);
      }catch{
        if(!controller.signal.aborted)setError("MCP connection settings are unavailable.");
      }
    }
    void load();
    return ()=>controller.abort();
  },[]);

  async function change(method:"POST"|"DELETE"){
    setBusy(true);
    setMessage("");
    setError("");
    try{
      const response=await fetch(endpoint,{method,cache:"no-store"});
      const data:TokenStatus=await response.json();
      if(!response.ok)throw Error(data.error);
      setStatus(data);
      setMessage(method==="POST"?"Token ready to copy.":"Token revoked.");
    }catch{
      setError("The change could not be confirmed. Reload Creator Room to check the token status.");
    }finally{
      setBusy(false);
    }
  }

  async function copy(){
    if(!status?.token)return;
    try{
      await navigator.clipboard.writeText(status.token);
      setError("");
      setMessage("Token copied.");
    }catch{
      setError("Clipboard access is unavailable. Select and copy the token.");
    }
  }

  return <AdminPanel title="MCP connection" icon={KeyIcon}>
    <div className={s.body}>
      <p>Connect Antigravity or another MCP client to write drafts and choose their Creator Room authors.</p>
      {status&&<>
        <p>{status.expiresAt?`Token expires ${formatContentDate(status.expiresAt)}. Replacing it disconnects clients using the previous token.`:"Create a token to connect a client. It expires after 30 days."}</p>
        <div className={s.actions}>
          <AdminButton disabled={busy} onClick={()=>void change("POST")}>{status.expiresAt?"Replace token":"Create token"}</AdminButton>
          {status.expiresAt&&<AdminButton disabled={busy} variant="secondary" onClick={()=>void change("DELETE")}>Revoke token</AdminButton>}
        </div>
        {status.token&&<div className={s.actions}>
          <label className={s.token}>Access token
            <input type="password" readOnly autoComplete="off" spellCheck={false} value={status.token} onFocus={event=>event.currentTarget.select()}/>
          </label>
          <AdminButton icon={CopyIcon} disabled={busy} variant="secondary" onClick={()=>void copy()}>Copy token</AdminButton>
        </div>}
      </>}
      {message&&<p role="status">{message}</p>}
      {error&&<p className={s.error} role="alert">{error}</p>}
    </div>
  </AdminPanel>;
}
