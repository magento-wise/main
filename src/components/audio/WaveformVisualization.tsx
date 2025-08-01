import React, { useRef, useEffect, useState } from 'react';

interface WaveformVisualizationProps {
  audioUrl?: string;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  className?: string;
}

export const WaveformVisualization: React.FC<WaveformVisualizationProps> = ({
  audioUrl,
  currentTime,
  duration,
  onSeek,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Mock waveform data generation
  useEffect(() => {
    // In a real implementation, you would analyze the audio file
    // For now, we'll generate mock waveform data
    const generateMockWaveform = () => {
      const samples = 200;
      const data: number[] = [];
      
      for (let i = 0; i < samples; i++) {
        // Generate realistic waveform pattern
        const baseAmplitude = Math.sin(i * 0.1) * 0.5 + 0.5;
        const noise = (Math.random() - 0.5) * 0.3;
        const amplitude = Math.max(0, Math.min(1, baseAmplitude + noise));
        data.push(amplitude);
      }
      
      return data;
    };

    setTimeout(() => {
      setWaveformData(generateMockWaveform());
      setIsLoading(false);
    }, 1000);
  }, [audioUrl]);

  // Draw waveform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || waveformData.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas;
    const barWidth = width / waveformData.length;
    const progressPosition = (currentTime / duration) * width;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw waveform bars
    waveformData.forEach((amplitude, index) => {
      const barHeight = amplitude * height * 0.8;
      const x = index * barWidth;
      const y = (height - barHeight) / 2;

      // Color based on progress
      const isPlayed = x < progressPosition;
      ctx.fillStyle = isPlayed ? '#3b82f6' : '#e5e7eb';
      
      ctx.fillRect(x, y, Math.max(1, barWidth - 1), barHeight);
    });

    // Draw progress line
    if (duration > 0) {
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(progressPosition, 0);
      ctx.lineTo(progressPosition, height);
      ctx.stroke();
    }
  }, [waveformData, currentTime, duration]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || duration === 0) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const clickPosition = x / canvas.width;
    const newTime = clickPosition * duration;
    
    onSeek(newTime);
  };

  if (isLoading) {
    return (
      <div className={`h-20 bg-gray-100 rounded-lg flex items-center justify-center ${className}`}>
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span className="text-sm text-gray-500">Loading waveform...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        width={800}
        height={80}
        className="w-full h-20 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
        onClick={handleCanvasClick}
      />
      
      {/* Time markers */}
      <div className="flex justify-between text-xs text-gray-400 mt-1">
        <span>0:00</span>
        <span>{Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}</span>
      </div>
    </div>
  );
};