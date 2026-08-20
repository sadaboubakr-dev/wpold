const fs = require('fs');
let str = fs.readFileSync('server.ts', 'utf8');

const target = `let writeTimeout: NodeJS.Timeout | null = null;

// Helper to write database asynchronously and atomically to prevent corruption
function writeFullDB(state: MultiCompanyDB) {
  // Update the in-memory cache immediately so all subsequent reads are 100% up to date
  cachedDb = state;
  
  // Broadcast update to all connected SSE clients
  broadcastDbUpdate(state);

  const p = saveStateToJson(state).catch(err => {
    console.error('Failed to save state to database.json:', err);
  });
  pendingWrites.push(p);
}`;

const replacement = `let writeTimeout: NodeJS.Timeout | null = null;
let lastStateToSave: MultiCompanyDB | null = null;
let isWriting = false;

// Helper to write database asynchronously and atomically to prevent corruption
function writeFullDB(state: MultiCompanyDB) {
  // Update the in-memory cache immediately so all subsequent reads are 100% up to date
  cachedDb = state;
  
  // Broadcast update to all connected SSE clients
  broadcastDbUpdate(state);

  // Debounce logic for massive performance boost and fewer Supabase hits
  lastStateToSave = state;
  if (writeTimeout) {
    clearTimeout(writeTimeout);
  }
  
  writeTimeout = setTimeout(async () => {
    if (lastStateToSave && !isWriting) {
      isWriting = true;
      const stateToSave = lastStateToSave;
      lastStateToSave = null;
      try {
        await saveStateToJson(stateToSave);
      } catch (err) {
        console.error('Failed to save state:', err);
      } finally {
        isWriting = false;
        // If there were more writes queued while this one was saving
        if (lastStateToSave) {
          writeFullDB(lastStateToSave);
        }
      }
    }
  }, 2500); // Wait 2.5 seconds after last change before writing to Postgres/Disk
}`;

str = str.replace(target, replacement);
fs.writeFileSync('server.ts', str);
console.log('Fixed writeFullDB debouncing');
