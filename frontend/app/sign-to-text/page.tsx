'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, Volume2, Sparkles, CheckCircle2 } from 'lucide-react';
import { predictGesture, saveHistory } from '@/lib/api';

export default function SignToTextPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [prediction, setPrediction] = useState<string>('Ready');
  const [confidence, setConfidence] = useState<number>(0);
  const [translation, setTranslation] = useState<string>('Waiting for gestures...');
  const [sentence, setSentence] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('Camera offline');

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCapturing) {
      navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
        .then((s) => {
          stream = s;
          if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
          setStatusMsg('Camera active');
        })
        .catch(() => { setStatusMsg('Camera denied'); setIsCapturing(false); });
    }
    return () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
  }, [isCapturing]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/80 px-4 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link href="/" className="p-2 rounded-lg bg-slate-800"><ArrowLeft className="w-5 h-5 text-slate-300" /></Link>
          <h1 className="text-xl font-bold text-white flex items-center gap-2"><Sparkles className="w-5 h-5 text-blue-400" />Sign-to-Text Translator</h1>
        </div>
        <div className="text-sm px-3 py-1 rounded-full bg-blue-500/10 text-blue-400">{statusMsg}</div>
      </header>
      <main className="max-w-7xl mx-auto p-6 flex-grow grid grid-cols-1 lg:grid-cols-3 gap-8 w-full">
        <div className="lg:col-span-2 flex flex-col space-y-4">
          <div className="relative aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
            <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover transform -scale-x-100" muted playsInline />
            {!isCapturing && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 z-10">
                <Camera className="w-16 h-16 text-blue-500 mb-4 animate-bounce" />
                <button onClick={() => setIsCapturing(true)} className="bg-blue-600 text-white px-6 py-3 rounded-xl shadow-lg">Start Camera</button>
              </div>
            )}
          </div>
          {isCapturing && <button onClick={() => setIsCapturing(false)} className="bg-red-600/20 text-red-400 px-6 py-2 rounded-xl">Stop</button>}
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">Live Output</h2>
            <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 mb-4">
              <div className="text-xs text-slate-500">Detected</div>
              <div className="text-2xl font-bold text-blue-400">{prediction}</div>
            </div>
            <button onClick={() => setSentence(prev => [...prev, prediction])} className="w-full bg-emerald-600 text-white py-3 rounded-xl mb-4">Add to Sentence</button>
          </div>
          <div>
            <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 min-h-[60px] mb-4 flex flex-wrap gap-2">
              {sentence.length === 0 ? <span className="text-slate-600">Empty</span> : sentence.map((w, i) => <span key={i} className="bg-blue-600/20 text-blue-300 px-3 py-1 rounded">{w}</span>)}
            </div>
            <button onClick={() => setSentence([])} className="w-full bg-slate-800 text-slate-300 py-2.5 rounded-xl">Clear</button>
          </div>
        </div>
      </main>
    </div>
  );
}

