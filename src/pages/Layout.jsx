
import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Home, Library, Target, TrendingUp, Settings, PlayCircle, Menu, X, Calendar, MessageCircle, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { SheetTrigger } from "@/components/ui/sheet";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });
  
  const navItems = [
    { name: "Today", path: createPageUrl("Today"), icon: Home },
    { name: "Library", path: createPageUrl("Library"), icon: Library },
    { name: "Goals", path: createPageUrl("Goals"), icon: Target },
    { name: "Progress", path: createPageUrl("Progress"), icon: TrendingUp },
    { name: "Settings", path: createPageUrl("Settings"), icon: User },
  ];

  const menuItems = [
    { name: "Dashboard", path: createPageUrl("Today"), icon: Home, description: "Your home page" },
    { name: "Exercise Videos", path: createPageUrl("Videos"), icon: PlayCircle, description: "Browse video library" },
    { name: "My Weekly Plan", path: createPageUrl("Goals"), icon: Calendar, description: "View & customize plan" },
    { name: "Progress Tracking", path: createPageUrl("Progress"), icon: TrendingUp, description: "Track measurements" },
    { name: "Profile & Settings", path: createPageUrl("Settings"), icon: User, description: "Account settings" },
  ];

  const isActive = (path) => location.pathname === path;

  const handleMenuClick = (path) => {
    setMenuOpen(false);
  };

  // Show bottom nav on ALL pages now (including Onboarding)
  const showBottomNav = true;

  return (
    <div className="min-h-screen text-white" style={{ background: '#0e0e2a' }}>
      <style>{`
        :root {
          --primary: 280 90% 65%;
          --primary-dark: 280 90% 55%;
          --accent: 320 85% 65%;
          --bg-dark: 14 14 42;
          --card-dark: 222 47% 8%;
        }
        
        body {
          background: #0e0e2a;
        }
        
        .glow-effect {
          box-shadow: 0 0 20px rgba(168, 85, 247, 0.2);
        }
        
        .gradient-text {
          background: linear-gradient(135deg, #a855f7 0%, #ec4899 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .bottom-nav-shadow {
          box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.6);
        }

        /* Force bottom nav to always be visible */
        .bottom-nav-fixed {
          position: fixed !important;
          bottom: 0 !important;
          left: 0 !important;
          right: 0 !important;
          z-index: 99999 !important;
          pointer-events: auto !important;
        }
      `}</style>

      {/* Top Header - Hide on Onboarding */}
      {currentPageName !== "Onboarding" && (
        <header className="sticky top-0 z-50 border-b border-slate-800/50 shadow-lg" style={{ background: 'rgba(14, 14, 42, 0.95)', backdropFilter: 'blur(16px)' }}>
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="flex items-center justify-between h-16">
              <Link to={createPageUrl("Today")} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center glow-effect">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-xl font-bold gradient-text">PilatesFlow AI</h1>
                  <p className="text-xs text-slate-400">Your Personal Coach</p>
                </div>
              </Link>

              <div className="flex items-center gap-4">
                {profile && (
                  <div className="hidden md:flex items-center gap-3 px-4 py-2 rounded-lg bg-slate-800/50 border border-slate-700">
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-sm font-bold">
                      {profile.full_name?.charAt(0) || profile.email?.charAt(0) || '?'}
                    </div>
                    <div className="text-sm">
                      <div className="font-medium text-slate-200">{profile.full_name || 'User'}</div>
                      <div className="text-xs text-slate-400 capitalize">{profile.experience_level || 'Member'}</div>
                    </div>
                  </div>
                )}

                <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                  <SheetTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-slate-300 hover:text-white hover:bg-slate-800"
                      aria-label="Open menu"
                    >
                      <Menu className="w-6 h-6" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent className="bg-slate-900 border-slate-800 text-white w-80">
                    <SheetHeader>
                      <SheetTitle className="flex items-center gap-3 text-white">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                          <Sparkles className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="gradient-text font-bold text-lg">PilatesFlow AI</div>
                          <div className="text-xs text-slate-400 font-normal">Your AI Pilates Coach</div>
                        </div>
                      </SheetTitle>
                    </SheetHeader>

                    {profile && (
                      <div className="mt-6 p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-lg font-bold">
                            {profile.full_name?.charAt(0) || profile.email?.charAt(0) || '?'}
                          </div>
                          <div>
                            <div className="font-semibold">{profile.full_name || 'User'}</div>
                            <div className="text-sm text-slate-400">{profile.email}</div>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3">
                          <div className="flex-1 bg-slate-800/50 rounded-lg p-2 text-center">
                            <div className="text-xl">🔥</div>
                            <div className="text-xs text-slate-400 mt-1">{profile.current_streak || 0} Day Streak</div>
                          </div>
                          <div className="flex-1 bg-slate-800/50 rounded-lg p-2 text-center">
                            <div className="text-xl">⭐</div>
                            <div className="text-xs text-slate-400 mt-1 capitalize">{profile.experience_level || 'Beginner'}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    <nav className="mt-8 space-y-2">
                      {menuItems.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.path);
                        return (
                          <Link
                            key={item.name}
                            to={item.path}
                            onClick={() => handleMenuClick(item.path)}
                            className={`flex items-center gap-4 p-4 rounded-lg transition-all ${
                              active
                                ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-white'
                                : 'hover:bg-slate-800/50 text-slate-300 hover:text-white'
                            }`}
                          >
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                              active ? 'bg-gradient-to-br from-purple-500 to-pink-500' : 'bg-slate-800'
                            }`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                              <div className="font-medium">{item.name}</div>
                              <div className="text-xs text-slate-400">{item.description}</div>
                            </div>
                          </Link>
                        );
                      })}
                    </nav>

                    <div className="mt-6 p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30">
                      <div className="flex items-center gap-3 mb-2">
                        <MessageCircle className="w-5 h-5 text-purple-400" />
                        <span className="font-semibold text-purple-400">Ask My AI Coach</span>
                      </div>
                      <p className="text-xs text-slate-400 mb-3">
                        Get personalized advice and workout suggestions from your AI coach
                      </p>
                      <Button
                        variant="outline"
                        className="w-full border-purple-500 text-purple-400 hover:bg-purple-500/10"
                        onClick={() => setMenuOpen(false)}
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Chat with Coach (Coming Soon)
                      </Button>
                    </div>

                    <div className="mt-6 pt-6 border-t border-slate-800">
                      <Button
                        variant="ghost"
                        className="w-full text-red-400 hover:bg-red-500/10 hover:text-red-400"
                        onClick={() => {
                          base44.auth.logout();
                        }}
                      >
                        Logout
                      </Button>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>
        </header>
      )}
      
      {/* Main Content */}
      <main className="pb-24">
        {children}
      </main>

      {/* Bottom Navigation Bar - NOW SHOWS ON ALL PAGES */}
      <nav 
        className="bottom-nav-fixed"
        style={{
          height: '80px',
          backgroundColor: '#1e293b',
          borderTop: '1px solid rgba(148, 163, 184, 0.1)',
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.5)'
        }}
      >
        <div className="h-full max-w-screen-lg mx-auto px-4">
          <div className="h-full grid grid-cols-5 items-center gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className="flex flex-col items-center justify-center gap-1.5 transition-all h-full"
                  style={{
                    color: active ? '#a855f7' : '#94a3b8'
                  }}
                >
                  <Icon 
                    className="w-6 h-6" 
                    strokeWidth={active ? 2.5 : 2}
                    style={{
                      filter: active ? 'drop-shadow(0 0 8px rgba(168, 85, 247, 0.6))' : 'none'
                    }}
                  />
                  <span 
                    className="text-xs font-medium"
                    style={{ 
                      fontWeight: active ? 600 : 400
                    }}
                  >
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
