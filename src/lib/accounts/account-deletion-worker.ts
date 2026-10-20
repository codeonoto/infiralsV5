import "server-only";

type WorkerState={timer?:ReturnType<typeof setInterval>;running?:boolean;maintain?:()=>Promise<unknown>};
const shared=globalThis as typeof globalThis & {infiralsAccountDeletionWorker?:WorkerState};
export function startAccountDeletionWorker(service:{run:()=>Promise<unknown>},maintain?:()=>Promise<unknown>) {
 if(process.env.ACCOUNT_DELETION_WORKER_ENABLED!=="true"||process.env.NEXT_PHASE==="phase-production-build")return;
 const state=shared.infiralsAccountDeletionWorker??={};
 state.maintain=maintain;
 if(state.timer)return;
 const tick=async()=>{
  if(state.running)return;
  state.running=true;
  try{try{await state.maintain?.();}catch{/* History cleanup must not block account deletion. */}await service.run();}catch{/* Durable jobs remain queued for the next minute. */}
  finally{state.running=false;}
 };
 state.timer=setInterval(()=>void tick(),60000);state.timer.unref();
 void tick();
}
