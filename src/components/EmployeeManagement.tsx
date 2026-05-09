import React, { useState, useEffect, useRef } from 'react';
import { Plus, Search, User, Filter, MoreHorizontal, Check, X, Camera, ChevronRight, Loader2 } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { analyzeFace } from '../lib/gemini';
import { cn } from '../lib/utils';
import type { Employee } from '../types';

interface EmployeeManagementProps {
  orgId: string;
}

export default function EmployeeManagement({ orgId }: EmployeeManagementProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'organizations', orgId, 'employees'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEmployees(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Employee)));
    });
    return unsubscribe;
  }, [orgId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand/40" />
          <input 
            type="text" 
            placeholder="Search by name, ID, or department..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-brand/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-brand text-white px-5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-brand/90 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      <div className="bg-white border border-brand/10 rounded-xl p-6 shadow-sm !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-brand/5 bg-brand/5">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Employee</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Department</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Role</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Status</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40">Recognition</th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-widest text-brand/40"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand/5">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-brand/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent">
                        {emp.profileImage ? <img src={emp.profileImage} className="w-10 h-10 rounded-full object-cover" /> : <User className="w-5 h-5" />}
                      </div>
                      <div>
                        <p className="text-sm font-bold">{emp.name}</p>
                        <p className="text-xs text-brand/40 font-mono uppercase">{emp.employeeId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="px-2 py-1 bg-brand/5 rounded text-xs font-medium inline-block uppercase tracking-tighter">
                      {emp.department}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-brand/60 capitalize">{emp.role}</td>
                  <td className="px-6 py-4">
                    <div className={cn(
                      "flex items-center gap-1.5 text-xs font-bold uppercase tracking-tighter",
                      emp.status === 'active' ? "text-green-500" : "text-brand/40"
                    )}>
                      <div className={cn("w-1.5 h-1.5 rounded-full", emp.status === 'active' ? "bg-green-500" : "bg-brand/40")} />
                      {emp.status}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => {
                        setSelectedEmployeeId(emp.id);
                        setIsEnrolling(true);
                      }}
                      className={cn(
                        "text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded flex items-center gap-2",
                        emp.status === 'active' ? "bg-blue-50 text-blue-600 hover:bg-blue-100" : "bg-brand/10 text-brand/40 cursor-not-allowed"
                      )}
                    >
                      <Camera className="w-3 h-3" /> Enroll Face
                    </button>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 hover:bg-brand/10 rounded-lg text-brand/40">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isAdding && (
        <EmployeeFormModal 
          orgId={orgId} 
          onClose={() => setIsAdding(false)} 
        />
      )}

      {isEnrolling && selectedEmployeeId && (
        <EnrollmentModal 
          orgId={orgId}
          employeeId={selectedEmployeeId}
          onClose={() => setIsEnrolling(false)}
        />
      )}
    </div>
  );
}

function EmployeeFormModal({ orgId, onClose }: { orgId: string, onClose: () => void }) {
  const [form, setForm] = useState({
    name: '',
    employeeId: '',
    email: '',
    department: '',
    role: 'employee',
    designation: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'organizations', orgId, 'employees'), {
        ...form,
        orgId,
        status: 'active',
        createdAt: serverTimestamp()
      });
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-md p-8 shadow-2xl relative">
        <button onClick={onClose} className="absolute top-6 right-6 text-brand/40 hover:text-brand">
          <X className="w-5 h-5" />
        </button>
        <h3 className="text-2xl font-bold tracking-tight mb-6">New Employee</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-widest text-brand/40">Full Name</label>
            <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} type="text" className="w-full px-4 py-2.5 bg-brand/5 rounded-xl text-sm focus:outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-brand/40">Employee ID</label>
              <input required value={form.employeeId} onChange={e => setForm({...form, employeeId: e.target.value})} type="text" className="w-full px-4 py-2.5 bg-brand/5 rounded-xl text-sm focus:outline-none" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-brand/40">Email</label>
              <input required value={form.email} onChange={e => setForm({...form, email: e.target.value})} type="email" className="w-full px-4 py-2.5 bg-brand/5 rounded-xl text-sm focus:outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-brand/40">Department</label>
              <input value={form.department} onChange={e => setForm({...form, department: e.target.value})} type="text" className="w-full px-4 py-2.5 bg-brand/5 rounded-xl text-sm focus:outline-none" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-brand/40">Role</label>
              <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} className="w-full px-4 py-2.5 bg-brand/5 rounded-xl text-sm focus:outline-none">
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full py-3 bg-brand text-white rounded-xl font-bold mt-4 hover:bg-brand/90 transition-all">
            Save Employee
          </button>
        </form>
      </div>
    </div>
  );
}

function EnrollmentModal({ orgId, employeeId, onClose }: { orgId: string, employeeId: string, onClose: () => void }) {
  const [step, setStep] = useState(0); // 0: front, 1: left, 2: right, 3: processing
  const [captured, setCaptured] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    const start = async () => {
      stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    };
    start();
    return () => stream?.getTracks().forEach(t => t.stop());
  }, []);

  const capture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(videoRef.current, 0, 0);
    const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    setCaptured([...captured, base64]);
    setStep(step + 1);
  };

  const finalize = async () => {
    setProcessing(true);
    try {
      // Analyze all 3 images and get descriptions
      const results = await Promise.all(captured.map(img => analyzeFace(img)));
      const descriptions = results.map(r => r.face_description).filter(Boolean);
      
      if (descriptions.length > 0) {
        // Combined signature
        const unifiedDescription = descriptions.join(' | ');
        
        await setDoc(doc(db, 'organizations', orgId, 'employees', employeeId, 'private', 'biometrics'), {
          faceDescription: unifiedDescription,
          imagesCount: descriptions.length,
          updatedAt: serverTimestamp()
        });
        
        onClose();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setProcessing(false);
    }
  };

  if (step === 3) finalize();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-lg p-8 shadow-2xl relative overflow-hidden">
        <button onClick={onClose} className="absolute top-6 right-6 text-brand/40 hover:text-brand z-10">
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-2xl font-bold tracking-tight mb-2">Biometric Enrollment</h3>
        <p className="text-sm text-brand/60 mb-6">Capture 3 angles for robust recognition.</p>

        <div className="aspect-video bg-black rounded-xl overflow-hidden relative mb-6">
          <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
          <canvas ref={canvasRef} className="hidden" />
          
          <div className="absolute inset-0 border-2 border-accent/20 flex items-center justify-center">
            <div className="w-48 h-64 border-2 border-dashed border-white/50 rounded-full" />
          </div>

          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
             <div className="flex items-center justify-center gap-3">
               {[0, 1, 2].map(i => (
                 <div key={i} className={cn(
                   "w-2 h-2 rounded-full transition-all",
                   step === i ? "bg-accent scale-150" : (step > i ? "bg-green-500" : "bg-white/30")
                 )} />
               ))}
             </div>
          </div>
        </div>

        <div className="text-center">
          {processing ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <Loader2 className="w-8 h-8 text-accent animate-spin" />
              <p className="text-sm font-bold uppercase tracking-widest text-accent">Generating Facial Signature...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm font-medium">
                {step === 0 && "Position face FRONTALLY in the frame"}
                {step === 1 && "Turn face slightly to the LEFT"}
                {step === 2 && "Turn face slightly to the RIGHT"}
              </p>
              <button 
                onClick={capture}
                className="w-full py-4 bg-brand text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-brand/90"
              >
                <Camera className="w-5 h-5" /> Capture {step === 0 ? "Front" : (step === 1 ? "Left" : "Right")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
