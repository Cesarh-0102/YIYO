/**
 * Optimizes and compresses an image file from the user's gallery or file picker.
 * Resizes the image to a maximum dimension while preserving aspect ratio,
 * compressing it to an efficient JPEG data URL suitable for instant loading and Firestore storage.
 */
export async function optimizeImageFile(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
      return;
    }

    const reader = new FileReader();

    reader.onload = (readerEvent) => {
      const img = new Image();

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo inicializar el procesador de imágenes.'));
          return;
        }

        // Fill background with white in case of transparent PNGs converted to JPEG
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);

        // Draw image resized
        ctx.drawImage(img, 0, 0, width, height);

        // Export as JPEG with optimal quality
        let compressedDataUrl = canvas.toDataURL('image/jpeg', quality);

        // Safety pass: if image is unexpectedly large (> 250KB base64), compress slightly more
        if (compressedDataUrl.length > 250000) {
          compressedDataUrl = canvas.toDataURL('image/jpeg', 0.65);
        }

        resolve(compressedDataUrl);
      };

      img.onerror = () => {
        reject(new Error('Error al cargar la imagen seleccionada.'));
      };

      img.src = readerEvent.target?.result as string;
    };

    reader.onerror = () => {
      reject(new Error('Error al leer el archivo desde el dispositivo.'));
    };

    reader.readAsDataURL(file);
  });
}
