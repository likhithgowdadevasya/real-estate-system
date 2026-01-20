const { backupDatabase, restoreDatabase } = require('../utils/dbUtils');
    const fs = require('fs/promises'); // For listing files

    // Helper to list available backup files (only .sql files)
    const listBackupFiles = async () => {
        const BACKUP_DIR = 'temp_db_backups';
        try {
            const files = await fs.readdir(BACKUP_DIR);
            return files.filter(f => f.endsWith('.sql')).sort().reverse(); // Show newest first
        } catch (e) {
            if (e.code === 'ENOENT') {
                return []; // Directory not found
            }
            console.error("Error reading backup directory:", e);
            return [];
        }
    };

    exports.handleBackup = async (req, res) => {
        try {
            const result = await backupDatabase();
            res.json(result);
        } catch (error) {
            res.status(500).json({ error });
        }
    };

    exports.handleRestore = async (req, res) => {
        const { filename } = req.body;
        if (!filename) {
            return res.status(400).json({ error: "Missing backup filename." });
        }
        try {
            const result = await restoreDatabase(filename);
            res.json(result);
        } catch (error) {
            res.status(500).json({ error });
        }
    };

    exports.listBackups = async (req, res) => {
        try {
            const files = await listBackupFiles();
            res.json(files);
        } catch (error) {
            res.status(500).json({ error: "Could not list files." });
        }
    };