import { onValue, query, ref, limitToLast } from 'firebase/database';
import { isDemoMode, requireDb } from '../config/firebase';
import { demoStore } from '../demo/demoStore';
import type { AuditLogEntry } from '../types/audit';

export function subscribeAuditLogs(
  onData: (logs: AuditLogEntry[]) => void,
  onError?: (error: Error) => void,
  maxItems = 200
): () => void {
  if (isDemoMode) {
    return demoStore.subscribeAuditLogs(onData);
  }
  const db = requireDb();
  const logsQuery = query(ref(db, 'auditLogs'), limitToLast(maxItems));

  return onValue(
    logsQuery,
    (snapshot) => {
      const val = snapshot.val() as Record<string, Omit<AuditLogEntry, 'id'>> | null;
      if (!val) {
        onData([]);
        return;
      }
      const list: AuditLogEntry[] = Object.entries(val).map(([id, data]) => ({
        id,
        ...data,
      }));
      list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      onData(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}
