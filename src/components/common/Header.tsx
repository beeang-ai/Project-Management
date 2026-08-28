import React, { useState } from 'react';
import { 
  Bell, CheckCircle2, User as UserIcon, ShieldAlert, Sparkles, 
  RotateCcw, ChevronDown, Check, AlertTriangle, Clock, Calendar as CalendarIcon, 
  Briefcase, LogIn, LogOut, UserCheck, Settings, Edit3
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface HeaderProps {
  onOpenCheckIn: () => void;
  onOpenCheckOut: () => void;
  onOpenNotifications: () => void;
  onOpenNewTask: () => void;
  onOpenNewMeeting: () => void;
  onOpenProfile?: () => void;
  onOpenAuth?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCheckIn,
  onOpenCheckOut,
  onOpenNotifications,
  onOpenNewTask,
  onOpenNewMeeting,
  onOpenProfile,
  onOpenAuth
}) => {
  const { 
    currentUser, 
    users, 
    setCurrentUser, 
    notifications, 
    todayCheckIn, 
    todayCheckOut, 
    resetToDefaultData, 
    signOut,
    isAuthenticated,
    isSigningOut
  } = useApp();
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const unreadNotifs = notifications.filter(n => !n.isRead);
  const criticalCount = notifications.filter(n => !n.isRead && (n.level === 'CRITICAL' || n.category === 'ESCALATION')).length;

  const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';
  const safeUser = currentUser || {
    id: 'admin-user',
    name: 'Administrator',
    email: 'admin@modena.com',
    role: 'admin',
    avatar: defaultAvatar,
    department: 'Management',
    jobTitle: 'System Administrator'
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3.5 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800/80">
      {/* Brand Logo & Tagline */}
      <div className="flex items-center gap-3">
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 shadow-lg shadow-amber-500/25 border border-amber-300/40">
          <span className="font-extrabold text-slate-950 text-xl tracking-tight">B</span>
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900 animate-pulse"></span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-slate-100 tracking-wide">BeeAng</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
              COMMAND CENTER
            </span>
          </div>
          <p className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
            <span>MODENA Enterprise PM</span> • <span>Active Monitoring Engine</span>
          </p>
        </div>
      </div>

      {/* Quick Action Hub */}
      <div className="hidden md:flex items-center gap-2.5">
        {/* Morning Check-In CTA */}
        <button
          onClick={onOpenCheckIn}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all shadow-sm ${
            todayCheckIn 
              ? 'bg-slate-800/80 text-emerald-400 border border-emerald-500/30 hover:bg-slate-800' 
              : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 shadow-amber-500/20'
          }`}
        >
          {todayCheckIn ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Checked-In ({todayCheckIn.checkInTime})</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Daily Check-In</span>
            </>
          )}
        </button>

        {/* Evening Check-Out CTA */}
        <button
          onClick={onOpenCheckOut}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
            todayCheckOut
              ? 'bg-slate-800/80 text-emerald-400 border-emerald-500/30 hover:bg-slate-800'
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750 hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{todayCheckOut ? `Checked-Out (${todayCheckOut.checkOutTime})` : 'Daily Check-Out'}</span>
        </button>
      </div>

      {/* User Switcher, Notification & Reset */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenNotifications}
          className="relative p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 transition-colors"
        >
          <Bell className="w-4 h-4" />
          {unreadNotifs.length > 0 && (
            <span className={`absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full text-white ${
              criticalCount > 0 ? 'bg-red-500 animate-bounce' : 'bg-amber-500'
            }`}>
              {unreadNotifs.length}
            </span>
          )}
        </button>

        <div className="relative">
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 transition-all text-left"
          >
            <img
              src={safeUser.avatar || defaultAvatar}
              alt={safeUser.name}
              className="w-7 h-7 rounded-lg object-cover border border-amber-500/40"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = defaultAvatar;
              }}
            />
            <div className="hidden sm:block">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1">
                {safeUser.name}
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </div>
              <div className="text-[10px] text-amber-400/90 capitalize font-medium">{safeUser.role?.replace('_', ' ') || 'Admin'}</div>
            </div>
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl glass-dropdown p-2 z-50 animate-fade-in border border-slate-700 shadow-2xl space-y-1">
              {/* Profile Card Summary */}
              <div className="p-2.5 rounded-xl bg-slate-850/80 border border-slate-750 mb-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src={safeUser.avatar || defaultAvatar}
                    alt={safeUser.name}
                    className="w-9 h-9 rounded-xl object-cover border border-amber-500/40"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = defaultAvatar; }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{safeUser.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{safeUser.email}</div>
                    <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase">
                      {safeUser.role?.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {onOpenProfile && (
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      onOpenProfile();
                    }}
                    className="mt-2.5 w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Edit Profile Settings</span>
                  </button>
                )}
              </div>

              {/* User Switcher list */}
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                Switch Active Account ({users.length})
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                {users.length === 0 ? (
                  <div className="p-3 text-center text-slate-400 text-xs">
                    No users registered.
                  </div>
                ) : (
                  users.map(u => (
                    <button
                      key={u.id}
                      onClick={() => {
                        setCurrentUser(u);
                        setShowUserDropdown(false);
                      }}
                      className={`w-full flex items-center justify-between p-2 rounded-xl text-left text-xs transition-colors ${
                        safeUser.id === u.id ? 'bg-amber-500/15 text-amber-300 font-semibold border border-amber-500/30' : 'text-slate-300 hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img 
                          src={u.avatar || defaultAvatar} 
                          alt={u.name} 
                          className="w-6 h-6 rounded-lg object-cover flex-shrink-0" 
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = defaultAvatar; }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-100 truncate">{u.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{u.jobTitle || u.department}</div>
                        </div>
                      </div>
                      {safeUser.id === u.id && <Check className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                    </button>
                  ))
                )}
              </div>

              {/* Auth / Account Actions */}
              <div className="border-t border-slate-800 mt-2 pt-2 space-y-1">
                {onOpenAuth && (
                  <button
                    onClick={() => {
                      setShowUserDropdown(false);
                      onOpenAuth();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-sky-300 hover:bg-sky-500/10 transition-colors font-semibold"
                  >
                    <LogIn className="w-3.5 h-3.5 text-sky-400" />
                    <span>Sign In with Supabase Auth</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isSigningOut}
                  onClick={async () => {
                    setShowUserDropdown(false);
                    await signOut();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition-colors font-semibold disabled:opacity-50"
                >
                  {isSigningOut ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-rose-400 border-t-transparent rounded-full animate-spin"></span>
                      <span>Signing out...</span>
                    </>
                  ) : (
                    <>
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
