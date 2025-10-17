import React, { useState, useCallback, useRef, ReactNode } from 'react';
import type { UploadedImage } from '../types';

interface ImageUploaderProps {
  id: string;
  title: string;
  onImageUpload: (image: UploadedImage | null) => void;
  overridePreview?: string | null;
  children?: ReactNode;
}

const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve({ base64, mimeType: file.type });
    };
    reader.onerror = (error) => reject(error);
  });
};

const ImageUploader: React.FC<ImageUploaderProps> = ({ id, title, onImageUpload, overridePreview, children }) => {
  const [internalPreview, setInternalPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const imagePreview = overridePreview ?? internalPreview;

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const { base64, mimeType } = await fileToBase64(file);
        setInternalPreview(URL.createObjectURL(file));
        setFileName(file.name);
        onImageUpload({ base64, mimeType, name: file.name });
      } catch (error) {
        console.error("Error converting file to base64:", error);
        onImageUpload(null);
      }
    }
  }, [onImageUpload]);

  const handleRemoveImage = useCallback(() => {
    setInternalPreview(null);
    setFileName(null);
    onImageUpload(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  }, [onImageUpload]);

  const handleContainerClick = () => {
    if (!imagePreview && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      <h3 className="text-xl font-semibold text-slate-200 mb-4">{title}</h3>
      <div
        className={`relative w-full aspect-square bg-slate-800/50 rounded-2xl border-2 border-dashed border-slate-600 flex items-center justify-center transition-all duration-300 ease-in-out hover:border-purple-500 hover:bg-slate-800 ${imagePreview ? '' : 'cursor-pointer'}`}
        onClick={handleContainerClick}
      >
        <input
          type="file"
          id={id}
          ref={fileInputRef}
          accept="image/png, image/jpeg, image/webp"
          className="hidden"
          onChange={handleFileChange}
        />
        {imagePreview ? (
          <>
            <img src={imagePreview} alt="Preview" className="w-full h-full object-contain rounded-2xl" />
            <div className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 hover:opacity-100 flex flex-col items-center justify-center transition-opacity duration-300">
                <p className="text-white text-sm font-medium break-all px-2 text-center">{fileName}</p>
                 <button
                    onClick={handleRemoveImage}
                    className="mt-2 bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full transition-colors"
                    >
                    Remove
                </button>
            </div>
          </>
        ) : (
          <div className="text-center text-slate-400 p-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="mt-2 text-sm">Click to upload or drag & drop</p>
            <p className="text-xs">PNG, JPG, WEBP</p>
          </div>
        )}
      </div>
       {children && <div className="mt-4 w-full">{children}</div>}
    </div>
  );
};

export default ImageUploader;