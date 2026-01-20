const { exec } = require('child_process');
const fs = require('fs'); 
require('dotenv').config();

// WARNING: Replace 'your_backup_folder' with a real path on your system
const BACKUP_DIR = 'temp_db_backups'; 

// Use 127.0.0.1 instead of localhost to force TCP connection (most stable method)
const DB_HOST = 'localhost'; 

const DB_NAME = process.env.DB_DATABASE;
const DB_USER = process.env.DB_USER;
// Use || '' to ensure DB_PASS is never undefined
const DB_PASS = process.env.DB_PASSWORD || ''; 

// Helper to safely construct the password argument
const getPasswordArg = (password) => {
    // 🎯 FIX: If the password is empty (common for root), omit the -p argument.
    // If password exists, return -p'password' enclosed in single quotes for security.
    return password ? `-p'${password}'` : ''; 
};

// Helper to ensure the backup directory exists synchronously
const ensureDirectoryExists = (dir) => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
};

// --- Backup Function ---
exports.backupDatabase = () => {
    ensureDirectoryExists(BACKUP_DIR);
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = `${DB_NAME}_${timestamp}.sql`;

    const passwordArg = getPasswordArg(DB_PASS);

    // Final Command structure
    const command = `mysqldump -h ${DB_HOST} -u ${DB_USER} ${passwordArg} ${DB_NAME} > ${BACKUP_DIR}/${backupFile}`;

    return new Promise((resolve, reject) => {
        exec(command, (error, stdout, stderr) => {
            if (error) {
                console.error(`Backup Command Failure: ${error.message}`);
                // If there's an error, the file will be empty. Return the error message to the admin page.
                return reject({ message: `Backup failed: ${stderr || error.message}` });
            }
            if (stderr) {
                console.warn(`Backup Warnings: ${stderr}`);
            }
            
            // Check if the file was created and contains data (non-empty)
            const filePath = `${BACKUP_DIR}/${backupFile}`;
            // Use statSync to ensure the file is written before checking size
            const fileStats = fs.statSync(filePath);
            
            if (fileStats.size === 0) {
                 // This error means Authentication/Connection failed, causing zero output.
                 return reject({ message: `Backup failed. File created but is empty. (Check password/database existence)` });
            }

            resolve({ 
                message: `Database backed up successfully. File: ${backupFile}`,
                filePath: filePath
            });
        });
    });
};

// --- Restore Function ---
exports.restoreDatabase = (backupFile) => {
    const passwordArg = getPasswordArg(DB_PASS);
    
    const restoreCommand = `mysql -h ${DB_HOST} -u ${DB_USER} ${passwordArg} ${DB_NAME} < ${BACKUP_DIR}/${backupFile}`;

    return new Promise((resolve, reject) => {
        exec(restoreCommand, (error, stdout, stderr) => {
            if (error) {
                console.error(`Restore Command Failure: ${error.message}`);
                return reject({ message: `Restore failed: ${stderr || error.message}` });
            }
            resolve({ 
                message: `Database restored successfully from ${backupFile}` 
            });
        });
    });
};