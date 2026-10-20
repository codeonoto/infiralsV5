/** Import eligibility survives manual edits; only matching evidence earns a Steam stats label. */
export function steamImportState(record,imported,connections,profile) {
  if(!imported||record.provider!=='steam')return {};
  const proof=connections.find(item=>item.provider==='steam'&&item.verifiedAt&&item.url===`https://steamcommunity.com/profiles/${imported.steam_id}`);
  if(!proof||!profile?.gamingLinks?.some(link=>link.provider==='steam'&&link.url===proof.url&&link.handle===proof.label))return {};
  const state={steamImportAvailable:true};
  if(record.hours!==imported.hours||record.completion!==imported.completion||record.rank!=='')return state;
  return {...state,mode:'linked',source:'steam',importedAt:imported.imported_at,achievementsUnlocked:imported.unlocked,achievementsTotal:imported.total,completionStatus:imported.completion_status??'unavailable'};
}
