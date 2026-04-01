import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Mic, MicOff, Video, VideoOff, MonitorUp, MessageSquare, 
  Users, Settings, PhoneOff, Smile, Hand, CircleDot as Record, Shield,
  MoreVertical, Copy, Check, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Meeting() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'participants' | null>(null);
  const [copied, setCopied] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    async function setupMedia() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: true, 
          audio: true 
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("Error accessing media devices.", err);
      }
    }
    setupMedia();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (stream) {
      stream.getAudioTracks().forEach(track => {
        track.enabled = !isMuted;
      });
      stream.getVideoTracks().forEach(track => {
        track.enabled = !isVideoOff;
      });
    }
  }, [isMuted, isVideoOff, stream]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEndCall = () => {
    if (isRecording && mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    navigate('/');
  };

  const toggleRecording = () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    } else {
      if (stream) {
        recordedChunksRef.current = [];
        try {
          // Try to use webm with vp9, fallback to default if not supported
          const options = MediaRecorder.isTypeSupported('video/webm; codecs=vp9') 
            ? { mimeType: 'video/webm; codecs=vp9' } 
            : undefined;
            
          const mediaRecorder = new MediaRecorder(stream, options);
          mediaRecorderRef.current = mediaRecorder;

          mediaRecorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
              recordedChunksRef.current.push(event.data);
            }
          };

          mediaRecorder.onstop = () => {
            const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            document.body.appendChild(a);
            a.style.display = 'none';
            a.href = url;
            a.download = `meeting-recording-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.webm`;
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
          };

          mediaRecorder.start(1000); // Collect data every second
          setIsRecording(true);
        } catch (e) {
          console.error('MediaRecorder error:', e);
          alert('Запись видео не поддерживается в вашем браузере.');
        }
      }
    }
  };

  return (
    <div className="h-screen w-screen bg-black text-white flex items-center justify-center font-sans overflow-hidden relative">
      
      {/* Main Video Area - App-like rounded container */}
      <div className="absolute inset-2 md:inset-4 bg-neutral-900 rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl">
        {isVideoOff ? (
          <div className="absolute inset-0 flex items-center justify-center bg-neutral-900">
            <div className="w-32 h-32 rounded-full bg-blue-600 flex items-center justify-center text-4xl font-bold shadow-2xl shadow-blue-500/20">
              ВЫ
            </div>
          </div>
        ) : (
          <video 
            ref={videoRef}
            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover scale-x-[-1]"
            referrerPolicy="no-referrer"
          />
        )}
        
        {/* Floating Name Tag */}
        <div className="absolute bottom-6 left-6 bg-black/50 backdrop-blur-xl px-4 py-2 rounded-full flex items-center gap-3 border border-white/10 shadow-lg">
          <span className="text-sm font-medium">Вы</span>
          {isMuted && <MicOff className="w-4 h-4 text-red-500" />}
        </div>
      </div>

      {/* Top Island */}
      <div className="absolute top-8 left-1/2 -translate-x-1/2 flex items-center gap-4 px-2 py-2 bg-neutral-900/80 backdrop-blur-2xl border border-white/10 rounded-full shadow-2xl z-50 transition-all">
        <div className="flex items-center gap-2 bg-black/50 px-4 py-2 rounded-full">
          <Shield className="w-4 h-4 text-green-500" />
          <span className="text-sm font-medium text-neutral-200">{id}</span>
        </div>
        
        <button 
          onClick={handleCopyLink}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-neutral-300 hover:text-white hover:bg-white/10 rounded-full transition-colors"
        >
          {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Скопировано' : 'Копировать'}
        </button>

        {isRecording && (
          <div className="flex items-center gap-2 bg-red-500/20 text-red-400 px-4 py-2 rounded-full border border-red-500/30">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-sm font-medium">Запись</span>
          </div>
        )}
      </div>

      {/* Right Island (Sidebar) */}
      <div className={cn(
        "absolute right-8 top-28 bottom-32 w-80 bg-neutral-900/80 backdrop-blur-2xl border border-white/10 rounded-[2rem] shadow-2xl z-40 flex flex-col transition-all duration-300 ease-out overflow-hidden",
        activeTab ? "translate-x-0 opacity-100 scale-100" : "translate-x-[120%] opacity-0 scale-95 pointer-events-none"
      )}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-white/5">
          <h2 className="font-semibold text-lg">
            {activeTab === 'chat' ? 'Чат' : 'Участники'}
          </h2>
          <button 
            onClick={() => setActiveTab(null)}
            className="p-2 hover:bg-white/10 rounded-full text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'chat' && (
            <div className="flex flex-col h-full">
              <div className="flex-1 flex items-center justify-center text-neutral-500 text-sm">
                Пока нет сообщений.
              </div>
              <div className="mt-4 relative">
                <input 
                  type="text" 
                  placeholder="Написать сообщение..." 
                  className="w-full bg-black/50 border border-white/10 rounded-full py-3 pl-4 pr-12 text-sm focus:outline-none focus:border-neutral-500 transition-colors placeholder:text-neutral-600"
                />
                <button className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-neutral-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-colors">
                  <Smile className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          
          {activeTab === 'participants' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-black/30 p-3 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold shadow-inner">
                    ВЫ
                  </div>
                  <span className="text-sm font-medium">Вы (Организатор)</span>
                </div>
                <div className="flex items-center gap-2 text-neutral-400">
                  {isMuted ? <MicOff className="w-4 h-4 text-red-500" /> : <Mic className="w-4 h-4 text-green-500" />}
                  {isVideoOff ? <VideoOff className="w-4 h-4 text-red-500" /> : <Video className="w-4 h-4 text-green-500" />}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls Island */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-3 bg-neutral-900/80 backdrop-blur-2xl border border-white/10 rounded-full shadow-2xl z-50">
        <ControlButton 
          icon={isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />} 
          label={isMuted ? "Вкл. звук" : "Выкл. звук"}
          isActive={!isMuted}
          onClick={() => setIsMuted(!isMuted)}
          danger={isMuted}
        />
        <ControlButton 
          icon={isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />} 
          label={isVideoOff ? "Вкл. видео" : "Выкл. видео"}
          isActive={!isVideoOff}
          onClick={() => setIsVideoOff(!isVideoOff)}
          danger={isVideoOff}
        />
        
        <div className="w-px h-8 bg-white/10 mx-2" />
        
        <ControlButton 
          icon={<MonitorUp className="w-5 h-5" />} 
          label="Экран"
          isActive={isScreenSharing}
          onClick={() => setIsScreenSharing(!isScreenSharing)}
        />
        <ControlButton 
          icon={<Hand className="w-5 h-5" />} 
          label="Поднять руку"
        />
        <ControlButton 
          icon={<Smile className="w-5 h-5" />} 
          label="Реакция"
        />
        
        <div className="w-px h-8 bg-white/10 mx-2" />
        
        <ControlButton 
          icon={<Users className="w-5 h-5" />} 
          label="Участники"
          isActive={activeTab === 'participants'}
          onClick={() => setActiveTab(activeTab === 'participants' ? null : 'participants')}
        />
        <ControlButton 
          icon={<MessageSquare className="w-5 h-5" />} 
          label="Чат"
          isActive={activeTab === 'chat'}
          onClick={() => setActiveTab(activeTab === 'chat' ? null : 'chat')}
        />
        <ControlButton 
          icon={<Record className="w-5 h-5" />} 
          label="Запись"
          isActive={isRecording}
          onClick={toggleRecording}
          danger={isRecording}
        />
        <ControlButton 
          icon={<Settings className="w-5 h-5" />} 
          label="Настройки"
        />

        <div className="w-px h-8 bg-white/10 mx-2" />

        <button 
          onClick={handleEndCall}
          className="flex items-center justify-center w-12 h-12 bg-red-500 hover:bg-red-600 text-white rounded-full transition-all shadow-lg shadow-red-500/20 hover:scale-105 active:scale-95 ml-2"
          title="Выйти"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

function ControlButton({ 
  icon, 
  label, 
  isActive, 
  onClick,
  danger
}: { 
  icon: React.ReactNode; 
  label: string; 
  isActive?: boolean; 
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="group relative flex flex-col items-center justify-center"
      title={label}
    >
      <div className={cn(
        "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200",
        danger 
          ? "bg-red-500/10 text-red-500 hover:bg-red-500/20" 
          : isActive 
            ? "bg-white/10 text-white hover:bg-white/20" 
            : "bg-transparent text-neutral-400 hover:bg-white/10 hover:text-white"
      )}>
        {icon}
      </div>
    </button>
  );
}
