import { v2 as cloudinary } from 'cloudinary';
import { log } from './vite';
import { log as logger } from './utils/logger';

// Configuração da API do Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

/**
 * Faz upload de uma imagem base64 para o Cloudinary
 * @param base64Image - Imagem em formato base64
 * @param folder - Pasta no Cloudinary onde a imagem será armazenada
 * @returns URL da imagem no Cloudinary
 */
export async function uploadImage(base64Image: string, folder: string = 'orcamentos'): Promise<string> {
  try {
    // Verificar se a imagem já é uma URL do Cloudinary
    if (base64Image && base64Image.includes('cloudinary.com')) {
      logger.debug('[CLOUDINARY] Imagem já é uma URL do Cloudinary');
      return base64Image; // Retorna a URL existente
    }

    // Verificar se a imagem é um base64 válido
    if (!base64Image || !base64Image.startsWith('data:image')) {
      logger.warn('[CLOUDINARY] Formato de imagem inválido');
      throw new Error('Formato de imagem inválido');
    }

    logger.debug('[CLOUDINARY] Iniciando upload para o Cloudinary', { folder });
    
    // Upload para o Cloudinary
    const result = await cloudinary.uploader.upload(base64Image, {
      folder,
      resource_type: 'image',
      transformation: [
        { quality: 'auto' },
        { fetch_format: 'auto' }
      ]
    });

    logger.info('[CLOUDINARY] Imagem enviada com sucesso', { publicId: result.public_id, url: result.secure_url });
    
    log(`Imagem enviada com sucesso para o Cloudinary: ${result.public_id}`, 'cloudinary');
    return result.secure_url;
  } catch (error) {
    logger.error('[CLOUDINARY] Erro ao fazer upload da imagem', { error: error instanceof Error ? error.message : String(error), stack: error instanceof Error ? error.stack : undefined });
    log(`Erro ao fazer upload da imagem: ${error}`, 'cloudinary');
    throw new Error(`Erro ao fazer upload da imagem: ${error}`);
  }
}

/**
 * Exclui uma imagem do Cloudinary pelo seu URL
 * @param imageUrl - URL da imagem no Cloudinary
 */
export async function deleteImage(imageUrl: string): Promise<void> {
  try {
    if (!imageUrl || !imageUrl.includes('cloudinary.com')) {
      return; // Não é uma URL do Cloudinary, ignora
    }

    // Extrai o public_id da URL
    const publicId = extractPublicIdFromUrl(imageUrl);
    if (!publicId) return;

    await cloudinary.uploader.destroy(publicId);
    log(`Imagem excluída com sucesso do Cloudinary: ${publicId}`, 'cloudinary');
  } catch (error) {
    log(`Erro ao excluir imagem: ${error}`, 'cloudinary');
  }
}

/**
 * Extrai o public_id de uma URL do Cloudinary
 * @param url - URL da imagem no Cloudinary
 * @returns public_id da imagem
 */
function extractPublicIdFromUrl(url: string): string | null {
  try {
    const regex = /\/v\d+\/([^/]+\/.+?)(?:\.\w+)?$/;
    const match = url.match(regex);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}