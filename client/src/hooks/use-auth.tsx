import { createContext, ReactNode, useContext, useEffect, useRef } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { insertUserSchema, User as SelectUser, InsertUser } from "@shared/schema";
import { getQueryFn, apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Tipos para o contexto de autenticação
type JWTPayload = {
  userId: number;
  username: string;
  name: string;
  role: string;
  clientAccess?: string | null;
};

type LoginResponse = {
  user: JWTPayload;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

type AuthContextType = {
  user: JWTPayload | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<LoginResponse, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<SelectUser, Error, InsertUser>;
};

type LoginData = Pick<InsertUser, "username" | "password">;

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Query para buscar usuário (valida JWT via middleware)
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<JWTPayload | undefined, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  // Auto-refresh: Renovar token a cada 10 minutos
  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');

    if (accessToken && refreshToken && user) {
      console.log('[Auth] Starting auto-refresh timer (every 10 minutes)');
      
      // Configurar interval de 10 minutos
      refreshIntervalRef.current = setInterval(async () => {
        try {
          console.log('[Auth] Attempting to refresh token...');
          
          const res = await fetch('/api/auth/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken })
          });

          if (res.ok) {
            const data = await res.json();
            localStorage.setItem('accessToken', data.accessToken);
            console.log('[Auth] ✅ Token refreshed successfully');
          } else if (res.status === 401) {
            // Refresh token expirou ou foi revogado - fazer logout
            console.log('[Auth] ❌ Refresh token expired - logging out');
            logoutMutation.mutate();
          } else {
            // Erro temporário - ignorar e tentar no próximo ciclo
            console.warn('[Auth] ⚠️ Failed to refresh token (status ' + res.status + '), will retry');
          }
        } catch (error) {
          // Erro de rede - modo offline, ignorar
          console.warn('[Auth] ⚠️ Network error during refresh (offline mode), will retry');
        }
      }, 10 * 60 * 1000); // 10 minutos
    }

    return () => {
      if (refreshIntervalRef.current) {
        console.log('[Auth] Stopping auto-refresh timer');
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [user]);

  const loginMutation = useMutation<LoginResponse, Error, LoginData>({
    mutationFn: async (credentials: LoginData) => {
      const res = await apiRequest("/api/login", "POST", credentials);
      return await res.json();
    },
    onSuccess: (data) => {
      console.log('[Auth] Login successful, storing tokens');
      // Armazenar ambos os tokens
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      queryClient.setQueryData(["/api/user"], data.user);
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation<SelectUser, Error, InsertUser>({
    mutationFn: async (credentials: InsertUser) => {
      const res = await apiRequest("/api/register", "POST", credentials);
      return await res.json();
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["/api/user"], user);
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      const refreshToken = localStorage.getItem('refreshToken');
      await apiRequest("/api/logout", "POST", { refreshToken });
    },
    onSuccess: () => {
      console.log('[Auth] Logout successful, clearing data');
      // Limpar tokens do localStorage
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      
      // Limpar todos os dados em cache
      queryClient.clear();
      
      // Recarregar a página para garantir que não haja dados residuais
      window.location.reload();
    },
    onError: (error: Error) => {
      console.error('[Auth] Logout error, clearing data anyway');
      // Mesmo em caso de erro, limpar dados locais
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      queryClient.clear();
      window.location.reload();
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
