import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { ShieldAlert, MapPin, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatDate, formatTime, cn } from '../lib/utils';
import type { SecurityAlert } from '../types';

interface SecurityAlertsProps {
  orgId: string;
}

export default function SecurityAlerts({ orgId }: SecurityAlertsProps) {
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);

  useEffect(() => {
    const q = query(
      collection(db, 'organizations', orgId, 'alerts'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAlerts(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SecurityAlert)));
    });

    return unsubscribe;
  }, [orgId]);

  const resolveAlert = async (id: string) => {
    try {
      await updateDoc(doc(db, 'organizations', orgId, 'alerts', id), {
        isResolved: true
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {alerts.map((alert) => (
          <div 
            key={alert.id} 
            className={cn(
              "bg-white border border-brand/10 rounded-xl p-6 shadow-sm border-l-4 overflow-hidden relative",
              alert.isResolved ? "border-l-green-500 opacity-60" : "border-l-red-500 shadow-lg"
            )}
          >
            {!alert.isResolved && (
              <div className="absolute top-2 right-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-ping" />
              </div>
            )}
            
            <div className="flex items-start gap-4 mb-4">
              <div className={cn(
                "p-2.5 rounded-xl",
                alert.isResolved ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
              )}>
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-lg capitalize">{alert.alertType.replace('_', ' ')}</h4>
                <div className="flex items-center gap-2 text-xs text-brand/40 uppercase tracking-widest font-bold">
                  <MapPin className="w-3 h-3" /> {alert.location}
                </div>
              </div>
            </div>

            {alert.snapshot && (
              <div className="aspect-video bg-black rounded-lg mb-4 overflow-hidden border border-brand/10">
                <img 
                  src={`data:image/jpeg;base64,${alert.snapshot}`} 
                  alt="Alert Snapshot" 
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex items-center justify-between mt-auto pt-4 border-t border-brand/5">
              <div className="text-xs font-medium text-brand/60 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {formatTime(alert.timestamp)} // {formatDate(alert.timestamp)}
              </div>
              {!alert.isResolved ? (
                <button 
                  onClick={() => resolveAlert(alert.id)}
                  className="bg-brand text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-brand/90 flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                </button>
              ) : (
                <span className="text-xs font-bold text-green-500 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                </span>
              )}
            </div>
          </div>
        ))}

        {alerts.length === 0 && (
          <div className="col-span-full py-12 flex flex-col items-center justify-center text-brand/20">
             <AlertCircle className="w-12 h-12 mb-4" />
             <p className="text-lg font-bold tracking-tight">No Active Alerts</p>
             <p className="text-sm">Security perimeter is secure and monitored.</p>
          </div>
        )}
      </div>
    </div>
  );
}
