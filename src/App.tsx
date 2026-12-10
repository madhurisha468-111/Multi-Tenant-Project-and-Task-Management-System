import { useEffect } from "react";
import { Toaster } from "sonner";
import AppRouter from "./routes/AppRouter";
import { useAuthStore } from "./stores/authStore";
import { useWorkspaceStore } from "./stores/workspaceStore";

function App() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const theme = useAuthStore((s) => s.preferences.theme);
  const syncWorkspacesForUser = useWorkspaceStore(
    (s) => s.syncWorkspacesForUser
  );

  // Sync isolated workspace list whenever auth user changes or reloads
  useEffect(() => {
    syncWorkspacesForUser(userId);
  }, [userId, syncWorkspacesForUser]);

  // Apply light/dark/system theme preference
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const isDark = theme === "dark" || (theme === "system" && prefersDark);
    root.classList.toggle("dark", isDark);
  }, [theme]);

  return (
    <>
      <AppRouter />
      <Toaster position="top-right" richColors closeButton />
    </>
  );
}

export default App;
