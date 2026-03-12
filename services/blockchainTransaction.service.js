const POLL_INTERVAL_MS = 2000;   // check every 2 seconds
const POLL_TIMEOUT_MS  = 120000; // give up after 2 minutes

import { check,sleep } from 'k6';
import http from 'k6/http';
export class BlockchainTransactionService{
          static    pollUntilConfirmed(txHash,base_url, accessToken) {
              const headers = {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              };
              const startTime = Date.now();
              let lastStatus = '';
            
              console.log(`\n⏳ Polling transaction: ${txHash}`);
            
              while (Date.now() - startTime < POLL_TIMEOUT_MS) {
                const res = http.get(
                  `${base_url}/blockchain-transactions/${txHash}`,
                  { headers }
                );
            
                if (res.status !== 200) {
                  console.log(`  ⚠️  Poll request failed with HTTP ${res.status}`);
                  sleep(POLL_INTERVAL_MS / 1000);
                  continue;
                }
            
                const body = JSON.parse(res.body);
                const status = body.status;
                const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
            
                // only log when status changes to avoid noise
                if (status !== lastStatus) {
                  console.log(`  [${elapsed}s] Status changed: ${lastStatus || 'STARTING'} → ${status}`);
                  lastStatus = status;
                }
            
                if (status === 'SUCCESS') {
                  console.log(`  ✅ Confirmed in block ${body.block_number} after ${elapsed}s`);
                  return body;
                }
            
                if (status === 'FAILED' || status === 'DROPPED') {
                  console.log(`  ❌ Transaction ${status} after ${elapsed}s`);
                  return null;
                }
            
                // still PENDING or MINED - keep polling
                sleep(POLL_INTERVAL_MS / 1000);
              }
            
              console.log(`  ⏰ Polling timed out after ${POLL_TIMEOUT_MS / 1000}s`);
              return null;
            }


}