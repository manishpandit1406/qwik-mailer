import { useState, useEffect } from "react";

export type TeamRole = "owner" | "admin" | "member" | "viewer";

export function useRole() {
  // Always start as null so SSR and initial client hydration match identically.
  const [role, setRole] = useState<TeamRole | null>(null);

  useEffect(() => {
    const readRole = () => {
      const storedRole = localStorage.getItem("mf_active_team_role") as TeamRole | null;
      setRole(storedRole || "owner");
    };

    readRole();
    window.addEventListener("storage", readRole);
    window.addEventListener("team-role-updated", readRole);
    return () => {
      window.removeEventListener("storage", readRole);
      window.removeEventListener("team-role-updated", readRole);
    };
  }, []);

  return {
    role,
    isViewer: role === "viewer",
    isMember: role === "member",
    isAdmin: role === "admin",
    isOwner: role === "owner",
    canMutate: role === "owner" || role === "admin" || role === "member",
    canAdmin: role === "owner" || role === "admin",
  };
}
