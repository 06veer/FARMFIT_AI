import config from "@/config";

interface ApiResponse {
  ok: boolean;
  message: string;
  user?: {
    id: number;
    username?: string;
    email: string;
  };
}

const API_BASE = config.api.baseURL;

export const signupRequest = async (username: string, email: string, password: string): Promise<ApiResponse> => {
  const response = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });

  const data = await response.json();
  return data;
};

export const loginRequest = async (email: string, password: string): Promise<ApiResponse> => {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();
  return data;
};
