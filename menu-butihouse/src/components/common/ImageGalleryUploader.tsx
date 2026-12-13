import React, { useState, useRef } from 'react';
import { Upload, Camera, Trash2, Link2, Check, Loader2, Sparkles } from 'lucide-react';
import { optimizeImageFile } from '../../utils/imageOptimizer';

export const BUTI_HOUSE_PHOTO_PRESETS = [
  { label: 'El Desvare', url: '/images/el-desvare.webp' },
  { label: 'La Sabrosa', url: '/images/lasabrosa.webp' },
  { label: 'La Sabrosa (Alt)', url: '/images/lasabrosa-1.webp' },
  { label: 'La Firme', url: '/images/lafirme.webp' },
  { label: 'Chorizo', url: '/images/chorizo.png' },
  { label: 'Patacones Crocantes', url: '/images/patacones.jpg' },
  { label: 'Dúo de Bollos', url: '/images/duo-de-bollos-costenos.jpg' },
  { label: 'Bollo de Yuca', url: '/images/bollodeyuca.jpg' },
  { label: 'Bollo de Maíz', url: '/images/bollodemaiz.jpeg' },
  { label: 'Logo Buti House', url: '/images/logobutihouse.jpeg' },
  { label: 'Portada Buti House', url: '/images/portada.webp' },
];

const DEFAULT_FALLBACK_IMAGE = '/images/logobutihouse.jpeg';

interface ImageGalleryUploaderProps {
  value: string;
  onChange: (imageUrl: string) => void;
  label?: string;
  helperText?: string;
}

export const ImageGalleryUploader: React.FC<ImageGalleryUploaderProps> = ({
  value,
  onChange,
  label = 'Foto del Plato',
  helperText = 'Sube una foto desde tu galería o cámara (JPG, PNG, WEBP), o selecciona una foto oficial de Buti House.',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [serverImages, setServerImages] = useState<{ filename: string; url: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchServerImages = async () => {
    try {
      const res = await fetch('/api/images');
      const data = await res.json();
      if (data.success && Array.isArray(data.images)) {
        setServerImages(data.images);
      }
    } catch {
      // ignore error
    }
  };

  React.useEffect(() => {
    if (showPresets) {
      fetchServerImages();
    }
  }, [showPresets]);

  const handleProcessFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor selecciona un archivo de imagen válido.');
      return;
    }

    setErrorMessage(null);
    setIsProcessing(true);

    try {
      const optimizedBase64 = await optimizeImageFile(file, 800, 800, 0.78);

      // Asignamos la imagen optimizada (Data URL Base64) directamente.
      // Al guardarse en el documento del producto en Firestore, la foto se almacena
      // de forma NATIVA Y PERMANENTE en la nube, sobreviviendo a cualquier re-despliegue.
      onChange(optimizedBase64);

      // Respaldo en servidor local si el servidor responde
      try {
        await fetch('/api/upload-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: optimizedBase64 }),
        });
        fetchServerImages();
      } catch (uploadErr) {
        console.warn('Server upload background backup notice:', uploadErr);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'No se pudo procesar la imagen seleccionada.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between flex-wrap gap-1">
        <label className="block text-xs font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-wider">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPresets(!showPresets)}
            className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:text-amber-700 flex items-center gap-1 transition-colors bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800"
          >
            <Sparkles className="w-3 h-3" />
            <span>{showPresets ? 'Ocultar fotos oficiales' : 'Fotos oficiales Buti House'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="text-[11px] font-semibold text-neutral-500 hover:text-orange-600 flex items-center gap-1 transition-colors"
          >
            <Link2 className="w-3 h-3" />
            <span>{showUrlInput ? 'Cerrar URL' : 'Usar URL'}</span>
          </button>
        </div>
      </div>

      {/* Preset Gallery of Official Buti House Photos */}
      {showPresets && (
        <div className="p-3 bg-amber-50/70 dark:bg-neutral-900/80 border border-amber-200 dark:border-neutral-700 rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
              Selecciona una foto oficial con 1 toque:
            </span>
            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
              HD Oficial
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {BUTI_HOUSE_PHOTO_PRESETS.map((preset) => {
              const isSelected = value === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => onChange(preset.url)}
                  className={`group relative rounded-xl overflow-hidden border text-left transition-all p-1 flex flex-col items-center gap-1 ${
                    isSelected
                      ? 'border-orange-500 ring-2 ring-orange-500/40 bg-orange-50 dark:bg-orange-950/30'
                      : 'border-neutral-200 dark:border-neutral-700 hover:border-orange-300 bg-white dark:bg-neutral-800'
                  }`}
                >
                  <div className="w-full aspect-square rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-900 relative">
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
                      }}
                    />
                    {isSelected && (
                      <div className="absolute inset-0 bg-orange-600/40 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white drop-shadow-md" />
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-neutral-700 dark:text-neutral-300 truncate w-full text-center">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Section for Uploaded Mobile Photos */}
          {serverImages.filter((img) => img.filename.startsWith('plato_')).length > 0 && (
            <div className="pt-2 border-t border-amber-200/80 dark:border-neutral-800 space-y-1.5">
              <span className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block">
                📸 Fotos subidas recientemente desde celular:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {serverImages
                  .filter((img) => img.filename.startsWith('plato_'))
                  .slice(-10)
                  .map((img, idx) => {
                    const isSelected = value === img.url;
                    return (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() => onChange(img.url)}
                        className={`group relative rounded-xl overflow-hidden border text-left transition-all p-1 flex flex-col items-center gap-1 ${
                          isSelected
                            ? 'border-orange-500 ring-2 ring-orange-500/40 bg-orange-50 dark:bg-orange-950/30'
                            : 'border-neutral-200 dark:border-neutral-700 hover:border-orange-300 bg-white dark:bg-neutral-800'
                        }`}
                      >
                        <div className="w-full aspect-square rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-900 relative">
                          <img
                            src={img.url}
                            alt={`Foto Subida ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
                            }}
                          />
                          {isSelected && (
                            <div className="absolute inset-0 bg-orange-600/40 flex items-center justify-center">
                              <Check className="w-4 h-4 text-white drop-shadow-md" />
                            </div>
                          )}
                        </div>
                        <span className="text-[9px] font-semibold text-neutral-600 dark:text-neutral-400 truncate w-full text-center">
                          {`Subida #${idx + 1}`}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Main Upload Box / Preview */}
      {value ? (
        <div className="relative group rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-900/5 aspect-video sm:aspect-21/9 max-h-48 flex items-center justify-center">
          <img
            src={value}
            alt="Vista previa del plato"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = DEFAULT_FALLBACK_IMAGE;
            }}
          />

          {/* Action Overlay */}
          <div className="absolute inset-0 bg-neutral-950/40 backdrop-blur-2xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="py-2 px-3.5 bg-white/95 hover:bg-white text-neutral-900 font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-orange-600" />
                  <span>Cambiar foto celular</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onChange('')}
              className="p-2 bg-rose-600/90 hover:bg-rose-600 text-white rounded-xl shadow-md transition-transform active:scale-95 cursor-pointer"
              title="Quitar foto"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute bottom-2 left-2 bg-neutral-900/75 backdrop-blur-xs text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
            <Check className="w-3 h-3 text-emerald-400" />
            <span>Foto activa</span>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2.5 ${
            isDragging
              ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/20 scale-[1.01]'
              : 'border-neutral-300 dark:border-neutral-700 hover:border-orange-400 bg-neutral-50/60 dark:bg-neutral-800/40 hover:bg-orange-50/20'
          }`}
        >
          {isProcessing ? (
            <div className="py-4 flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
              <p className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                Comprimiendo y guardando foto...
              </p>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 flex items-center justify-center shadow-xs">
                <Camera className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white">
                  Subir foto desde la galería o cámara del celular
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Toca aquí para seleccionar una foto de tu teléfono
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 border border-orange-200/60 dark:border-orange-800/60 px-3 py-1 rounded-full">
                <Upload className="w-3 h-3" />
                <span>Elegir archivo / Galería</span>
              </span>
            </>
          )}
        </div>
      )}

      {/* Optional Direct URL field if expanded */}
      {showUrlInput && (
        <div className="p-3 bg-neutral-50 dark:bg-neutral-900/70 rounded-xl border border-neutral-200 dark:border-neutral-700 space-y-1">
          <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400">
            Escribe o pega una URL de imagen web directa:
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              placeholder="/images/el-desvare.webp o URL web..."
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="flex-1 p-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
            />
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-2 text-xs text-neutral-500 hover:text-rose-600"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      )}

      {errorMessage && (
        <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{errorMessage}</p>
      )}

      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{helperText}</p>
    </div>
  );
};
