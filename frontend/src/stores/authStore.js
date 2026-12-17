import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isLoggedIn: false,
      isDemo: false,
      login: (user, token) => set({ user, token, isLoggedIn: true, isDemo: false }),
      enterDemoMode: () =>
        set({
          user: {
            id: 1,
            username: 'linxi',
            nickname: '林溪',
            avatar: '',
          },
          token: 'demo-local-token',
          isLoggedIn: true,
          isDemo: true,
        }),
      logout: () => set({ user: null, token: null, isLoggedIn: false, isDemo: false }),
    }),
    {
      name: 'moneyNote-auth',
    },
  ),
);
