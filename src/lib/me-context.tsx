'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface MeUser {
  id: string;
  email: string;
  displayName: string;
  role: 'USER' | 'ADMIN';
}

interface MeState {
  user: MeUser | null;
  unread: number;
  loading: boolean;
  refresh: () => Promise<void>;
}

const MeContext = createContext<MeState>({
  user: null,
  unread: 0,
  loading: true,
  refresh: async () => {},
});

export function useMe() {
  return useContext(MeContext);
}

export function MeProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MeUser | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      const data = await res.json();
      setUser(data.user ?? null);
      setUnread(data.meta?.unreadNotifications ?? 0);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <MeContext.Provider value={{ user, unread, loading, refresh }}>{children}</MeContext.Provider>
  );
}
