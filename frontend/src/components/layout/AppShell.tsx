import { Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Sidebar, MobileNav } from "./Sidebar";
import { ToastContainer } from "@/components/ui/Toast";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useToast } from "@/hooks/useToast";
import { createContext, useContext } from "react";
import type { ToastType } from "@/types";

interface ToastContextValue { addToast: (message: string, type?: ToastType) => void; }
export const ToastContext = createContext<ToastContextValue>({ addToast: () => {} });
export function useAppToast() { return useContext(ToastContext); }

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

export function AppShell() {
  const { toasts, addToast, removeToast } = useToast();
  return (
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={{ addToast }}>
        <div className="flex h-screen overflow-hidden bg-slate-50">
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <MobileNav />
            {/* Top bar (desktop) */}
            <div className="hidden md:flex items-center justify-end px-6 py-3 border-b border-slate-100 bg-white/80 backdrop-blur-sm flex-shrink-0">
              <NotificationBell />
            </div>
            <main className="flex-1 overflow-y-auto">
              <Outlet />
            </main>
          </div>
        </div>
        <ToastContainer toasts={toasts} onRemove={removeToast} />
      </ToastContext.Provider>
    </QueryClientProvider>
  );
}
