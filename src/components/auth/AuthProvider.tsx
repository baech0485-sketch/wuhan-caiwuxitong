'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AuthContextType } from '@/lib/types';

// 创建认证上下文
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 认证上下文Provider
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  // 检查服务端会话状态（基于HttpOnly Cookie）
  const checkAuthStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
        cache: 'no-store'
      });
      if (!response.ok) {
        setIsAuthenticated(false);
        return;
      }

      const data = await response.json();
      setIsAuthenticated(Boolean(data?.data?.isAuthenticated));
    } catch (error) {
      console.error('检查认证状态失败:', error);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  // 登录函数
  const login = useCallback(async (accessCode: string): Promise<boolean> => {
    setLoading(true);

    // 减少延迟以提升用户体验
    const startTime = Date.now();

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode })
      });

      const elapsed = Date.now() - startTime;
      const minDelay = response.ok ? 50 : 200;
      if (elapsed < minDelay) {
        await new Promise(resolve => setTimeout(resolve, minDelay - elapsed));
      }

      if (response.ok) {
        const sessionResponse = await fetch('/api/auth/me', {
          credentials: 'include',
          cache: 'no-store'
        });

        if (sessionResponse.ok) {
          const sessionData = await sessionResponse.json();
          const authenticated = Boolean(sessionData?.data?.isAuthenticated);
          setIsAuthenticated(authenticated);
          return authenticated;
        }

        setIsAuthenticated(false);
        return false;
      }

      setIsAuthenticated(false);
      return false;
    } catch (error) {
      console.error('登录失败:', error);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // 登出函数
  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
      setIsAuthenticated(false);
    } catch (error) {
      console.error('登出失败:', error);
    }
  }, []);

  // 组件挂载时检查认证状态
  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  const contextValue: AuthContextType = {
    isAuthenticated,
    loading,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// 使用认证上下文的Hook
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth必须在AuthProvider内部使用');
  }
  return context;
}
