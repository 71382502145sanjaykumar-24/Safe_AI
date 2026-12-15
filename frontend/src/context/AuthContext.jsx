import React, { createContext, useContext, useEffect, useState } from "react";
import {
  auth,
  isFirebaseConfigured,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "../firebase";
import { api, setApiUserRole } from "../api";

const AuthContext = createContext(null);

const DEMO_ACCOUNTS = {
  admin: {
    uid: "demo-admin-01",
    name: "Dr. Kavitha Raman",
    email: "admin@safeway.ai",
    role: "admin",
    department: "SAFEWAY Operations Control",
  },
  traffic_authority: {
    uid: "demo-authority-01",
    name: "Inspector Arjun Nair",
    email: "authority@safeway.ai",
    role: "traffic_authority",
    department: "State Highway Traffic Patrol",
  },
  public_user: {
    uid: "demo-public-01",
    name: "Meera Sundaram",
    email: "citizen@safeway.ai",
    role: "public_user",
    department: "Commuter",
  },
};

const STORAGE_KEY = "safeway_ai_user";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.role) {
      setApiUserRole(user.role);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      setApiUserRole("public_user");
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [user]);

  const loginDemoRole = async (role) => {
    setLoading(true);
    try {
      const demo = DEMO_ACCOUNTS[role] || DEMO_ACCOUNTS.public_user;
      try {
        const res = await api.syncSession(demo);
        setUser(res.user);
      } catch {
        setUser(demo);
      }
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email, password) => {
    setLoading(true);
    try {
      if (isFirebaseConfigured && auth) {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const res = await api.syncSession({
          uid: cred.user.uid,
          email: cred.user.email,
          name: cred.user.displayName || email.split("@")[0],
        });
        setUser(res.user);
        return res.user;
      }

      // Demo mode credential login
      const matched = Object.values(DEMO_ACCOUNTS).find(
        (acc) => acc.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (matched) {
        const res = await api.syncSession(matched);
        setUser(res.user);
        return res.user;
      }
      const res = await api.syncSession({
        email: email.trim(),
        name: email.split("@")[0],
        role: "public_user",
      });
      setUser(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const registerUser = async ({ name, email, password, role }) => {
    setLoading(true);
    try {
      if (isFirebaseConfigured && auth) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const res = await api.syncSession({
          uid: cred.user.uid,
          name,
          email,
          role,
        });
        setUser(res.user);
        return res.user;
      }

      const res = await api.syncSession({ name, email, role });
      setUser(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseConfigured,
        loginDemoRole,
        loginWithEmail,
        registerUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
