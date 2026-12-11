import { apiClient } from "./api-client";
import type { CurrentUser } from "./api.types";

type AuthResult = { user: CurrentUser };

export function signUp(email: string, password: string) {
  return apiClient.post<AuthResult>("/auth/signup", { email, password });
}

export function logIn(email: string, password: string) {
  return apiClient.post<AuthResult>("/auth/login", { email, password });
}

export function logOut() {
  return apiClient.post<void>("/auth/logout");
}

export function fetchCurrentUser() {
  return apiClient.get<{ user: CurrentUser }>("/me");
}
