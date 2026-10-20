// A save response may normalize the sent snapshot, but must never overwrite later edits.
export function acknowledgeSnapshot<T>(current:T, sent:T, confirmed:T):T {
  return JSON.stringify(current) === JSON.stringify(sent) ? confirmed : current;
}
