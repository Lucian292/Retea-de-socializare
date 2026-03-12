export interface UserAuth {
  id: string;
  username: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
  displayName?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiry: string;
  user: UserAuth;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}
