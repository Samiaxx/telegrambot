import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  Activity,
  Box,
  CalendarClock,
  LayoutDashboard,
  MessageSquare,
  Settings as SettingsIcon,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Sources", href: "/sources", icon: Box },
  { name: "Channels", href: "/channels", icon: Activity },
  { name: "Schedules", href: "/schedules", icon: CalendarClock },
  { name: "Posts Log", href: "/posts", icon: MessageSquare },
  { name: "Settings", href: "/settings", icon: SettingsIcon },
];

export function Layout({ children, onLogout }: { children: React.ReactNode; onLogout?: () => void }) {
  const [location] = useLocation();

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <nav className="w-64 border-r bg-sidebar flex-shrink-0 flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center gap-2 font-bold text-lg text-primary tracking-tight">
            <Activity className="w-5 h-5" />
            <span>BARIGASTAFF</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1 font-mono uppercase">Control Room</div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
                data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}
              >
                <item.icon className="w-4 h-4" />
                {item.name}
              </Link>
            );
          })}
        </div>

        {onLogout && (
          <div className="p-4 border-t">
            <button
              onClick={onLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium w-full text-left text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        )}
      </nav>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
