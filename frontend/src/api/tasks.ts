import { apiClient } from "./client";
import { Task } from "../types";

export const updateTask = async (taskId: string, data: Partial<Task>): Promise<Task> => {
  const response = await apiClient.patch<Task>(`/tasks/${taskId}`, data);
  return response.data;
};

export const deleteTask = async (taskId: string): Promise<void> => {
  await apiClient.delete(`/tasks/${taskId}`);
};
