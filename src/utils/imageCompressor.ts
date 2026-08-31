/**
 * Utilidad para comprimir y redimensionar imágenes en el navegador antes de subirlas.
 * Reduce fotos pesadas de 5-10 MB a ~60-120 KB manteniendo una excelente calidad visual.
 */
export async function compressImage(
  file: File,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.75
): Promise<{ compressedFile: File; base64: string }> {
  return new Promise((resolve, reject) => {
    // Si no es imagen, retornar error
    if (!file.type.startsWith('image/')) {
      return reject(new Error('El archivo seleccionado no es una imagen válida.'));
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calcular nuevas dimensiones respetando la relación de aspecto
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
          return reject(new Error('No se pudo inicializar el contexto del lienzo de imagen.'));
        }

        // Suavizado de imagen de alta calidad
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Generar versión Base64 optimizada
        const base64 = canvas.toDataURL('image/jpeg', quality);

        // Generar versión File optimizada
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              return reject(new Error('Error al comprimir la imagen.'));
            }
            const sanitizedName = file.name.replace(/\.[^/.]+$/, '.jpg');
            const compressedFile = new File([blob], sanitizedName, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });

            resolve({ compressedFile, base64 });
          },
          'image/jpeg',
          quality
        );
      };

      img.onerror = (err) => reject(err);
    };

    reader.onerror = (err) => reject(err);
  });
}
