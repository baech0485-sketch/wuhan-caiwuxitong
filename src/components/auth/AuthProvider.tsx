'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AuthContextType } from '@/lib/types';

// 认证常量
const VALID_ACCESS_CODE = 'csch902';
const AUTH_STORAGE_KEY = 'csch_auth_token';

// 创建认证上下文
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// 认证上下文Provider
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  // 检查本地存储的登录状态
  const checkAuthStatus = useCallback(() => {
    try {
      const token = localStorage.getItem(AUTH_STORAGE_KEY);
      if (token) {
        // 简单验证token是否有效
        const isValid = token === btoa(VALID_ACCESS_CODE);
        setIsAuthenticated(isValid);
        if (!isValid) {
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      }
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
    
    // 添加最小延迟以提供视觉反馈（减少到150ms）
    const startTime = Date.now();
    
    try {
      if (accessCode === VALID_ACCESS_CODE) {
        // 生成简单token并存储
        const token = btoa(accessCode);
        localStorage.setItem(AUTH_STORAGE_KEY, token);
        setIsAuthenticated(true);
        
        // 确保最小延迟用于提供用户反馈
        const elapsed = Date.now() - startTime;
        if (elapsed < 150) {
          await new Promise(resolve => setTimeout(resolve, 150 - elapsed));
        }
        
        return true;
      } else {
        // 错误情况稍微延长一点以防暴力破解
        const elapsed = Date.now() - startTime;
        if (elapsed < 200) {
          await new Promise(resolve => setTimeout(resolve, 200 - elapsed));
        }
        return false;
      }
    } catch (error) {
      console.error('登录失败:', error);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // 登出函数
  const logout = useCallback(() => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('登出失败:', error);
    }
  }, []);

  // 组件挂载时检查认证状态
  useEffect(() => {
    checkAuthStatus();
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