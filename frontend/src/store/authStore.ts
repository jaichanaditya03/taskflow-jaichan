import { create } from "zustand";
import { persist } from "zustand/middleware";
import { User, AuthResponse } from "../types";

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (data: AuthResponse) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (data) => set({ token: data.token, user: data.user }),
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: "auth-storage",
    }
  )
);
