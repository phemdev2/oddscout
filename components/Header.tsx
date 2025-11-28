import React, { useState } from 'react';
import { Activity, Zap, Menu, X, Ticket, CalendarDays, Flame, Calculator, LogIn, LogOut, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface HeaderProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
}

const Header: React.FC<HeaderProps> = ({ activeTab, onNavigate }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, signInWithGoogle, logout } = useAuth();

  const navItems = [
    { id: 'scout', label: 'Live Scout' },
    { id: 'live-underdog', label: 'Live Underdog', icon: <Flame className="w-4 h-4 text-orange-500" /> },
    { id: 'ten-odds', label: '10 Odds Ticket' },
    { id: 'next-day', label: 'Next Day' },
    { id: 'tools', label: 'Pro Tools', icon: <Calculator className="w-4 h-4 text-blue-400" /> },
    { id: 'history', label: 'History' },
    { id: 'strategies', label: 'Strategies' },
    { id: 'settings', label: 'Settings' },
  ];

  const handleNavClick = (tabId: string) => {
    onNavigate(tabId);
    setIsMenuOpen(false);
  };

  const handleAuthAction = async () => {
    if (user) {
        await logout();
    } else {
        await signInWithGoogle();
    }
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => handleNavClick('scout')}>
            <div className="bg-emerald-500 p-2 rounded-lg shadow-[0_0_15px_rgba(16,185,129,0.4)]">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 leading-none">
                BetScout AI
              </h1>
              <span className="text-[10px] text-emerald-400 font-bold tracking-widest uppercase">Professional</span>
            </div>
          </div>
          
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-400">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`transition-all flex items-center gap-2 px-3 py-1.5 rounded-lg border border-transparent ${
                  activeTab === item.id 
                    ? 'text-white bg-slate-800 border-slate-700 shadow-sm' 
                    : 'hover:text-emerald-400 hover:bg-slate-800/50'
                }`}
              >
                {item.id === 'ten-odds' && <Ticket className="w-4 h-4" />}
                {item.id === 'next-day' && <CalendarDays className="w-4 h-4" />}
                {item.icon && item.icon}
                {item.label}
              </button>
            ))}
            
            {/* Auth Button */}
            <div className="h-6 w-px bg-slate-800 mx-2"></div>
            {user ? (
                 <div className="flex items-center gap-3">
                    <img src={user.photoURL || ''} alt="Profile" className="w-8 h-8 rounded-full border border-slate-700" />
                    <button onClick={handleAuthAction} title="Sign Out" className="text-slate-400 hover:text-red-400 transition-colors">
                        <LogOut className="w-5 h-5" />
                    </button>
                 </div>
            ) : (
                <button 
                    onClick={handleAuthAction}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-1.5 rounded-lg border border-slate-700 transition-colors"
                >
                    <LogIn className="w-4 h-4" /> Sign In
                </button>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button 
            className="p-2 text-slate-400 hover:text-white md:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-900 absolute w-full left-0 z-50 animate-in slide-in-from-top-2 duration-200">
          <div className="px-4 pt-2 pb-4 space-y-1 shadow-2xl h-screen">
            
            {/* Mobile Auth Status */}
            <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg mb-4">
                 {user ? (
                    <>
                         <img src={user.photoURL || ''} alt="Profile" className="w-10 h-10 rounded-full border border-slate-600" />
                         <div className="flex-1">
                             <p className="text-white font-bold">{user.displayName}</p>
                             <p className="text-xs text-slate-400">{user.email}</p>
                         </div>
                         <button onClick={handleAuthAction} className="p-2 bg-slate-800 rounded text-red-400 border border-slate-700"><LogOut className="w-5 h-5" /></button>
                    </>
                 ) : (
                     <button onClick={handleAuthAction} className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white py-2 rounded-lg font-bold">
                        <LogIn className="w-5 h-5" /> Sign In with Google
                     </button>
                 )}
            </div>

            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`block w-full text-left px-3 py-3 rounded-md text-base font-medium flex items-center gap-2 ${
                  activeTab === item.id 
                    ? 'bg-emerald-500/10 text-emerald-400' 
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.icon && item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;