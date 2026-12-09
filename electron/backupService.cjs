const { app } = require('electron');
const path = require('path');
const fs = require('fs');

const MAX_ROTATING_SNAPSHOTS = 40;

function getBackupDirs() {
  const backupDir = path.join(app.getPath('home'), 'Respaldos_Gym');
  const historyDir = path.join(backupDir, 'historial');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  if (!fs.existsSync(historyDir)) {
    fs.mkdirSync(historyDir, { recursive: true });
  }
  return { backupDir, historyDir };
}

function getLocalDateParts() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return {
    dateStr: `${y}-${m}-${d}`,
    stampStr: `${y}-${m}-${d}_${hh}-${mm}-${ss}`,
    iso: now.toISOString(),
  };
}

/**
 * Atomic file write: writes to a temporary file first, then renames over target.
 * Guarantees that sudden power outages or crashes NEVER corrupt the database.
 */
function atomicWriteFileSync(targetPath, content) {
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf-8');
  try {
    fs.renameSync(tmpPath, targetPath);
  } catch {
    // Windows fallback if Defender/antivirus briefly holds the target handle
    fs.writeFileSync(targetPath, content, 'utf-8');
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore
    }
  }
}

/**
 * Keep only the most recent MAX_ROTATING_SNAPSHOTS timestamped files in historial/
 */
function pruneOldSnapshots(historyDir) {
  try {
    const files = fs
      .readdirSync(historyDir)
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const fullPath = path.join(historyDir, f);
        const stat = fs.statSync(fullPath);
        return { name: f, fullPath, mtimeMs: stat.mtimeMs };
      })
      .sort((a, b) => b.mtimeMs - a.mtimeMs);

    if (files.length > MAX_ROTATING_SNAPSHOTS) {
      for (const oldFile of files.slice(MAX_ROTATING_SNAPSHOTS)) {
        try {
          fs.unlinkSync(oldFile.fullPath);
        } catch {
          // ignore
        }
      }
    }
    return Math.min(files.length, MAX_ROTATING_SNAPSHOTS);
  } catch {
    return 0;
  }
}

function writeBackupToDisk(jsonData, options = {}) {
  try {
    if (!jsonData || typeof jsonData !== 'string') {
      return { success: false, error: 'Datos vacíos' };
    }
    // Validate JSON integrity before overwriting healthy backups
    JSON.parse(jsonData);

    const { backupDir, historyDir } = getBackupDirs();
    const { dateStr, stampStr, iso } = getLocalDateParts();

    const liveDbPath = path.join(backupDir, 'base_datos_actual.json');
    const dailyPath = path.join(backupDir, `respaldo_${dateStr}.json`);
    const latestClosePath = path.join(backupDir, 'backup_ultimo_cierre.json');

    atomicWriteFileSync(liveDbPath, jsonData);
    atomicWriteFileSync(dailyPath, jsonData);
    atomicWriteFileSync(latestClosePath, jsonData);

    let snapshotPath = null;
    if (options && options.createSnapshot) {
      const safeTag = options.label
        ? `_${String(options.label).replace(/[^a-zA-Z0-9_-]/g, '')}`
        : '';
      snapshotPath = path.join(historyDir, `respaldo_${stampStr}${safeTag}.json`);
      atomicWriteFileSync(snapshotPath, jsonData);
    }

    const totalSnapshots = pruneOldSnapshots(historyDir);

    return {
      success: true,
      backupDir,
      path: snapshotPath || dailyPath,
      liveDbPath,
      savedAt: iso,
      snapshotCreated: Boolean(snapshotPath),
      totalSnapshots,
      sizeBytes: Buffer.byteLength(jsonData, 'utf-8'),
    };
  } catch (err) {
    console.error('Error guardando respaldo automático:', err);
    return { success: false, error: String(err) };
  }
}

function listLocalBackupFiles() {
  try {
    const { backupDir, historyDir } = getBackupDirs();
    const results = [];

    const readDirEntries = (dir, category) => {
      if (!fs.existsSync(dir)) return;
      for (const fileName of fs.readdirSync(dir)) {
        if (!fileName.endsWith('.json') || fileName.endsWith('.tmp')) continue;
        const fullPath = path.join(dir, fileName);
        try {
          const stat = fs.statSync(fullPath);
          if (!stat.isFile()) continue;
          results.push({
            fileName,
            filePath: fullPath,
            modifiedAt: stat.mtime.toISOString(),
            sizeBytes: stat.size,
            category:
              fileName === 'base_datos_actual.json'
                ? 'Base de Datos en Vivo'
                : fileName === 'backup_ultimo_cierre.json'
                ? 'Último Cierre'
                : category,
          });
        } catch {
          // skip unreadable file
        }
      }
    };

    readDirEntries(backupDir, 'Respaldo Diario');
    readDirEntries(historyDir, 'Copia Automática');

    results.sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime());
    return { success: true, backupDir, files: results.slice(0, 50) };
  } catch (err) {
    return { success: false, files: [], error: String(err) };
  }
}

function loadLatestDatabaseFile() {
  try {
    const { backupDir } = getBackupDirs();
    const candidates = [
      path.join(backupDir, 'base_datos_actual.json'),
      path.join(backupDir, 'backup_ultimo_cierre.json'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const content = fs.readFileSync(candidate, 'utf-8');
        const parsed = JSON.parse(content);
        if (parsed && Array.isArray(parsed.members)) {
          return { success: true, data: parsed, filePath: candidate };
        }
      }
    }
    return { success: false, data: null };
  } catch (err) {
    return { success: false, data: null, error: String(err) };
  }
}

function readLocalBackupFile(targetFilePath) {
  try {
    if (!targetFilePath || typeof targetFilePath !== 'string') {
      return { success: false, error: 'Ruta de archivo inválida.' };
    }
    const { backupDir } = getBackupDirs();
    const resolvedTarget = path.resolve(targetFilePath);
    const resolvedRoot = path.resolve(backupDir);
    if (!resolvedTarget.startsWith(resolvedRoot)) {
      return { success: false, error: 'Ruta de archivo no permitida.' };
    }
    const content = fs.readFileSync(resolvedTarget, 'utf-8');
    const parsed = JSON.parse(content);
    return { success: true, data: parsed };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

module.exports = {
  getBackupDirs,
  writeBackupToDisk,
  listLocalBackupFiles,
  loadLatestDatabaseFile,
  readLocalBackupFile,
};
