/** Only editable values determine whether this entry has been confirmed. */
export function gameEntryReviewKey(record) {
  return JSON.stringify([record.gameId,record.libraryGroup??null,record.platform??null,
    record.username??'',record.hours,record.completion,record.rank??'',record.status,record.mode]);
}

/** Confirming the current entry must visit every other unconfirmed entry before saving. */
export function nextUnreviewedGame(records,currentId,reviewed) {
  const index=records.findIndex(record=>record.gameId===currentId);
  const ordered=[...records.slice(index+1),...records.slice(0,index)];
  return ordered.find(record=>reviewed[record.gameId]!==gameEntryReviewKey(record))??null;
}
