import { useState } from "react";
import { loginRequest, signupRequest } from "@/services/authService";
import { startAuthSession } from "@/lib/auth";

export const useAuth = () => {
  const [loading, setLoading] = useState(false);

  const signup = async (username: string, email: string, password: string) => {
    setLoading(true);
    try {
      const result = await signupRequest(username, email, password);
      return result;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const result = await loginRequest(email, password);

      if (result.ok) {
        startAuthSession({
          email,
          userId: result.user?.id,
          name: result.user?.username || "Farmer",
        });
      }

      return result;
    } finally {
      setLoading(false);
    }
  };

  return { signup, login, loading };
};
