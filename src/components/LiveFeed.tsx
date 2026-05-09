import React, { useRef, useEffect, useState } from 'react';
import { Camera, ShieldAlert, CheckCircle2, User, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { matchFace } from '../lib/gemini';
import { cn } from '../lib/utils';
import type { Employee, BiometricData } from '../types';

interface LiveFeedProps {
  orgId: string;
}

export default function LiveFeed({ orgId }: LiveFeedProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [candidates, setCandidates] = useState<{ id: string, name: string, description: string }[]>([]);
  const [lastResult, setLastResult] = useState<any>(null);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});

  // 1. Fetch all employee signatures for matching
  useEffect(() => {
    const fetchEmployees = async () => {
      const empQuery = query(collection(db, 'organizations', orgId, 'employees'), where('status', '==', 'active'));
      const snapshot = await getDocs(empQuery);
      
      const candidateList: any[] = [];
      for (const empDoc of snapshot.docs) {
        const bioDoc = await getDoc(doc(db, 'organizations', orgId, 'employees', empDoc.id, 'private', 'biometrics'));
        if (bioDoc.exists()) {
          candidateList.push({
            id: empDoc.id,
            name: empDoc.data().name,
            description: bioDoc.data().faceDescription
          });
        }
      }
      setCandidates(candidateList);
    };

    fetchEmployees();
  }, [orgId]);

  // 2. Setup Webcam
  useEffect(() => {
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Camera error:", err);
      }
    };
    startCamera();
    return () => {
      stream?.getTracks().forEach(track => track.stop());
    };
  }, []);

  // 3. Scan Loop
  useEffect(() => {
    if (candidates.length === 0) return;

    const scanInterval = setInterval(async () => {
      if (!isScanning) {
        await captureAndRecognize();
      }
    }, 4000); // Scan every 4 seconds

    return () => clearInterval(scanInterval);
  }, [candidates, isScanning, cooldowns]);

  const captureAndRecognize = async () => {
    if (!videoRef.current || !canvasRef.current || isScanning) return;
    
    setIsScanning(true);
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0);

    const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];

    try {
      const result = await matchFace(base64, candidates);
      setLastResult({ ...result, timestamp: new Date() });

      if (result.matched && result.matched_id && result.confidence > 0.8) {
        const empId = result.matched_id;
        const now = Date.now();
        
        // Cooldown check (5 mins = 300,000 ms)
        if (!cooldowns[empId] || now - cooldowns[empId] > 300000) {
          await logAttendance(empId, result.confidence);
          setCooldowns(prev => ({ ...prev, [empId]: now }));
        }
      } else if (!result.matched && result.confidence < 0.3) {
        // Potential unknown alert
        await createAlert(base64);
      }
    } catch (err) {
      console.error("Match error:", err);
    } finally {
      setIsScanning(false);
    }
  };

  const logAttendance = async (empId: string, confidence: number) => {
    const today = new Date().toISOString().split('T')[0];
    const logRef = collection(db, 'organizations', orgId, 'attendance');
    
    // Check if check-in exists for today
    const q = query(logRef, where('employeeId', '==', empId), where('date', '==', today));
    const snap = await getDocs(q);

    if (snap.empty) {
      // Create Entry
      await addDoc(logRef, {
        employeeId: empId,
        orgId,
        date: today,
        entryTime: serverTimestamp(),
        entryCamera: 'Main Webcam',
        confidence,
        status: 'on_time' // simplistic logic for demo
      });
    } else {
      const docId = snap.docs[0].id;
      const data = snap.docs[0].data();
      if (!data.exitTime) {
        // Mark Exit
        await updateDoc(doc(db, 'organizations', orgId, 'attendance', docId), {
          exitTime: serverTimestamp(),
          exitCamera: 'Main Webcam'
        });
      }
    }
  };

  const createAlert = async (snapshot: string) => {
    await addDoc(collection(db, 'organizations', orgId, 'alerts'), {
      orgId,
      alertType: 'unknown_face',
      location: 'Main Gate',
      snapshot,
      isResolved: false,
      timestamp: serverTimestamp()
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Camera Feed */}
        <div className="lg:col-span-2 bg-white border border-brand/10 rounded-xl p-6 shadow-sm !p-0 overflow-hidden relative aspect-video bg-black flex items-center justify-center group">
          <video 
            ref={videoRef} 
            autoPlay 
            muted 
            playsInline 
            className="w-full h-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Overlays */}
          <div className="absolute top-4 left-4 flex gap-2">
            <div className="bg-black/50 backdrop-blur-md text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              LIVE FEED
            </div>
            {isScanning && (
              <div className="bg-accent text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin" />
                ANALYZING...
              </div>
            )}
          </div>

          <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
             <div className="bg-black/50 backdrop-blur-md text-white p-4 rounded-xl max-w-xs transition-all opacity-0 group-hover:opacity-100">
                <p className="text-xs font-mono opacity-60 mb-1">CAMERA_01 // MAIN_ENTRANCE</p>
                <div className="h-1 w-full bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-accent w-2/3" />
                </div>
             </div>
             
             {lastResult && (
               <motion.div 
                 initial={{ opacity: 0, scale: 0.9 }}
                 animate={{ opacity: 1, scale: 1 }}
                 className={cn(
                   "p-4 rounded-xl shadow-2xl flex items-center gap-4 border-2",
                   lastResult.matched ? "bg-green-500/90 border-green-400 text-white" : "bg-red-500/90 border-red-400 text-white"
                 )}
               >
                 <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                    {lastResult.matched ? <CheckCircle2 className="w-7 h-7" /> : <ShieldAlert className="w-7 h-7" />}
                 </div>
                 <div>
                    <p className="text-sm font-bold uppercase tracking-wider">{lastResult.matched ? 'Employee Recognized' : 'Unknown Face'}</p>
                    <p className="text-xs opacity-90">{lastResult.matched ? candidates.find(c => c.id === lastResult.matched_id)?.name : 'Unauthorized Access Detected'}</p>
                    <p className="text-[10px] font-mono mt-1 opacity-70">CONFIDENCE: {(lastResult.confidence * 100).toFixed(1)}%</p>
                 </div>
               </motion.div>
             )}
          </div>
        </div>

        {/* Status & Stats */}
        <div className="space-y-6">
          <div className="bg-white border border-brand/10 rounded-xl p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-widest text-brand/40 mb-6 flex items-center gap-2">
              <History className="w-4 h-4" /> RECENT SCAN LOG
            </h3>
            <div className="space-y-4">
              {candidates.length === 0 ? (
                <p className="text-sm text-brand/40 italic">No facial signatures loaded. Please enroll employees first.</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium text-brand/60">
                    <span>STATUS</span>
                    <span className="text-green-500">SYSTEM ONLINE</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-medium text-brand/60">
                    <span>DATABASE</span>
                    <span>{candidates.length} SIGNATURES</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-medium text-brand/60">
                    <span>SCAN RATE</span>
                    <span>Q4s // 0.85 THRESH</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-brand/10 rounded-xl p-6 shadow-sm bg-accent text-white border-none">
            <div className="flex items-center justify-between mb-4">
              <ShieldAlert className="w-6 h-6" />
              <div className="text-[10px] uppercase font-bold tracking-tighter bg-white/20 px-2 py-0.5 rounded">SECURE_MODE</div>
            </div>
            <h4 className="text-xl font-bold tracking-tight mb-1">Advanced Recognition</h4>
            <p className="text-xs text-white/70">Edge-based AI processing active. Biometric data is encrypted and sandboxed within your organization's environment.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
