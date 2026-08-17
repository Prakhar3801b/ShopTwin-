import React, { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "../utils/api";

interface OwnerAccessContextType {
  isOwnerVerified: boolean;
  isCheckingOwnerAccess: boolean;
  requestOwnerAccess: () => Promise<boolean>;
  logoutOwnerAccess: () => Promise<void>;
}

const OwnerAccessContext = createContext<OwnerAccessContextType | undefined>(undefined);

export const OwnerAccessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOwnerVerified, setIsOwnerVerified] = useState(false);
  const [isCheckingOwnerAccess, setIsCheckingOwnerAccess] = useState(true);

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      try {
        const response = await apiFetch("/api/auth/owner/session");
        const data = await response.json();
        if (active) {
          setIsOwnerVerified(Boolean(data.verified));
        }
      } catch {
        if (active) {
          setIsOwnerVerified(false);
        }
      } finally {
        if (active) {
          setIsCheckingOwnerAccess(false);
        }
      }
    };

    loadSession();

    return () => {
      active = false;
    };
  }, []);

  const requestOwnerAccess = async (): Promise<boolean> => {
    const accessCode = window.prompt("Enter the owner access code to unlock financial data.");
    if (!accessCode) {
      return false;
    }

    setIsCheckingOwnerAccess(true);
    try {
      const response = await apiFetch("/api/auth/owner/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode }),
      });

      if (!response.ok) {
        window.alert("Owner access code was not accepted.");
        setIsOwnerVerified(false);
        return false;
      }

      setIsOwnerVerified(true);
      return true;
    } catch {
      window.alert("Unable to verify owner access right now.");
      setIsOwnerVerified(false);
      return false;
    } finally {
      setIsCheckingOwnerAccess(false);
    }
  };

  const logoutOwnerAccess = async () => {
    setIsCheckingOwnerAccess(true);
    try {
      await apiFetch("/api/auth/owner/logout", {
        method: "POST",
      });
    } finally {
      setIsOwnerVerified(false);
      setIsCheckingOwnerAccess(false);
    }
  };

  return (
    <OwnerAccessContext.Provider
      value={{
        isOwnerVerified,
        isCheckingOwnerAccess,
        requestOwnerAccess,
        logoutOwnerAccess,
      }}
    >
      {children}
    </OwnerAccessContext.Provider>
  );
};

export function useOwnerAccess() {
  const context = useContext(OwnerAccessContext);
  if (!context) {
    throw new Error("useOwnerAccess must be used within an OwnerAccessProvider");
  }
  return context;
}
