import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { getCachedUser } from "@siloggers/core/sync";
import {
  clearSession,
  localDb,
  refreshAuthSession,
  syncWithServer,
} from "../db.ts";

/**
 * Manages cached/verified user session, online/offline state,
 * manual/automatic sync, and unsynced local record count.
 */
export function useAuthSync() {
  const [user, setUser] = useState<string | null>(() => getCachedUser());
  const [authChecked, setAuthChecked] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  const unsyncedCount = useLiveQuery(async () => {
    const [tr, en] = await Promise.all([
      localDb.tracks.where("synced").equals(0).count(),
      localDb.entries.where("synced").equals(0).count(),
    ]);
    return tr + en;
  }, [], 0);

  const triggerSync = useCallback(async () => {
    setIsSyncing(true);
    await syncWithServer();
    setIsSyncing(false);
  }, []);

  const checkSession = useCallback(async () => {
    const nextUser = await refreshAuthSession();
    setUser(nextUser);
    setAuthChecked(true);
    if (nextUser) {
      void triggerSync();
    }
  }, [triggerSync]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void checkSession();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    void checkSession();

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [checkSession]);

  const logout = useCallback(async () => {
    await clearSession();
    setUser(null);
  }, []);

  return {
    user,
    authChecked,
    isOnline,
    isSyncing,
    unsyncedCount,
    triggerSync,
    checkSession,
    logout,
  };
}
