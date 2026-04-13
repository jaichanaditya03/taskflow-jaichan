import { apiClient } from "./client";
import { Project, ProjectDetail, ProjectStats, Task } from "../types";

export const getProjects = async (): Promise<Project[]> => {
  const response = await apiClient.get<Project[]>("/projects/");
  return response.data;
};

export const createProject = async (data: Partial<Project>): Promise<Project> => {
  const response = await apiClient.post<Project>("/projects/", data);
  return response.data;
};

export const getProjectDetail = async (id: string): Promise<ProjectDetail> => {
  const response = await apiClient.get<ProjectDetail>(`/projects/${id}`);
  return response.data;
};

export const getProjectStats = async (id: string): Promise<ProjectStats> => {
  const response = await apiClient.get<ProjectStats>(`/projects/${id}/stats`);
  return response.data;
};

export const getProjectTasks = async (
  projectId: string,
  params?: { status?: string; assignee?: string }
): Promise<Task[]> => {
  const response = await apiClient.get<Task[]>(`/projects/${projectId}/tasks`, { params });
  return response.data;
};

export const createProjectTask = async (projectId: string, data: Partial<Task>): Promise<Task> => {
  const response = await apiClient.post<Task>(`/projects/${projectId}/tasks`, data);
  return response.data;
};
