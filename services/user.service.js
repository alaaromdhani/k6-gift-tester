import {BlockchainTransactionService} from './blockchainTransaction.service.js'
import { UtilsService } from './utils.service.js';
import { check } from 'k6';
import http from 'k6/http';
export class UserService{
    static  createUser(userData,base_url,access_token)  {
        // ── STEP 4: Create a user and assign to member ──────────────────────────────
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('STEP 4: Creating user and assigning to member...');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        const userRes = http.post(
            `${base_url}/users/create`,
            JSON.stringify(userData),
            UtilsService.jsonHeaders(access_token)
        );

        const userOk = check(userRes, {
            'user: status 200 or 201': (r) => r.status === 200 || r.status === 201,
            'user: has blockchain_tx': (r) => JSON.parse(r.body).blockchain_tx !== undefined,
            'user: member_linked is true': (r) => JSON.parse(r.body).member_linked === true,
        });

        if (!userOk) {
            console.log(`❌ User creation failed: ${userRes.status} → ${userRes.body}`);
            return;
        }

        const userBody = JSON.parse(userRes.body);
        console.log(`✅ User created:`);
        console.log(`   User ID     : ${userBody.user_id}`);
        console.log(`   Member GIC  : ${userBody.member_gic}`);
        console.log(`   TX Hash     : ${userBody.blockchain_tx}`);
        console.log(`   Linked      : ${userBody.member_linked}`);


        // ── STEP 5: Poll until user tx is confirmed ─────────────────────────────────
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('STEP 5: Waiting for user tx confirmation...');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        const userTxConfirmed = BlockchainTransactionService.pollUntilConfirmed(userBody.blockchain_tx,base_url, access_token);

        if (!userTxConfirmed) {
            console.log('❌ User transaction not confirmed.');
            return;
        }

        else{
            return {
                user_id:userData.user_id,
                client_id:userBody.access_token,
                client_secret:userBody.secret_token
            }
        }

    }      
    static  generateUserId(){
        return `USR-K6-TEST-${Date.now()}-${Math.floor(Math.random()*10)}`
    }



}