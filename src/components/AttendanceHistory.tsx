import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { History, User, Clock, MapPin, Camera } from 'lucide-react';
import { formatTime, formatDate, cn } from '../lib/utils';
import type { AttendanceLog } from '../types';

interface AttendanceHistoryProps {
  orgId: string;
}

export default function AttendanceHistory({ orgId }: AttendanceHistoryProps) {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, 'organizations', orgId, 'attendance'),
      orderBy('entryTime', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const logData = await Promise.all(snapshot.docs.map(async (d) => {
        const data = d.data();
        // Fetch employee name (denormalized would be better, but let's fetch for now)
        // Optimization: In real app, we'd store name in log
        return { 
          id: d.id, 
          ...data,
          // Placeholder for name - ideally joined or stored
        };
      }));
      setLogs(logData);
    });

    return unsubscribe;
  }, [orgId]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-brand/10 rounded-xl p-6 shadow-sm !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans">
            <thead>
              <tr className="border-b border-brand/5 bg-brand/5">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Employee ID</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Date</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Check In</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Check Out</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Efficiency</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand/5">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-brand/5 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs font-bold text-brand/60">{log.employeeId}</span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">{log.date}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-3.5 h-3.5 text-green-500" />
                      {formatTime(log.entryTime)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="w-3.5 h-3.5 text-orange-500" />
                      {formatTime(log.exitTime)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <div className="w-12 h-1.5 bg-brand/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-accent" 
                          style={{ width: `${(log.confidence || 0.9) * 100}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-brand/40">{Math.round((log.confidence || 0.9) * 100)}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full inline-block",
                      log.status === 'on_time' ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
                    )}>
                      {log.status?.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-brand/40 italic">
                    No attendance records found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
