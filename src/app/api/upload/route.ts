import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const filename = searchParams.get('filename') || `image_${Date.now()}.jpg`;

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No se envió ningún archivo' }, { status: 400 });
    }

    // Verificar si el token de Vercel Blob está configurado en las variables de entorno
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`products/${filename}`, file, {
        access: 'public',
      });

      return NextResponse.json({
        url: blob.url,
        pathname: blob.pathname,
        contentType: blob.contentType,
      });
    }

    // Fallback para desarrollo local si aún no se ha vinculado el token de Vercel Blob
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Data = `data:${file.type || 'image/jpeg'};base64,${buffer.toString('base64')}`;

    return NextResponse.json({
      url: base64Data,
      pathname: `local/${filename}`,
      contentType: file.type,
      isLocalFallback: true,
    });
  } catch (error: any) {
    console.error('Error en API de subida a Vercel Blob:', error);
    return NextResponse.json(
      { error: error.message || 'Error al procesar la subida del archivo' },
      { status: 500 }
    );
  }
}
