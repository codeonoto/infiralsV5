import "server-only";
import {spawn} from "node:child_process";
import {readFile} from "node:fs/promises";
import path from "node:path";

const connections=new Map<string,number>();
export function logStreamSlot(actor:string){
  if((connections.get(actor)??0)>=2||[...connections.values()].reduce((a,b)=>a+b,0)>=6)return null;
  connections.set(actor,(connections.get(actor)??0)+1);
  let released=false;
  return ()=>{if(released)return;released=true;const count=(connections.get(actor)??1)-1;if(count)connections.set(actor,count);else connections.delete(actor);};
}

export async function openLogStream(service:string,signal:AbortSignal,release:()=>void){
  const file=path.join(process.cwd(),"scripts/hosting/oracle-admin-live-logs.py");
  const script=await readFile(file,"utf8");
  const remote=process.env.NODE_ENV==="development"&&process.env.INFIRALS_LOCAL_BACKEND==="oracle";
  function source(){
    // Keep local credentials out of the production trace and package.
    if(process.env.NODE_ENV==="development"&&remote){
      const ssh=process.platform==="win32"?path.join(process.env.WINDIR??"C:/Windows","System32/OpenSSH/ssh.exe"):"ssh";
      const key=process.env.INFIRALS_ORACLE_SSH_KEY;
      if(!key)throw Error("Start local development through the Oracle launcher.");
      return spawn(ssh,["-i",key,"-o","IdentitiesOnly=yes","-o","BatchMode=yes","-o","StrictHostKeyChecking=yes","-o","ConnectTimeout=10",process.env.INFIRALS_ORACLE_SSH_HOST||"ubuntu@92.4.89.121","sudo","-n","python3","-u","-",service],{windowsHide:true,stdio:["pipe","pipe","ignore"]});
    }
    return spawn("python3",["-u",file,service],{windowsHide:true,stdio:["pipe","pipe","ignore"]});
  }
  const child=source();
  const encoder=new TextEncoder();let stopped=false,timer:ReturnType<typeof setTimeout>|undefined;
  let finish:()=>void=()=>{};
  const stop=()=>{if(stopped)return;stopped=true;if(timer)clearTimeout(timer);signal.removeEventListener("abort",stop);child.kill();release();finish();};
  const stream=new ReadableStream<Uint8Array>({
    start(controller){
      let buffer="";
      const send=(event:string,value:unknown)=>{if(stopped)return;try{if((controller.desiredSize??0)<-256){stop();return;}controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`));}catch{stop();}};
      finish=()=>{try{controller.close();}catch{}};
      controller.enqueue(encoder.encode("retry: 1500\n\n"));
      child.stdout.setEncoding("utf8");
      child.stdout.on("data",(chunk:string)=>{
        buffer+=chunk;if(buffer.length>131072){stop();return;}
        let end:number;
        while((end=buffer.indexOf("\n"))>=0){const raw=buffer.slice(0,end);buffer=buffer.slice(end+1);try{const value=JSON.parse(raw);if(value.type==="ready"||value.type==="heartbeat")send("heartbeat",{at:Date.now()});else if(value.type==="line"&&typeof value.line?.message==="string"&&value.line.message.length<=280&&Number.isFinite(value.line.level))send("log",{at:String(value.line.at??""),level:value.line.level,message:value.line.message});}catch{}}
      });
      child.on("error",()=>{send("unavailable",{});stop();});
      child.on("close",()=>stop());
      child.stdin.on("error",()=>{});
      child.stdin.end(remote?script:undefined);
      timer=setTimeout(stop,62000);
      signal.addEventListener("abort",stop,{once:true});if(signal.aborted)stop();
    },
    cancel(){stop();},
  });
  return stream;
}
