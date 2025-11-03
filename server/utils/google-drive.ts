import { google } from 'googleapis';
import { promises as fs } from 'fs';
import path from 'path';
import { log as logger } from './logger';

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-drive',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Google Drive not connected');
  }
  return accessToken;
}

export async function getUncachableGoogleDriveClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });

  return google.drive({ version: 'v3', auth: oauth2Client });
}

export async function getOrCreateBackupFolder(): Promise<string> {
  try {
    const drive = await getUncachableGoogleDriveClient();
    
    const folderName = 'GSA_Backups';
    
    const response = await drive.files.list({
      q: `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: 'files(id, name)',
      spaces: 'drive'
    });

    if (response.data.files && response.data.files.length > 0) {
      const folderId = response.data.files[0].id!;
      logger.info('Found existing backup folder', { folderId, folderName });
      return folderId;
    }

    const fileMetadata = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder'
    };

    const folder = await drive.files.create({
      requestBody: fileMetadata,
      fields: 'id'
    });

    const folderId = folder.data.id!;
    logger.info('Created new backup folder', { folderId, folderName });
    return folderId;
  } catch (error) {
    logger.error('Error getting/creating backup folder', { 
      error: error instanceof Error ? error.message : String(error) 
    });
    throw error;
  }
}

export async function uploadBackupToGoogleDrive(
  localFilePath: string,
  filename: string
): Promise<{ fileId: string; webViewLink: string }> {
  try {
    const drive = await getUncachableGoogleDriveClient();
    
    const folderId = await getOrCreateBackupFolder();
    
    const fileStats = await fs.stat(localFilePath);
    const fileSizeKB = Math.round(fileStats.size / 1024);
    
    logger.info('Uploading backup to Google Drive', { 
      filename, 
      sizeKB: fileSizeKB,
      folderId 
    });

    const fileMetadata = {
      name: filename,
      parents: [folderId]
    };

    const media = {
      mimeType: filename.endsWith('.json') ? 'application/json' : 'application/sql',
      body: await fs.readFile(localFilePath, 'utf8')
    };

    const response = await drive.files.create({
      requestBody: fileMetadata,
      media: media,
      fields: 'id, name, webViewLink, size'
    });

    const fileId = response.data.id!;
    const webViewLink = response.data.webViewLink || '';

    logger.info('Backup uploaded to Google Drive successfully', {
      filename,
      fileId,
      webViewLink,
      uploadedSize: response.data.size
    });

    return { fileId, webViewLink };
  } catch (error) {
    logger.error('Error uploading backup to Google Drive', {
      filename,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    throw error;
  }
}

export async function cleanOldBackupsFromDrive(keepCount: number = 30): Promise<void> {
  try {
    const drive = await getUncachableGoogleDriveClient();
    
    const folderId = await getOrCreateBackupFolder();
    
    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed=false`,
      fields: 'files(id, name, createdTime)',
      orderBy: 'createdTime desc',
      spaces: 'drive'
    });

    const files = response.data.files || [];
    
    if (files.length <= keepCount) {
      logger.info('No old backups to clean from Google Drive', { 
        total: files.length, 
        keepCount 
      });
      return;
    }

    const filesToDelete = files.slice(keepCount);
    
    logger.info(`Cleaning ${filesToDelete.length} old backups from Google Drive`);

    for (const file of filesToDelete) {
      await drive.files.delete({ fileId: file.id! });
      logger.info('Deleted old backup from Google Drive', { 
        filename: file.name,
        fileId: file.id 
      });
    }

    logger.info('Google Drive backup cleanup completed', {
      deleted: filesToDelete.length,
      remaining: keepCount
    });
  } catch (error) {
    logger.error('Error cleaning old backups from Google Drive', {
      error: error instanceof Error ? error.message : String(error)
    });
  }
}
