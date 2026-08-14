const multer = require("multer");
const path = require("path");
const fs = require("fs");
const LocalUploader = require("./localUploader");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, LocalUploader.getResolvedDir());
    },
    filename: (req, file, cb) => {
        const timestamp = Date.now();
        const fieldname = file.fieldname || 'file';
        const extension = path.extname(file.originalname);
        
        
        cb(null, `${timestamp}-${fieldname}${extension}`);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        "image/jpeg", "image/png", "image/jpg", "image/webp",
        "application/pdf",
        "video/mp4", "video/quicktime", "video/mpeg",
        "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/m4a", "audio/x-m4a", "audio/mp4", "audio/aac", "audio/ogg", "audio/opus", "audio/webm",
        "application/octet-stream"
    ];

    const allowedExtensions = [
        ".jpg", ".jpeg", ".png", ".webp", ".pdf", ".mp4", ".mov",
        ".mp3", ".m4a", ".wav", ".aac", ".ogg", ".opus", ".mpeg"
    ];

    const fileExt = path.extname(file.originalname || "").toLowerCase();

    if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(fileExt)) {
        if (file.mimetype === "application/octet-stream") {
            if ([".jpg", ".jpeg"].includes(fileExt)) file.mimetype = "image/jpeg";
            else if (fileExt === ".png") file.mimetype = "image/png";
            else if (fileExt === ".webp") file.mimetype = "image/webp";
            else if (fileExt === ".pdf") file.mimetype = "application/pdf";
            else if (fileExt === ".mp4") file.mimetype = "video/mp4";
            else if (fileExt === ".mov") file.mimetype = "video/quicktime";
            else if ([".mp3", ".m4a", ".wav", ".aac", ".ogg", ".opus", ".mpeg"].includes(fileExt)) file.mimetype = "audio/mpeg";
        }
        cb(null, true);
    } else {
        cb(new Error("Invalid file type. Only Images, Audio (MP3, M4A, WAV, AAC, OGG), PDFs, and Videos (MP4, MOV) are allowed."), false);
    }
};

const diskUpload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 1000 * 1024 * 1024 } 
});


const memoryUpload = multer({
    storage: multer.memoryStorage(),
    fileFilter: fileFilter,
    limits: { fileSize: 1000 * 1024 * 1024 }
});

module.exports = { diskUpload, memoryUpload };