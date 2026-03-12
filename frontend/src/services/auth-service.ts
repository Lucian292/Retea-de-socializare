import { apiRequest } from "@/services/api-client";
import type { AuthResponse, LoginRequest, RegisterRequest } from "@/types/auth";

export const authService = {
  login: (payload: LoginRequest) =>
    apiRequest<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
      authenticated: false,
    }),

  register: (payload: RegisterRequest) =>
    apiRequest<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: payload,
      authenticated: false,
    }),

  refresh: (refreshToken: string) =>
    apiRequest<AuthResponse>("/api/v1/auth/refresh", {
      method: "POST",
      body: { refreshToken },
      authenticated: false,
    }),

  logout: (refreshToken: string) =>
    apiRequest<void>("/api/v1/auth/logout", {
      method: "POST",
      body: { refreshToken },
      authenticated: false,
    }),

  changePassword: (currentPassword: string, newPassword: string, confirmNewPassword: string) =>
    apiRequest<void>("/api/v1/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword, confirmNewPassword },
    }),

  forgotPassword: (email: string) =>
    apiRequest<void>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: { email },
      authenticated: false,
    }),

  resetPassword: (token: string, newPassword: string) =>
    apiRequest<void>("/api/v1/auth/reset-password", {
      method: "POST",
      body: { token, newPassword },
      authenticated: false,
    }),

  verifyEmail: (token: string) =>
    apiRequest<void>("/api/v1/auth/verify-email", {
      method: "GET",
    }),
};
