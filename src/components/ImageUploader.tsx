'use client';

import React, { useState, useRef } from 'react';
import { ImageMetadata } from '@/types';

interface ImageUploaderProps {
  maxFiles?: number;
  onImagesChange?: (images: ImageMetadata[]) => void;
  onFilesChange?: (files: File[]) => void;
  label?: string;
  helperText?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  maxFiles = 3,
  onImagesChange,
  onFilesChange,
  label = 'Fotos de referencia o inspiración',
  helperText = 'Sube hasta 3 imágenes en formato JPG, PNG o WebP (máx. 5MB c/u)',
}) => {
  const [images, setImages] = useState<ImageMetadata[]>([]);
  const [rawFiles, setRawFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    setIsUploading(true);

    const newImages: ImageMetadata[] = [];
    const newRawFiles: File[] = [];
    const filesToProcess = Array.from(files).slice(0, maxFiles - images.length);

    filesToProcess.forEach((file) => {
      const previewUrl = URL.createObjectURL(file);
      const tempMetadata: ImageMetadata = {
        url: previewUrl,
        storagePath: `temp/${Date.now()}_${file.name}`,
        altText: file.name,
      };
      newImages.push(tempMetadata);
      newRawFiles.push(file);
    });

    const updatedImages = [...images, ...newImages];
    const updatedFiles = [...rawFiles, ...newRawFiles];

    setImages(updatedImages);
    setRawFiles(updatedFiles);
    
    if (onImagesChange) onImagesChange(updatedImages);
    if (onFilesChange) onFilesChange(updatedFiles);

    setIsUploading(false);
  };

  const handleRemove = (index: number) => {
    const updatedImages = images.filter((_, i) => i !== index);
    const updatedFiles = rawFiles.filter((_, i) => i !== index);

    setImages(updatedImages);
    setRawFiles(updatedFiles);

    if (onImagesChange) onImagesChange(updatedImages);
    if (onFilesChange) onFilesChange(updatedFiles);
  };

  return (
    <div className="w-full space-y-3">
      <div className="flex justify-between items-baseline">
        <label className="block text-sm font-semibold text-stone-700">{label}</label>
        <span className="text-xs text-stone-400 font-medium">
          {images.length}/{maxFiles} seleccionadas
        </span>
      </div>

      {/* Drag and Drop Zone */}
      {images.length < maxFiles && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
            isDragging
              ? 'border-rose-500 bg-rose-50/60 scale-[1.01]'
              : 'border-stone-200 bg-stone-50/50 hover:bg-rose-50/30 hover:border-rose-300'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => handleFiles(e.target.files)}
            multiple
            accept="image/*"
            className="hidden"
          />

          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center text-xl mb-2 shadow-inner">
            📷
          </div>
          <p className="text-xs font-semibold text-stone-700">
            Arrastra tus fotos aquí o <span className="text-rose-500 underline">explora tus archivos</span>
          </p>
          <p className="text-[11px] text-stone-400 mt-1">{helperText}</p>
        </div>
      )}

      {/* Preview Thumbnails */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-3 pt-2">
          {images.map((img, idx) => (
            <div key={idx} className="relative group rounded-xl overflow-hidden aspect-square border border-stone-200 shadow-sm bg-stone-100">
              <img
                src={img.url}
                alt={img.altText || 'Referencia'}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-stone-900/80 text-white text-xs flex items-center justify-center hover:bg-rose-600 transition-colors shadow"
                aria-label="Eliminar imagen"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
