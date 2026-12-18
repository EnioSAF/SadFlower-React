import React, { useCallback, useEffect, useState } from "react";
import { AuthContext } from "/context/AuthContext";
import { AUTH_TOKEN } from "./constant";
import { fetchProfile } from "./accountApi";
import { clearLegacyAccountData, clearSession, getToken, setToken } from "./strapitoken";

const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const startSession = useCallback((session) => {
    clearLegacyAccountData();
    setToken(session.token);
    setSession(session);
    setIsLoading(false);
  }, []);

  const endSession = useCallback((token) => {
    if (getToken() !== token) return;
    clearSession();
    setSession(null);
    setIsLoading(false);
  }, []);

  const setUser = useCallback((user, token) => {
    if (getToken() !== token) return;
    setSession((current) => current?.token === token && current.user.id === user.id
      ? { token, user }
      : current);
  }, []);

  useEffect(() => {
    let controller;

    async function restoreSession() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const token = getToken();
      setSession(null);
      setIsLoading(Boolean(token));
      if (!token) return;

      const isCurrent = () => !request.signal.aborted && getToken() === token;
      try {
        const user = await fetchProfile(token, request.signal);
        if (isCurrent()) setSession({ token, user });
      } catch (error) {
        if (isCurrent() && [401, 403].includes(error.status)) endSession(token);
      } finally {
        if (isCurrent()) setIsLoading(false);
      }
    }

    function handleStorage({ key, storageArea }) {
      if (storageArea === window.localStorage && (key === AUTH_TOKEN || key === null)) {
        restoreSession();
      }
    }

    clearLegacyAccountData();
    restoreSession();
    window.addEventListener("storage", handleStorage);
    return () => {
      controller?.abort();
      window.removeEventListener("storage", handleStorage);
    };
  }, [endSession]);

  return (
    <AuthContext.Provider
      value={{ user: session?.user ?? null, token: session?.token ?? null, setUser, startSession, endSession, isLoading }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
