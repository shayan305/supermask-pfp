import React, { useState, useCallback, useEffect } from 'react';
import ImageUploader from './components/ImageUploader';
import EditingCanvas from './components/EditingCanvas';
import Spinner from './components/Spinner';
import { removeBackgroundImage } from './services/geminiService';
import type { UploadedImage } from './types';

function App() {
  const [pfpImage, setPfpImage] = useState<UploadedImage | null>(null);
  const [maskImage, setMaskImage] = useState<UploadedImage | null>(null);
  const [maskImageWithoutBg, setMaskImageWithoutBg] = useState<UploadedImage | null>(null);
  const [finalImage, setFinalImage] = useState<UploadedImage | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  type Step = 'upload' | 'edit' | 'result';
  const [step, setStep] = useState<Step>('upload');

  const handleMaskUpload = useCallback(async (image: UploadedImage | null) => {
    setMaskImage(image);
    setMaskImageWithoutBg(null); // Clear previous result
    setError(null);

    if (image) {
      setIsLoading(true);
      try {
        const base64Result = await removeBackgroundImage(image);
        setMaskImageWithoutBg({
          ...image,
          base64: base64Result,
          mimeType: 'image/png', // The service returns a PNG
        });
      } catch (e) {
        if (e instanceof Error) {
          setError(`Failed to remove background: ${e.message}`);
        } else {
          setError('An unknown error occurred during background removal.');
        }
      } finally {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (pfpImage && maskImageWithoutBg) {
      setStep('edit');
    }
  }, [pfpImage, maskImageWithoutBg]);

  const handleGenerate = (compositedImage: UploadedImage) => {
    setFinalImage(compositedImage);
    setStep('result');
  };

  const handleBackToUpload = () => {
    setMaskImage(null);
    setMaskImageWithoutBg(null);
    setStep('upload');
  };
  
  const handleStartOver = () => {
    setPfpImage(null);
    setMaskImage(null);
    setMaskImageWithoutBg(null);
    setFinalImage(null);
    setError(null);
    setIsLoading(false);
    setStep('upload');
  };
  
  const handleDownload = () => {
    if (!finalImage) return;
    const link = document.createElement('a');
    link.href = `data:${finalImage.mimeType};base64,${finalImage.base64}`;
    link.download = finalImage.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderContent = () => {
    switch (step) {
      case 'upload':
        return (
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8">
            <ImageUploader
              id="pfp-uploader"
              title="1. Upload Profile Picture"
              onImageUpload={setPfpImage}
            />
            <ImageUploader
              id="mask-uploader"
              title="2. Upload Mask Image"
              onImageUpload={handleMaskUpload}
            >
              {isLoading && (
                <div className="flex flex-col items-center justify-center text-center">
                  <Spinner />
                  <p className="text-slate-300 mt-2 text-sm">Removing background...</p>
                  <p className="text-slate-400 text-xs">This may take a moment.</p>
                </div>
              )}
              {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
              {maskImageWithoutBg && !isLoading && (
                 <div className="text-center">
                    <p className="text-green-400 text-sm">✓ Background removed!</p>
                    <img src={`data:image/png;base64,${maskImageWithoutBg.base64}`} alt="Mask preview" className="mt-2 rounded-lg border border-slate-600 max-h-32 mx-auto" />
                </div>
              )}
            </ImageUploader>
          </div>
        );
      case 'edit':
        if (!pfpImage || !maskImageWithoutBg) {
            // Should not happen if logic is correct, but a good fallback
            handleStartOver();
            return null;
        }
        return (
          <EditingCanvas
            pfpImage={pfpImage}
            maskImage={maskImageWithoutBg}
            onGenerate={handleGenerate}
            onBack={handleBackToUpload}
          />
        );
      case 'result':
        if (!finalImage) {
            // Fallback
            handleStartOver();
            return null;
        }
        return (
            <div className="w-full max-w-2xl flex flex-col items-center">
                <h2 className="text-3xl font-bold text-center mb-4">Your Supermask is Ready!</h2>
                <img 
                    src={`data:${finalImage.mimeType};base64,${finalImage.base64}`} 
                    alt="Final Supermasked PFP" 
                    className="rounded-2xl shadow-lg w-full max-w-md aspect-square object-cover border-2 border-purple-500"
                />
                <div className="flex items-center justify-center gap-4 mt-8">
                     <button
                      onClick={handleStartOver}
                      className="px-8 py-3 text-base font-bold text-slate-300 transition-all duration-200 bg-slate-700 rounded-lg hover:bg-slate-600"
                    >
                      Start Over
                    </button>
                    <button
                      onClick={handleDownload}
                      className="relative inline-flex items-center justify-center px-10 py-4 text-lg font-bold text-white transition-all duration-200 bg-purple-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-purple-500 hover:bg-purple-700"
                    >
                      <span>
                        Download
                      </span>
                    </button>
                </div>
            </div>
        );
      default:
        return null;
    }
  };

  return (
    <main className="bg-slate-900 text-white min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans relative">
        <div className="text-center mb-10">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
                    Supermask PFP
                </span>
            </h1>
            <p className="mt-4 max-w-2xl mx-auto text-lg text-slate-400">
                Create the ultimate profile picture. Upload your PFP, add a mask, and let AI do the rest.
            </p>
        </div>
        {renderContent()}

        {step === 'upload' && (
          <div className="absolute bottom-4 text-center">
            <a
              href="https://x.com/Shayan3055"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors"
              aria-label="Created by Shayan3055 on X/Twitter"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>Created by @Shayan3055</span>
            </a>
          </div>
        )}
    </main>
  );
}

export default App;