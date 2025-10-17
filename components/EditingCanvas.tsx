import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { UploadedImage } from '../types';

interface EditingCanvasProps {
  pfpImage: UploadedImage;
  maskImage: UploadedImage;
  onGenerate: (compositedImage: UploadedImage) => void;
  onBack: () => void;
}

const EditingCanvas: React.FC<EditingCanvasProps> = ({ pfpImage, maskImage, onGenerate, onBack }) => {
  const [maskPosition, setMaskPosition] = useState({ x: 50, y: 50 });
  const [maskSize, setMaskSize] = useState(150);
  const [maskRotation, setMaskRotation] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pfpPreviewUrl = `data:${pfpImage.mimeType};base64,${pfpImage.base64}`;
  const maskPreviewUrl = `data:${maskImage.mimeType};base64,${maskImage.base64}`;

  const handleMouseDown = (e: React.MouseEvent<HTMLImageElement>) => {
    e.preventDefault();
    setIsDragging(true);
    // Record the offset between the click point and the element's top-left corner.
    dragStartOffset.current = {
      x: e.clientX - maskPosition.x,
      y: e.clientY - maskPosition.y,
    };
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current || !maskRef.current) return;
    e.preventDefault();

    const containerRect = containerRef.current.getBoundingClientRect();
    
    // New position based on mouse movement and initial offset
    let x = e.clientX - dragStartOffset.current.x;
    let y = e.clientY - dragStartOffset.current.y;

    // Constrain the position of the un-rotated bounding box
    const maskWidth = maskRef.current.offsetWidth;
    const maskHeight = maskRef.current.offsetHeight;
    
    x = Math.max(0, Math.min(x, containerRect.width - maskWidth));
    y = Math.max(0, Math.min(y, containerRect.height - maskHeight));

    setMaskPosition({ x, y });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);
  
  const handleGenerate = async () => {
    if (!canvasRef.current || !pfpImage || !maskImage || !containerRef.current || !maskRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pfp = new Image();
    pfp.src = pfpPreviewUrl;
    
    pfp.onload = () => {
      canvas.width = pfp.naturalWidth;
      canvas.height = pfp.naturalHeight;
      ctx.drawImage(pfp, 0, 0);

      const mask = new Image();
      mask.src = maskPreviewUrl;
      mask.onload = () => {
        const { width: displayWidth, height: displayHeight } = containerRef.current!.getBoundingClientRect();
        const scaleX = pfp.naturalWidth / displayWidth;
        const scaleY = pfp.naturalHeight / displayHeight;
        
        const maskImg = maskRef.current!;
        const scaledWidth = maskImg.offsetWidth * scaleX;
        const scaledHeight = maskImg.offsetHeight * scaleY;
        
        const scaledCenterX = (maskPosition.x + maskImg.offsetWidth / 2) * scaleX;
        const scaledCenterY = (maskPosition.y + maskImg.offsetHeight / 2) * scaleY;

        ctx.save();
        ctx.translate(scaledCenterX, scaledCenterY);
        ctx.rotate(maskRotation * Math.PI / 180);
        if (isFlipped) {
          ctx.scale(-1, 1);
        }
        ctx.drawImage(mask, -scaledWidth / 2, -scaledHeight / 2, scaledWidth, scaledHeight);
        ctx.restore();

        const dataUrl = canvas.toDataURL('image/png');
        const base64 = dataUrl.split(',')[1];
        
        onGenerate({
            base64,
            mimeType: 'image/png',
            name: 'composited_supermask.png',
        });
      };
    };
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
        <h2 className="text-3xl font-bold text-center mb-4">Position Your Mask</h2>
        <p className="text-slate-400 mb-6 text-center">Drag, resize, and rotate the mask to place it perfectly.</p>
        
        <div ref={containerRef} className="relative w-full aspect-square bg-slate-800 rounded-2xl overflow-hidden shadow-lg select-none">
            <img src={pfpPreviewUrl} alt="Profile Picture" className="w-full h-full object-cover" draggable="false" />
            <img
                ref={maskRef}
                src={maskPreviewUrl}
                alt="Mask"
                onMouseDown={handleMouseDown}
                className={`absolute cursor-move transition-all duration-100 ${isDragging ? 'border-2 border-dashed border-purple-400 opacity-75' : 'border-2 border-transparent'}`}
                draggable="false"
                style={{
                    left: `${maskPosition.x}px`,
                    top: `${maskPosition.y}px`,
                    width: `${maskSize}px`,
                    transform: `rotate(${maskRotation}deg) scaleX(${isFlipped ? -1 : 1})`,
                    touchAction: 'none'
                }}
            />
        </div>

        <div className="w-full mt-6 space-y-4">
            <div>
                <label htmlFor="size-slider" className="block mb-2 text-sm font-medium text-slate-300">Mask Size</label>
                <input 
                    id="size-slider"
                    type="range"
                    min="30"
                    max="400"
                    value={maskSize}
                    onChange={(e) => setMaskSize(Number(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
            </div>
            <div>
                 <div className="flex justify-between items-center mb-2">
                     <label htmlFor="rotation-slider" className="text-sm font-medium text-slate-300">Mask Rotation ({maskRotation}°)</label>
                     {maskRotation !== 0 && (
                        <button 
                            onClick={() => setMaskRotation(0)} 
                            className="text-xs text-purple-400 hover:text-purple-300 font-semibold transition-colors"
                        >
                            Reset
                        </button>
                     )}
                </div>
                <input 
                    id="rotation-slider"
                    type="range"
                    min="-180"
                    max="180"
                    value={maskRotation}
                    onChange={(e) => setMaskRotation(Number(e.target.value))}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
            </div>
             <div>
                <button
                    onClick={() => setIsFlipped(prev => !prev)}
                    className="w-full mt-2 flex items-center justify-center gap-2 px-6 py-3 text-base font-bold text-slate-300 transition-all duration-200 bg-slate-700 rounded-lg hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-purple-500"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 12L3 8m4 8l4-8m4 8V4m0 12l4-8m-4 8l-4-8" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8h18" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16h18" />
                    </svg>
                    Mirror Mask
                </button>
            </div>
        </div>

        <div className="flex items-center justify-center gap-4 mt-8">
             <button
              onClick={onBack}
              className="px-8 py-3 text-base font-bold text-slate-300 transition-all duration-200 bg-slate-700 rounded-lg hover:bg-slate-600"
            >
              Back
            </button>
            <button
              onClick={handleGenerate}
              className="relative inline-flex items-center justify-center px-10 py-4 text-lg font-bold text-white transition-all duration-200 bg-purple-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-purple-500 hover:bg-purple-700"
            >
              <span>
                Create Supermask
              </span>
            </button>
        </div>
        <canvas ref={canvasRef} className="hidden"></canvas>
    </div>
  );
};

export default EditingCanvas;