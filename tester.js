import http from 'k6/http';
import { sleep, check } from 'k6';
import {Authenticator} from './auth/authenticate.js'
import {MemberService} from './services/member.service.js'
import {UserService} from './services/user.service.js'
// ─── CONFIG ───────────────────────────────────────────────────────────────────
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const CLIENT_ID = __ENV.CLIENT_ID || 'CLIENT_393930581';
const CLIENT_SECRET = __ENV.CLIENT_SECRET || 'becb0001f7a8e560688b3ad7ded9bc7c';
const SUPER_ADMIN_USER_ID = __ENV.SUPER_ADMIN_USER_ID || 'SUPER_ADMIN_USER_ID';
// polling config
const POLL_INTERVAL_MS = 2000;   // check every 2 seconds
const POLL_TIMEOUT_MS  = 120000; // give up after 2 minutes
const users ={


}
// ─── OPTIONS ──────────────────────────────────────────────────────────────────
export const options = {
  vus: 1,
  iterations: 1,
  thresholds: {
    http_req_failed: ['rate<0.01'],
  },
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────

/**
 * Poll /blockchain-transactions/:tx_hash until status is SUCCESS or timeout
 * Shows real-time status updates in console
 */
function pollUntilConfirmed(txHash, accessToken) {
  const headers = {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  const startTime = Date.now();
  let lastStatus = '';

  console.log(`\n⏳ Polling transaction: ${txHash}`);

  while (Date.now() - startTime < POLL_TIMEOUT_MS) {
    const res = http.get(
      `${BASE_URL}/blockchain-transactions/${txHash}`,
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

function jsonHeaders(token) {
  return {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
  };
}
function authenticate(user_id){
    if(!users[user_id]){
        const {access_token,refresh_token} =  Authenticator.getAuthToken(user_id,CLIENT_ID,CLIENT_SECRET,BASE_URL)
        users[user_id] = {
            access_token,
            refresh_token
        }
    }
    else{
        const {access_token,refresh_token} = Authenticator.checkConnectedUser(user_id,users[user_id].access_token,users[user_id].refresh_token,BASE_URL)
        users[user_id] = {access_token,refresh_token}
    }
}
function generateMemberData(roles,entity_type){
    return {
        member_gic: MemberService.generateMemberGic(),
        entity_type:entity_type,
        compliance_level: 'enhanced',
        roles: roles,
      }

}
function generateUserData(member_gic){
    return {
        offchain_user_id: UserService.generateUserId(),
        member_gic: member_gic,
    }

}
// ─── MAIN FLOW ────────────────────────────────────────────────────────────────
export default  function () {

  // ── STEP 1: Authenticate as super admin ────────────────────────────────────
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('STEP 1: Authenticating as super admin...');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  authenticate(SUPER_ADMIN_USER_ID)
   const memberData = generateMemberData([
    "ROLE_REFINER",
    "ROLE_MINTER"
  ],'company') 
  const {member_gic} = MemberService.createMember(memberData,BASE_URL,users[SUPER_ADMIN_USER_ID].access_token)
  console.log('the new member gic is ',member_gic)
  //const {} = UserSer

  authenticate(SUPER_ADMIN_USER_ID)

  // ── STEP 4: Create a user and assign to member ──────────────────────────────
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('STEP 4: Creating user and assigning to member...');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

 
  const userData = UserService.createUser(generateUserData(member_gic),BASE_URL,users[SUPER_ADMIN_USER_ID].access_token)
  if(userData){
    const {
        user_id,
        client_id,
        client_secret
    } = userData
    
    
  
    // ── SUMMARY ─────────────────────────────────────────────────────────────────
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ FULL FLOW COMPLETED SUCCESSFULLY');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
   
  }
 
}