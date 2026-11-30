'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mic, Play, Sparkles } from 'lucide-react';
import { saveHistory } from '@/lib/api';

export default function SpeechToSignPage() {
  const [inputText, setInputText] = useState('');
  const [tokens, setTokens] = useState<string[]>([]);

  const handleConvert = (text: string) => {
    if (!text.trim()) return;
    const t = text.toLowerCase().split(/\s+/).filter(Boolean);
    setTokens(t);
    saveHistory({ text, translation_type: 'speech-to-sign' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/80 px-4 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link href="/" className="p-2 rounded-lg bg-slate-800"><ArrowLeft className="w-5 h-5 text-slate-300" /></Link>
          <h1 className="text-xl font-bold text-white flex items-center gap-2"><Sparkles className="w-5 h-5 text-purple-400" />Speech & Text-to-Sign</h1>
        </div>
      </header>
      <main className="max-w-7xl mx-auto p-6 flex-grow grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">Input Text</h2>
            <input 
              type="text" 
              value={inputText} 
              onChange={e => setInputText(e.target.value)} 
              placeholder="Type message here..." 
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white mb-4" 
            />
            <button onClick={() => handleConvert(inputText)} className="w-full bg-purple-600 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2">
              <Play className="w-4 h-4" /> Convert to Sign
            </button>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">3D Sign Sequence</h2>
            <div className="aspect-video bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center mb-4 text-purple-400 font-bold text-2xl">3D Avatar</div>
            <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 min-h-[60px] flex flex-wrap gap-2">
              {tokens.length === 0 ? <span className="text-slate-600">No tokens</span> : tokens.map((w, i) => <span key={i} className="bg-purple-600/20 text-purple-300 px-3 py-1 rounded uppercase">{w}</span>)}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
