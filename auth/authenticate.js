import { check } from 'k6';
import http from 'k6/http';
import { UtilsService } from '../services/utils.service.js';
export class Authenticator{
    static  getAuthToken(user_id,client_id,client_secret,base_url){
        console.log(JSON.stringify({
            client_id: client_id,
            client_secret: client_secret,
            grant_type: 'client_credentials',
          }))
        const authRes = http.post(
            `${base_url}/auth/token`,
            JSON.stringify({
              client_id: client_id,
              client_secret: client_secret,
              grant_type: 'client_credentials',
            }),
            {
                headers:{
                    'Content-Type': 'application/json',
                }
            }
          );
        
          const authOk = check(authRes, {
            'auth: status 200': (r) => r.status === 200,
            'auth: has access_token': (r) => JSON.parse(r.body).access_token !== undefined,
          });
        
          if (!authOk) {
            console.log(`❌ Auth failed: ${authRes.status} → ${authRes.body}`);
            return;
          }
          /*
            response be like 
            {
                "success": true,
                "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoidXNlcl90ZXN0Xzc4OTQ2NTQiLCJzY29wZXMiOlsiUk9MRV9SRUZJTkVSIiwiUk9MRV9NSU5URVIiLCJST0xFX0NVU1RPRElBTiIsIlJPTEVfVkFVTFQiLCJST0xFX0xTUCIsIlJPTEVfQVVESVRPUiIsIlJPTEVfR01PIiwiUk9MRV9UUkFERVIiXSwiaWF0IjoxNzczMjQyODk3LCJleHAiOjE3NzMyNDY0OTd9.c-JlG44t-WZe9AAFQrEjV0sc0qxcBIv3PIzOexsLrUA",
                "token_type": "Bearer",
                "expires_in": 3600,
                "refresh_token": "7+d++cGtLMztdJv5zj0GENNKe7WuPikhouIS2Gn1N7Q=",
                "issued_at": "2026-03-11T15:28:17.706Z",
                "token_id": "TOKEN-1-2026-1",
                "client_type": "ADMIN"
                }
          
          */
          const { access_token,refresh_token } = JSON.parse(authRes.body);
          return {access_token,refresh_token}
    }
    static checkConnectedUser(user_id,access_token,old_refresh_token,base_url){
        const authRes = http.get(
            `${base_url}/auth/token`,
            UtilsService.jsonHeaders(access_token)
        );
        if (authRes.status==401) {
            const data = this.refresh_token(user_id,old_refresh_token,base_url)
            if(data.access_token) {
                access_token = data.access_token
            }  
            if(data.refresh_token){
                old_refresh_token = data.refresh_token
            }
        }
        return {
            access_token:access_token,
            refresh_token:old_refresh_token
        }

    }
    static  refresh_token(user_id,old_refresh_token,base_url){
        const authRes = http.post(
            `${base_url}/auth/refresh`,
            JSON.stringify({
                refresh_token: old_refresh_token,
            }),
            {
                headers:{
                    'Content-Type': 'application/json',
                }
            }
          ); 
          const authOk = check(authRes, {
            'auth: status 200': (r) => r.status === 200,
            'auth: has access_token': (r) => JSON.parse(r.body).access_token !== undefined,
          });
          if (!authOk) {
            console.log(`❌ Auth failed: ${authRes.status} → ${authRes.body}`);
            return;
          }
            /*
            response be like 

            {
                "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkbWluIiwiaWF0IjoxNTE2MjM5MDIyfQ...",
                "token_type": "Bearer",
                "expires_in": 3600,
                "refresh_token": "def50200641f7d8b9c1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7...",
                "issued_at": "2025-11-28T11:00:00Z",
                "previous_token_revoked": true
                }
          */ 
                const { access_token,refresh_token } = JSON.parse(authRes.body);
                return {access_token,refresh_token}
    }


}
