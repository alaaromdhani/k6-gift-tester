export class UtilsService{
    static  jsonHeaders(token){
        return {headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          }}
    }



    
}