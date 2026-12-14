import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Stethoscope, ClipboardList, Info,
  Menu, X, Heart, ChevronRight, Video, BarChart2, Bot,
} from "lucide-react";
import { cn } from "@/utils/cn";

const NAV_ITEMS = [
  { to: "/",          label: "Dashboard",       icon: LayoutDashboard },
  { to: "/checker",   label: "Symptom Checker", icon: Stethoscope },
  { to: "/monitor",   label: "Live Monitor",    icon: Video },
  { to: "/analytics", label: "Analytics",       icon: BarChart2 },
  { to: "/assistant", label: "AI Assistant",    icon: Bot },
  { to: "/history",   label: "My History",      icon: ClipboardList },
  { to: "/about",     label: "About",           icon: Info },
];

function Logo({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-100">
      <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-teal-700 flex items-center justify-center shadow-sm">
        <Heart className="w-[18px] h-[18px] text-white" strokeWidth={2.5} />
      </div>
      <AnimatePresence>
        {!collapsed && (
          <motion.div initial={{ opacity:0,width:0 }} animate={{ opacity:1,width:"auto" }} exit={{ opacity:0,width:0 }} transition={{ duration:.18 }} className="overflow-hidden">
            <p className="text-sm font-bold text-slate-900 whitespace-nowrap leading-tight">HealthTrack AI</p>
            <p className="text-[10px] text-slate-400 whitespace-nowrap leading-tight">Your AI Companion</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ to, label, icon: Icon, collapsed }: { to:string; label:string; icon:React.ElementType; collapsed:boolean }) {
  return (
    <NavLink to={to} end={to==="/"} className={({ isActive }) =>
      cn("group flex items-center gap-3 px-3 py-2.5 mx-2 rounded-xl text-sm font-medium transition-all duration-150",
        isActive ? "bg-teal-50 text-teal-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-700")}>
      {({ isActive }) => (
        <>
          <Icon className={cn("flex-shrink-0 w-[18px] h-[18px] transition-colors", isActive ? "text-teal-700" : "text-slate-400 group-hover:text-slate-600")} />
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity:0,width:0 }} animate={{ opacity:1,width:"auto" }} exit={{ opacity:0,width:0 }} transition={{ duration:.18 }} className="overflow-hidden whitespace-nowrap flex-1">{label}</motion.span>
            )}
          </AnimatePresence>
          {!collapsed && isActive && <ChevronRight className="w-3 h-3 text-teal-400 flex-shrink-0" />}
        </>
      )}
    </NavLink>
  );
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <motion.aside animate={{ width: collapsed ? 68 : 220 }} transition={{ duration:.2, ease:"easeInOut" }}
      className="hidden md:flex flex-col h-screen sticky top-0 bg-white border-r border-slate-100 overflow-hidden z-10 flex-shrink-0">
      <Logo collapsed={collapsed} />
      <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto scrollbar-hide">
        {NAV_ITEMS.map((item) => <NavItem key={item.to} {...item} collapsed={collapsed} />)}
      </nav>
      <div className="border-t border-slate-100 p-3">
        <button onClick={() => setCollapsed(c => !c)}
          className="w-full flex items-center justify-center p-2 rounded-xl text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>
    </motion.aside>
  );
}

export function MobileNav() {
  const [open, setOpen] = useState(false);
  useLocation(); // re-render on route change to close
  return (
    <>
      <header className="md:hidden sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-100 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-600 to-teal-700 flex items-center justify-center">
            <Heart className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-sm font-bold text-slate-900">HealthTrack AI</span>
        </div>
        <button onClick={() => setOpen(true)} className="btn-icon"><Menu className="w-5 h-5" /></button>
      </header>
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
              className="fixed inset-0 bg-black/20 backdrop-blur-[2px] z-30 md:hidden" onClick={() => setOpen(false)} />
            <motion.div initial={{ x:"-100%" }} animate={{ x:0 }} exit={{ x:"-100%" }}
              transition={{ type:"spring", damping:28, stiffness:300 }}
              className="fixed left-0 top-0 h-full w-72 bg-white shadow-xl z-40 md:hidden flex flex-col">
              <div className="flex items-center justify-between px-4 py-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-teal-700 flex items-center justify-center">
                    <Heart className="w-5 h-5 text-white" strokeWidth={2.5} />
                  </div>
                  <div><p className="text-sm font-bold text-slate-900">HealthTrack AI</p><p className="text-[10px] text-slate-400">Your AI Companion</p></div>
                </div>
                <button onClick={() => setOpen(false)} className="btn-icon"><X className="w-4 h-4" /></button>
              </div>
              <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto">
                {NAV_ITEMS.map((item) => (
                  <NavLink key={item.to} to={item.to} end={item.to==="/"} onClick={() => setOpen(false)}
                    className={({ isActive }) => cn("flex items-center gap-3 px-4 py-3 mx-2 rounded-xl text-sm font-medium transition-colors",
                      isActive ? "bg-teal-50 text-teal-700" : "text-slate-500 hover:bg-slate-50")}>
                    {({ isActive }) => (<><item.icon className={cn("w-[18px] h-[18px]", isActive ? "text-teal-700" : "text-slate-400")} />{item.label}</>)}
                  </NavLink>
                ))}
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
