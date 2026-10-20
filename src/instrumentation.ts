export async function register() {
 if(process.env.NEXT_PHASE==="phase-production-build")return;
 if(process.env.NEXT_RUNTIME==="nodejs"&&process.env.MEMBER_PROFILE_ENABLED==="true"&&process.env.ACCOUNT_DELETION_WORKER_ENABLED==="true") {
  const {accountDeletions}=await import("@/lib/member-profile/server");
  try{accountDeletions();}catch{/* The account screen reports configuration errors; other routes can still start. */}
 }
}
