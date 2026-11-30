'use client';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, Volume2, Sparkles, CheckCircle2, Save } from 'lucide-react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { predictGesture, saveHistory } from '@/lib/api';

const HAND_CONNECTIONS: number[][] = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];

export default function SignToTextPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [prediction, setPrediction] = useState<string>('Ready');
  const [confidence, setConfidence] = useState<number>(0);
  const [translation, setTranslation] = useState<string>('Click Start Camera and show your hand...');
  const [sentence, setSentence] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('Camera offline');

  useEffect(() => {
    let stream: MediaStream | null = null;
    let handLandmarker: HandLandmarker | null = null;
    let animId: number;
    let cancelled = false;
    let lastPredictTime = 0;

    async function startPipeline() {
      try {
        setStatusMsg('Starting camera...');
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
        if (cancelled) return;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatusMsg('Loading MediaPipe AI...');
        const vision = await FilesetResolver.forVisionTasks('/wasm');
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: '/hand_landmarker.task', delegate: 'CPU' },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.4,
          minTrackingConfidence: 0.4,
        });
        setStatusMsg('Camera & AI active');
        setTranslation('Show your hand (hello, water, food, help, yes, no)');

        const detectLoop = async () => {
          if (cancelled || !videoRef.current || !handLandmarker) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video.readyState >= 2 && video.videoWidth > 0) {
            const results = handLandmarker.detectForVideo(video, performance.now());
            const firstHand = results.landmarks && results.landmarks.length > 0 ? results.landmarks[0] : null;
            if (canvas) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                if (firstHand) {
                  ctx.strokeStyle = '#38bdf8';
                  ctx.lineWidth = 3;
                  for (const [a, b] of HAND_CONNECTIONS) {
                    ctx.beginPath();
                    ctx.moveTo(firstHand[a].x * canvas.width, firstHand[a].y * canvas.height);
                    ctx.lineTo(firstHand[b].x * canvas.width, firstHand[b].y * canvas.height);
                    ctx.stroke();
                  }
                  ctx.fillStyle = '#34d399';
                  for (const pt of firstHand) {
                    ctx.beginPath();
                    ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 4, 0, 2 * Math.PI);
                    ctx.fill();
                  }
                }
              }
            }
            const now = Date.now();
            if (firstHand && now - lastPredictTime > 500) {
              lastPredictTime = now;
              const coords = firstHand.map((p) => [p.x, p.y, p.z]);
              try {
                const res = await predictGesture(coords);
                if (res.prediction && res.prediction !== 'unknown') {
                  setPrediction(res.prediction.toUpperCase());
                  setConfidence(Math.round((res.confidence || 0.9) * 100));
                  setTranslation('Recognized: ' + res.prediction.toUpperCase());
                }
              } catch (e: any) {
                setTranslation('Backend error: ' + (e||'').message);
              }
            }
          }
          animId = requestAnimationFrame(detectLoop);
        };
        animId = requestAnimationFrame(detectLoop);
      } catch (err: any) {
        setStatusMsg('Error: ' + (err||'').message);
      }
    }

    if (isCapturing) startPipeline();
    else setStatusMsg('Camera offline');

    return () => {
      cancelled = true;
      if (animId) cancelAnimationFrame(animId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (handLandmarker) handLandmarker.close();
    };
  }, [isCapturing]);

  const speakSentence = () => {
    const text = sentence.length > 0 ? sentence.join(' ') : prediction;
    if (!text || text === 'Ready') return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };

  const handleSaveSentence = async () => {
    const text = sentence.length > 0 ? sentence.join(' ') : prediction;
    if (!text || text === 'Ready') return;
    try {
      await saveHistory({ text, translation_type: 'sign-to-text', confidence: confidence / 100 || 0.95 });
      alert('Saved to History!');
    } catch {alert('Could not save history');}
  };

  return (
    <div className='min-h-screen bg-slate-950 text-slate-100 flex flex-col'>
      <header className='border-b border-slate-800 bg-slate-900/80 px-4 py-4 flex items-center justify-between'>
        <div className='flex items-center space-x-3'>
          <Link href='/' className='p-2 rounded-lg bg-slate-800 hover:bg-slate-700'><ArrowLeft className='w-5 h-5 text-slate-300' /></Link>
          <h1 className='text-xl font-bold text-white flex items-center gap-2'><Sparkles className='w-5 h-5 text-blue-400' />Sign-to-Text Translator</h1>
        </div>
        <div className='text-sm px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20'>{statusMsg}</div>
      </header>
      <main className='max-w-7xl mx-auto p-6 flex-grow grid grid-cols-1 lg:grid-cols-3 gap-8 w-full'>
        <div className='lg:col-span-2 flex flex-col space-y-4'>
          <div className='relative aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center'>
            <video ref={videoRef} className='absolute inset-0 w-full h-full object-cover transform -scale-x-100' muted playsInline />
            <canvas ref={canvasRef} className='absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none' />
            {!isCapturing && (
              <div className='absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 z-10'>
                <Camera className='w-16 h-16 text-blue-500 mb-4 animate-bounce' />
                <button onClick={() => setIsCapturing(true)} className='bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3 rounded-xl shadow-lg'>Start Camera</button>
              </div>
            )}
          </div>
          {isCapturing && <button onClick={() => setIsCapturing(false)} className='bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 px-6 py-2.5 rounded-xl font-medium'>Stop Camera</button>}
        </div>
        <div className='bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between'>
          <div>
            <h2 className='text-lg font-semibold text-white mb-4'>Live Output</h2>
            <div className='bg-slate-950 rounded-xl p-4 border border-slate-800 mb-3'>
              <div className='flex items-center justify-between text-xs text-slate-500 mb-1'>
                <span>Detected Sign</span>
                {confidence > 0 && <span className='text-emerald-400 flex items-center gap-1'><CheckCircle2 className='w-3.5 h-3.5' /> {confidence}%</span>}
              </div>
              <div className='text-3xl font-bold text-blue-400'>{prediction}</div>
              <div className='text-xs text-slate-400 mt-1'>{translation}</div>
            </div>
            <div className='grid grid-cols-2 gap-3 mb-4'>
              <button onClick={() => prediction !== 'Ready' && setSentence((prev) => [...prev, prediction])} className='bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl'>Add to Sentence</button>
              <button onClick={speakSentence} className='bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2'><Volume2 className='w-4 h-4' /> Speak</button>
            </div>
          </div>
          <div>
            <div className='text-xs text-slate-500 mb-2'>Sentence Builder</div>
            <div className='bg-slate-950 rounded-xl p-4 border border-slate-800 min-h-[70px] mb-4 flex flex-wrap gap-2'>
              {sentence.length === 0 ? <span className='text-slate-600 text-sm'>Empty</span> : sentence.map((w, i) => <span key={i} className='bg-blue-600/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-lg text-sm font-medium'>{w}</span>)}
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <button onClick={handleSaveSentence} className='bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-medium'><Save className='w-4 h-4' /> Save Log</button>
              <button onClick={() => setSentence([])} className='bg-slate-80 hover:bg-slate-700 text-slate-300 py-2.5 rounded-xl text-sm font-medium'>Clear</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
