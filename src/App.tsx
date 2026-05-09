import React, { useState, useRef, useEffect } from 'react';
import { 
  Users, 
  Camera, 
  LayoutDashboard, 
  History, 
  ShieldAlert, 
  Settings, 
  LogOut, 
  Plus, 
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import type { Employee, AttendanceLog, SecurityAlert, Organization } from './types';

// Mock components (to be moved to separate files)
import LiveFeed from './components/LiveFeed';
import EmployeeManagement from './components/EmployeeManagement';
import AttendanceHistory from './components/AttendanceHistory';
import DashboardOverview from './components/DashboardOverview';
import SecurityAlerts from './components/SecurityAlerts';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      // In a real app, we'd fetch the user's org here
      // For demo, we'll use a fixed or searchable orgId
      if (u) {
        setOrg({
          id: 'demo-org',
          name: 'VisionTrack Demo Corp',
          isActive: true,
          createdAt: new Date()
        });
      }
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed', error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-white">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 bg-accent rounded-full mb-4"></div>
          <p className="text-sm font-medium text-brand/60 uppercase tracking-widest">Initializing VisionTrack...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F9F9F8] p-4 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white border border-brand/10 rounded-xl p-6 shadow-sm"
        >
          <div className="w-16 h-16 bg-accent/10 flex items-center justify-center rounded-2xl mx-auto mb-6">
            <Camera className="w-8 h-8 text-accent" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">VisionTrack Pro</h1>
          <p className="text-brand/60 mb-8">AI-Powered Employee Attendance & Security System</p>
          <button 
            onClick={handleLogin}
            className="w-full py-3 bg-brand text-white rounded-xl font-medium hover:bg-brand/90 transition-colors flex items-center justify-center gap-2"
          >
            Sign in with Google
          </button>
          <p className="mt-6 text-xs text-brand/40 uppercase tracking-tighter">
            Enterprise Grade Face Recognition System
          </p>
        </motion.div>
      </div>
    );
  }

  const sidebarItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'live', label: 'Live Tracking', icon: Camera },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'attendance', label: 'Attendance', icon: History },
    { id: 'alerts', label: 'Security Alerts', icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen flex bg-[#F9F9F8]">
      {/* Sidebar */}
      <aside 
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-white border-r border-brand/10 transition-all duration-300 flex flex-col`}
      >
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center flex-shrink-0">
            <Camera className="w-5 h-5 text-white" />
          </div>
          {sidebarOpen && <span className="font-bold tracking-tight text-lg">VisionTrack</span>}
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                currentView === item.id 
                  ? 'bg-accent/10 text-accent' 
                  : 'text-brand/60 hover:bg-brand/5 hover:text-brand'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-brand/10">
          <button 
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 transition-all`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-bottom border-brand/10 px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-brand/5 rounded-lg text-brand/60"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h2 className="font-semibold text-lg">{sidebarItems.find(i => i.id === currentView)?.label}</h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium">{user.displayName}</p>
              <p className="text-xs text-brand/60">{org?.name}</p>
            </div>
            <img 
              src={user.photoURL} 
              alt="Avatar" 
              className="w-10 h-10 rounded-full border-2 border-accent/20"
            />
          </div>
        </header>

        <div className="p-8 overflow-y-auto flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {currentView === 'dashboard' && <DashboardOverview orgId={org?.id || ''} />}
              {currentView === 'live' && <LiveFeed orgId={org?.id || ''} />}
              {currentView === 'employees' && <EmployeeManagement orgId={org?.id || ''} />}
              {currentView === 'attendance' && <AttendanceHistory orgId={org?.id || ''} />}
              {currentView === 'alerts' && <SecurityAlerts orgId={org?.id || ''} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
