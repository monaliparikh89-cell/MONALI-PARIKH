import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  UserPlus, 
  Activity, 
  TrendingUp, 
  AlertCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  AreaChart, 
  Area 
} from 'recharts';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { cn } from '../lib/utils';

const data = [
  { name: 'Mon', present: 45, late: 2 },
  { name: 'Tue', present: 52, late: 5 },
  { name: 'Wed', present: 48, late: 3 },
  { name: 'Thu', present: 61, late: 8 },
  { name: 'Fri', present: 55, late: 4 },
  { name: 'Sat', present: 20, late: 1 },
  { name: 'Sun', present: 15, late: 0 },
];

interface DashboardOverviewProps {
  orgId: string;
}

export default function DashboardOverview({ orgId }: DashboardOverviewProps) {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    lateToday: 0,
    unresolvedAlerts: 0
  });

  useEffect(() => {
    // 1. Total Employees
    const unsubscribeEmp = onSnapshot(collection(db, 'organizations', orgId, 'employees'), (snap) => {
      setStats(prev => ({ ...prev, totalEmployees: snap.size }));
    });

    // 2. Attendance Stats
    const today = new Date().toISOString().split('T')[0];
    const qAttend = query(collection(db, 'organizations', orgId, 'attendance'), where('date', '==', today));
    const unsubscribeAttend = onSnapshot(qAttend, (snap) => {
      const present = snap.size;
      const late = snap.docs.filter(d => d.data().status === 'late').length;
      setStats(prev => ({ ...prev, presentToday: present, lateToday: late }));
    });

    // 3. Unresolved Alerts
    const qAlerts = query(collection(db, 'organizations', orgId, 'alerts'), where('isResolved', '==', false));
    const unsubscribeAlerts = onSnapshot(qAlerts, (snap) => {
      setStats(prev => ({ ...prev, unresolvedAlerts: snap.size }));
    });

    return () => {
      unsubscribeEmp();
      unsubscribeAttend();
      unsubscribeAlerts();
    };
  }, [orgId]);

  const cards = [
    { label: 'Total Employees', value: stats.totalEmployees, icon: Users, color: 'text-blue-600', trend: '+2.5%', isUp: true },
    { label: 'Present Today', value: stats.presentToday, icon: UserCheck, color: 'text-green-600', trend: '+12%', isUp: true },
    { label: 'Late Arrivals', value: stats.lateToday, icon: Clock, color: 'text-orange-600', trend: '-2%', isUp: false },
    { label: 'Security Alerts', value: stats.unresolvedAlerts, icon: AlertCircle, color: 'text-red-600', trend: 'Critical', isUp: true },
  ];

  return (
    <div className="space-y-8">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div key={i} className="bg-white border border-brand/10 rounded-xl p-6 shadow-sm group hover:border-accent/40 transition-all cursor-default">
            <div className="flex justify-between items-start mb-4">
              <div className={cn("p-2.5 rounded-xl bg-gray-50 group-hover:scale-110 transition-transform", card.color.replace('text', 'bg').replace('600', '50'))}>
                <card.icon className={cn("w-6 h-6", card.color)} />
              </div>
              <div className={cn(
                "flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full",
                card.isUp ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
              )}>
                {card.isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {card.trend}
              </div>
            </div>
            <p className="text-sm font-medium text-brand/40 uppercase tracking-widest">{card.label}</p>
            <h4 className="text-3xl font-bold tracking-tight mt-1">{card.value}</h4>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Attendance Activity Chart */}
        <div className="bg-white border border-brand/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold tracking-tight">Attendance Trends</h3>
              <p className="text-sm text-brand/40">Weekly insight into employee presence</p>
            </div>
            <Activity className="w-5 h-5 text-brand/20" />
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#A3A3A3' }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#A3A3A3' }} 
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: '1px solid rgba(20, 20, 20, 0.05)', 
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    fontSize: '12px',
                    fontWeight: 500
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="present" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorPresent)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Breakdown Chart */}
        <div className="bg-white border border-brand/10 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold tracking-tight">On-Time vs Late</h3>
              <p className="text-sm text-brand/40">Punctuality performance metrics</p>
            </div>
            <TrendingUp className="w-5 h-5 text-brand/20" />
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#A3A3A3' }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#A3A3A3' }} 
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(59, 130, 246, 0.05)' }}
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: '1px solid rgba(20, 20, 20, 0.05)', 
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    fontSize: '12px',
                    fontWeight: 500
                  }} 
                />
                <Bar dataKey="present" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="late" fill="#f97316" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
