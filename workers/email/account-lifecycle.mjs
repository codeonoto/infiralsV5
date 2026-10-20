import {brandEmail,emailFonts} from './brand-email.mjs';

export function accountLifecycleEmail(kind,{dueAt}={}) {
  const deadline=dueAt?new Date(dueAt):null;
  if(kind==='scheduled'&&(!deadline||!Number.isFinite(deadline.getTime())))throw Error('DEADLINE_REQUIRED');
  const copy={
    scheduled:{subject:'Your INFIRALS account is deactivated',title:'Account deactivated.',paragraph:`Your INFIRALS account is deactivated and your public profile is hidden. Permanent deletion is scheduled for ${deadline?.toISOString().slice(0,19).replace('T',' ')} UTC. Sign in to INFIRALS and cancel deletion before that deadline if you want to keep your account.`,detail:'After the deadline, your INFIRALS account, profile and uploaded profile media will be permanently deleted. Your Google, Discord and other provider accounts are not deleted.'},
    cancelled:{subject:'Your INFIRALS account deletion was cancelled',title:'Account deletion cancelled.',paragraph:'The deletion request for your INFIRALS account was cancelled. Your account is active again and the scheduled deletion will not proceed.',detail:'If you did not cancel this request, visit INFIRALS directly to review your account and contact help@infirals.in.'},
    deleted:{subject:'Your INFIRALS account was permanently deleted',title:'Account permanently deleted.',paragraph:'Your INFIRALS account, profile and uploaded profile media have been permanently deleted. You can no longer sign in to this account, and the deletion cannot be undone.',detail:'This confirmation concerns your INFIRALS account only. Your Google, Discord and other connected provider accounts have not been deleted. Contact help@infirals.in if you have questions.'},
  }[kind];
  if(!copy)throw Error('INVALID_EMAIL_EVENT');
  const p=text=>`<p style="margin:0 0 18px;font-family:${emailFonts.body};font-size:16px;line-height:26px;color:#30302c;">${text}</p>`;
  const content=`<p style="margin:38px 0 12px;font-family:${emailFonts.mono};font-size:11px;line-height:18px;color:#62625c;letter-spacing:2px;font-weight:700;">YOUR INFIRALS ACCOUNT</p><h1 style="margin:0 0 22px;font-family:${emailFonts.display};font-size:32px;line-height:38px;color:#171715;font-weight:700;text-transform:uppercase;">${copy.title}</h1>${p(copy.paragraph)}${p(copy.detail)}`;
  return {subject:copy.subject,html:brandEmail({title:copy.subject,preheader:copy.paragraph,content}),text:`${copy.title}\n\n${copy.paragraph}\n\n${copy.detail}`};
}
