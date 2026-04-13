import { apiClient } from "./client";
import { AuthResponse } from "../types";

export const login = async (data: Record<string, string>): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>("/auth/login", data);
  return response.data;
};

export const register = async (data: Record<string, string>): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>("/auth/register", data);
  return response.data;
};
