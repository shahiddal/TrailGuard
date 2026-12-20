import { useState, useEffect, useCallback } from "react";

import api from "../api/axios";
import { AuthContext } from "./auth-context";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    const { token, user } = response.data;

    localStorage.setItem("token", token);

    api.defaults.headers.common.Authorization =
      `Bearer ${token}`;

    setUser(user);

    return user;
  };

  const register = async (name, email, password) => {
    const response = await api.post("/auth/register", {
      name,
      email,
      password,
    });

    return response.data;
  };

  const logout = useCallback(() => {
    localStorage.removeItem("token");

    delete api.defaults.headers.common.Authorization;

    setUser(null);
  }, []);

  // Auto logout when token expires or becomes invalid
  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      (response) => response,
      (error) => {
        const requestUrl = error.config?.url || "";
        const isLoginRequest = requestUrl.includes("/auth/login");

        if (error.response?.status === 401 && !isLoginRequest) {
          logout();
        }

        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.response.eject(interceptorId);
    };
  }, [logout]);

  useEffect(() => {
    // Ignore the answer of an outdated request (StrictMode re-run)
    let ignore = false;

    const loadUser = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      api.defaults.headers.common.Authorization =
        `Bearer ${token}`;

      // A late answer must not log the user back in after logout
      // (or override a newer login with a different token)
      const isStale = () =>
        ignore || localStorage.getItem("token") !== token;

      try {
        const response = await api.get("/auth/me");
        if (isStale()) return;
        setUser(response.data.user);
      } catch {
        if (isStale()) return;
        localStorage.removeItem("token");
        delete api.defaults.headers.common.Authorization;
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadUser();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
