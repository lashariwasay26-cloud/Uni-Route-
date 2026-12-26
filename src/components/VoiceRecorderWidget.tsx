import React, { useState, useRef } from 'react';
import { Mic, Square, Sparkles, Loader2, Play, Volume2, Copy, Check } from 'lucide-react';

export const VoiceRecorderWidget: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    setTranscription(null);
    setAudioBlob(null);
    setAudioUrl(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        transcribeAudio(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (blobToTranscribe: Blob) => {
    setLoading(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blobToTranscribe);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string)?.split(',')[1];
        if (!base64Data) {
          setLoading(false);
          return;
        }

        const res = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64: base64Data, mimeType: 'audio/webm' }),
        });
        const data = await res.json();
        setTranscription(data.transcription || 'No speech recognized.');
        setLoading(false);
      };
    } catch (err) {
      console.error('Transcription error:', err);
      setTranscription('Failed to transcribe audio.');
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 my-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
          <Mic className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            AI Voice Transcription Studio
            <span className="text-[10px] bg-blue-100/80 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Gemini 3.5 Transcribe</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Record mock interview answers, essay ideas, or voice notes and get instant AI transcriptions.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 p-6 bg-slate-50 dark:bg-slate-950/70 rounded-2xl border border-slate-200 dark:border-slate-800">
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="px-6 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center gap-3 shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <Mic className="w-5 h-5 animate-pulse" />
            Start Voice Recording
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="px-6 py-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-3 shadow-md hover:shadow-lg transition-all cursor-pointer animate-bounce"
          >
            <Square className="w-5 h-5 fill-current" />
            Stop Recording
          </button>
        )}

        {audioUrl && !isRecording && (
          <audio controls src={audioUrl} className="h-10 rounded-xl" />
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-blue-600 dark:text-blue-400 font-semibold text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          Transcribing audio with Gemini 3.5 Transcribe...
        </div>
      )}

      {transcription && !loading && (
        <div className="p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Transcription Output
            </span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(transcription);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="text-xs px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800/70 text-blue-700 dark:text-blue-300 font-semibold flex items-center gap-1 hover:bg-blue-100 transition-all cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-normal whitespace-pre-wrap">
            {transcription}
          </p>
        </div>
      )}
    </div>
  );
};
