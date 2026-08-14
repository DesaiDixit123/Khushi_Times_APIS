const fs = require('fs').promises;
const path = require('path');
const fsSync = require('fs');

class LocalUploader {
    
    static getResolvedDir() {
        const defaultDir = path.join(__dirname, '../uploads');
        const envPath = process.env.UPLOADS_DIR || defaultDir;
        const localFallback = defaultDir;

        try {
            if (!fsSync.existsSync(envPath)) {
                fsSync.mkdirSync(envPath, { recursive: true });
            }
            fsSync.accessSync(envPath, fsSync.constants.W_OK);
            return envPath;
        } catch (error) {
            if (!fsSync.existsSync(localFallback)) {
                fsSync.mkdirSync(localFallback, { recursive: true });
            }
            return localFallback;
        }
    }

    
    static async saveFile(file, mimeType, fieldName) {
        try {
            if (!file) throw new Error("No file object provided.");

            const uploadDir = this.getResolvedDir();
            const rawBase = process.env.API_BASE_URL || process.env.APP_URI || 'http://localhost:3020';
            const apiBase = rawBase.endsWith('/uploads') ? rawBase : `${rawBase.replace(/\/$/, '')}/uploads`;

            const timestamp = Date.now();
            const extension = file.originalname ? path.extname(file.originalname) : '';
            const safeFieldName = (fieldName || 'file').replace(/\s+/g, '_').replace(/[^a-zA-Z0-9.\-_]/g, '');
            
            const filename = `${timestamp}-${safeFieldName}${extension}`;
            const absoluteFilePath = path.join(uploadDir, filename);

            if (file.buffer) {
                
                await fs.writeFile(absoluteFilePath, file.buffer);
            } else if (file.path) {
                
                
                
                let exists = fsSync.existsSync(file.path);
                if (!exists) {
                    console.warn(`⏳ [LocalUploader] File not found initially: ${file.path}. Retrying in 50ms...`);
                    await new Promise(resolve => setTimeout(resolve, 50));
                    exists = fsSync.existsSync(file.path);
                }

                if (!exists) {
                    throw new Error(`Source file missing at ${file.path}. Multer might have failed to write due to disk lag or permissions.`);
                }
                
                
                if (path.resolve(file.path) !== path.resolve(absoluteFilePath)) {
                    console.log(`🚚 [LocalUploader] Moving ${fieldName}: ${path.basename(file.path)} -> ${filename}`);
                    await fs.rename(file.path, absoluteFilePath);
                }
            } else {
                throw new Error("Invalid file object: Missing buffer or path.");
            }
            
            return {
                status: true,
                message: "File saved successfully",
                data: {
                    Key: filename,
                    Location: `${apiBase}/${filename}`
                }
            };
        } catch (error) {
            console.error("❌ [LocalUploader] Error:", error.message);
            throw new Error(error.message);
        }
    }

    static async deleteFile(fileUrlOrName) {
        try {
            if (!fileUrlOrName) return false;
            const filename = path.basename(fileUrlOrName);
            const uploadDir = this.getResolvedDir();
            const filePath = path.join(uploadDir, filename);
            if (fsSync.existsSync(filePath)) {
                await fs.unlink(filePath);
                return true;
            }
            return false;
        } catch (error) {
            console.error("❌ [LocalUploader] Error deleting file:", error.message);
            return false;
        }
    }
}

module.exports = LocalUploader;
