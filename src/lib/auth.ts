// 认证相关的类型定义
export interface AuthState {
  isAuthenticated: boolean;
  loading: boolean;
}

export interface AuthContextType extends AuthState {
  login: (accessCode: string) => Promise<boolean>;
  logout: () => void;
}

// 本地存储键名
export const AUTH_STORAGE_KEY = 'csch_auth_token';

// 访问码常量
export const VALID_ACCESS_CODE = 'csch902';