const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf-8');

const str = `    }
    
    status.supabaseApi.pingMs = Date.now() - startApiTime;
    status.supabaseApi.connected = true;
  } catch (apiErr: any) {`;

const newStr = `    }
    
    const allFailed = Object.values(status.supabaseApi.tableCounts).every(v => v === -1);
    if (allFailed) {
      status.supabaseApi.connected = false;
      status.supabaseApi.error = "Connection Pooler error: tenant/user not found or connection timeout.";
    } else {
      status.supabaseApi.connected = true;
    }
    status.supabaseApi.pingMs = Date.now() - startApiTime;
  } catch (apiErr: any) {`;

code = code.replace(str, newStr);
fs.writeFileSync('server.ts', code);
