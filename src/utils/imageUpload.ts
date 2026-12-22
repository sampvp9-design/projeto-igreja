/**
 * Utilitário profissional de upload e compressão de fotos no cliente
 * Otimizado para celulares (Android/iOS) e desktop, garantindo fotos nítidas
 * com tamanho ultra-leve (< 150KB) prontas para Firestore e carregamento instantâneo.
 */

export interface ProcessImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 to 1.0
  maxSizeKb?: number; // Target maximum base64/encoded size in KB
  squareCrop?: boolean;
  targetMime?: 'image/webp' | 'image/jpeg';
}

export interface ProcessedImageResult {
  dataUrl: string;
  sizeKb: number;
  width: number;
  height: number;
  fileName: string;
  originalSizeKb: number;
}

function estimateBase64Kb(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Part = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = base64Part.endsWith('==') ? 2 : base64Part.endsWith('=') ? 1 : 0;
  const bytes = Math.max(0, Math.floor((base64Part.length * 3) / 4) - padding);
  return Math.max(1, Math.round(bytes / 1024));
}

function renderToDataUrl(
  img: HTMLImageElement,
  srcX: number,
  srcY: number,
  srcWidth: number,
  srcHeight: number,
  destWidth: number,
  destHeight: number,
  mime: 'image/webp' | 'image/jpeg',
  quality: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(destWidth));
  canvas.height = Math.max(1, Math.round(destHeight));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Falha ao inicializar o processador gráfico do navegador.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(img, srcX, srcY, srcWidth, srcHeight, 0, 0, canvas.width, canvas.height);

  try {
    return canvas.toDataURL(mime, quality);
  } catch {
    return canvas.toDataURL('image/jpeg', quality);
  }
}

/**
 * Redimensiona e comprime uma foto vinda do celular (câmera ou galeria)
 */
export async function processImageFile(
  file: File,
  options: ProcessImageOptions = {}
): Promise<ProcessedImageResult> {
  const {
    maxWidth = 960,
    maxHeight = 960,
    quality = 0.82,
    maxSizeKb = 100,
    squareCrop = false,
    targetMime = 'image/jpeg'
  } = options;

  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));

  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      return reject(new Error('O arquivo selecionado não é uma imagem válida.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler a foto do celular/dispositivo.'));
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível carregar a imagem. Formato não suportado.'));
      img.onload = () => {
        try {
          let srcX = 0;
          let srcY = 0;
          let srcWidth = img.width;
          let srcHeight = img.height;

          if (squareCrop) {
            const minDim = Math.min(srcWidth, srcHeight);
            srcX = (srcWidth - minDim) / 2;
            srcY = (srcHeight - minDim) / 2;
            srcWidth = minDim;
            srcHeight = minDim;
          }

          let destWidth = srcWidth;
          let destHeight = srcHeight;

          if (destWidth > maxWidth) {
            destHeight = Math.round((destHeight * maxWidth) / destWidth);
            destWidth = maxWidth;
          }

          if (destHeight > maxHeight) {
            destWidth = Math.round((destWidth * maxHeight) / destHeight);
            destHeight = maxHeight;
          }

          const qualitySteps = [quality, 0.72, 0.62, 0.52, 0.42].filter(
            (q, i, arr) => q <= quality && arr.indexOf(q) === i
          );

          let finalDataUrl = '';
          let finalKb = Infinity;
          let finalW = destWidth;
          let finalH = destHeight;

          for (let scaleAttempt = 0; scaleAttempt < 3; scaleAttempt++) {
            const scaleFactor = scaleAttempt === 0 ? 1 : scaleAttempt === 1 ? 0.8 : 0.64;
            const w = Math.max(160, Math.round(destWidth * scaleFactor));
            const h = Math.max(120, Math.round(destHeight * scaleFactor));

            for (const q of qualitySteps) {
              const candidate = renderToDataUrl(img, srcX, srcY, srcWidth, srcHeight, w, h, targetMime, q);
              const kb = estimateBase64Kb(candidate);
              finalDataUrl = candidate;
              finalKb = kb;
              finalW = w;
              finalH = h;
              if (kb <= maxSizeKb) {
                break;
              }
            }
            if (finalKb <= maxSizeKb) {
              break;
            }
          }

          resolve({
            dataUrl: finalDataUrl,
            sizeKb: finalKb,
            width: finalW,
            height: finalH,
            fileName: file.name,
            originalSizeKb
          });
        } catch (err: any) {
          reject(new Error(err?.message || 'Erro ao comprimir imagem.'));
        }
      };

      img.src = readerEvent.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Formata bytes legíveis (ex: 45 KB, 1.2 MB)
 */
export function formatFileSize(kb: number): string {
  if (kb < 1024) {
    return `${kb} KB`;
  }
  return `${(kb / 1024).toFixed(1)} MB`;
}
