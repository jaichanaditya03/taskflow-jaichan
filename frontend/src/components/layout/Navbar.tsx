import { useEffect, useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { LogOut, CheckSquare, Sun, Moon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) return savedTheme === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    localStorage.setItem("theme", isDark ? "dark" : "light");
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const toggleTheme = () => setIsDark(!isDark);

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        <Link to="/projects" className="flex items-center gap-2 font-bold text-lg text-foreground">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <CheckSquare size={20} />
          </div>
          TaskFlow
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={toggleTheme}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          {user && (
            <>
              <span className="text-sm font-medium text-muted-foreground hidden sm:inline-block border-l border-border pl-4">
                {user.name}
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline-block">Logout</span>
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
