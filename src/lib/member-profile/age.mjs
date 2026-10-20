// Calendar validation only. Future services define their own eligibility rules.
export function validProfileDob(dob,today=new Date().toISOString().slice(0,10)) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(dob)||dob.startsWith('0000-')||!/^\d{4}-\d{2}-\d{2}$/.test(today))return false;
  const date=new Date(dob+'T00:00:00Z');
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==dob||dob>today)return false;
  return true;
}
