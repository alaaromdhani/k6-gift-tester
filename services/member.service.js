import {BlockchainTransactionService} from './blockchainTransaction.service.js'
import {UtilsService} from './utils.service.js'
import { check } from 'k6';
import http from 'k6/http';
export class MemberService{
    static  createMember(memberData,base_url,access_token)  {
        const memberRes = http.post(
          `${base_url}/members/create`,
          JSON.stringify(memberData),
          UtilsService.jsonHeaders(access_token)
        );
      
        const memberOk = check(memberRes, {
          'member: status 200 or 201': (r) => r.status === 200 || r.status === 201,
          'member: has blockchain_tx': (r) => JSON.parse(r.body).blockchain_tx !== undefined,
        });
      
        if (!memberOk) {
          console.log(`❌ Member creation failed: ${memberRes.status} → ${memberRes.body}`);
          return;
        }
      
        const memberBody = JSON.parse(memberRes.body);
        console.log(`✅ Member created:`);
        console.log(`   GIC         : ${memberBody.member_gic}`);
        console.log(`   TX Hash     : ${memberBody.blockchain_tx}`);
        console.log(`   Member Hash : ${memberBody.member_hash}`);
      
      
        // ── STEP 3: Poll until member tx is confirmed ───────────────────────────────
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('STEP 3: Waiting for member tx confirmation...');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
        const memberTxConfirmed = BlockchainTransactionService.pollUntilConfirmed(memberBody.blockchain_tx,base_url, access_token);
      
        if (!memberTxConfirmed) {
          console.log('❌ Member transaction not confirmed, stopping.');
          return;
        }
        else{
            return {
                member_gic:memberData.member_gic
            }
        }      

    }      
    static  generateMemberGic(){
            return `GIC-K6-TEST-${Date.now()}-${Math.floor(Math.random()*10)}`
    }


}