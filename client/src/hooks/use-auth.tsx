import { createContext, ReactNode, useContext, useEffect, useRef } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { User as SelectUser, InsertUser } from "@shared/schema";
import { apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type AuthContextType = {
  user: SelectUser | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<LoginResponse, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<SelectUser, Error, InsertUser>;
};

type LoginData = Pick<InsertUser, "username" | "password">;

interface LoginResponse {
  user: SelectUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

interface RefreshResponse {
  accessToken: string;
  expiresIn: number;
}

// Token management in localStorage
const TOKEN_STORAGE_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

function setAccessToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

function setRefreshToken(token: string): void {
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

function clearTokens(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

// Custom fetch function that includes JWT token
async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAccessToken();
  const headers = new Headers(options.headers);
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  headers.set('Content-Type', 'application/json');

  return fetch(url, {
    ...options,
    headers,
  });
}

// Refresh access token using refresh token
async function refreshAccessToken(): Promise<string | null> {
  try {
    const refreshToken = getRefreshToken();
    
    if (!refreshToken) {
      console.log('[AUTH] No refresh token available');
      return null;
    }

    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (response.ok) {
      const data: RefreshResponse = await response.json();
      setAccessToken(data.accessToken);
      console.log('[AUTH] Access token refreshed successfully');
      return data.accessToken;
    } else if (response.status === 401) {
      // Refresh token expired or invalid
      console.log('[AUTH] Refresh token expired, logging out');
      clearTokens();
      queryClient.clear();
      window.location.reload();
      return null;
    } else {
      console.log('[AUTH] Failed to refresh token, status:', response.status);
      return null;
    }
  } catch (error) {
    // Network error - don't logout, just log the error
    console.log('[AUTH] Network error refreshing token, will retry later:', error);
    return null;
  }
}

// Fetch current user with JWT
async function fetchCurrentUser(): Promise<SelectUser | null> {
  try {
    const response = await fetchWithAuth('/api/user');

    if (response.ok) {
      return await response.json();
    } else if (response.status === 401) {
      // Token might be expired, try refreshing
      const newToken = await refreshAccessToken();
      
      if (newToken) {
        // Retry with new token
        const retryResponse = await fetchWithAuth('/api/user');
        if (retryResponse.ok) {
          return await retryResponse.json();
        }
      }
      
      return null;
    } else {
      console.error('[AUTH] Error fetching user:', response.status);
      return null;
    }
  } catch (error) {
    console.error('[AUTH] Network error fetching user:', error);
    // Don't clear tokens on network error - user might be offline
    return null;
  }
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Query current user
  const {
    data: user,
    error,
    isLoading,
    refetch,
  } = useQuery<SelectUser | null, Error>({
    queryKey: ["/api/user"],
    queryFn: fetchCurrentUser,
    retry: false,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });

  // Setup auto-refresh every 10 minutes
  useEffect(() => {
    const hasTokens = getAccessToken() && getRefreshToken();

    if (hasTokens && user) {
      console.log('[AUTH] Setting up auto-refresh (every 10 minutes)');
      
      // Clear any existing interval
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }

      // Refresh token every 10 minutes (600000ms)
      refreshIntervalRef.current = setInterval(async () => {
        console.log('[AUTH] Running auto-refresh...');
        const newToken = await refreshAccessToken();
        
        if (newToken) {
          // Refetch user data with new token
          refetch();
        }
      }, 10 * 60 * 1000); // 10 minutes

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
      };
    } else {
      // Clear interval if no tokens or no user
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    }
  }, [user, refetch]);

  const loginMutation = useMutation<LoginResponse, Error, LoginData>({
    mutationFn: async (credentials: LoginData) => {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Login failed');
      }

      return await res.json();
    },
    onSuccess: (data) => {
      // Store both tokens
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      
      // Update user in cache
      queryClient.setQueryData(["/api/user"], data.user);
      
      console.log('[AUTH] Login successful');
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
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Registration failed');
      }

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
      const refreshToken = getRefreshToken();
      
      if (refreshToken) {
        // Attempt to revoke refresh token on server
        await fetch('/api/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refreshToken }),
        });
      }
    },
    onSuccess: () => {
      console.log('[AUTH] Logout successful');
      
      // Clear auto-refresh interval
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
      
      // Clear tokens
      clearTokens();
      
      // Clear cache
      queryClient.clear();
      
      // Reload page
      window.location.reload();
    },
    onError: (error: Error) => {
      // Even on error, clear local data
      console.error('[AUTH] Logout error:', error);
      
      clearTokens();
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
