import { createContext, useContext } from "react";

export const AuthContext = createContext({
  user: null,
  token: null,
  isLoading: true,
  setUser: () => {},
  startSession: () => {},
  endSession: () => {},
});

export const useAuthContext = () => useContext(AuthContext);
