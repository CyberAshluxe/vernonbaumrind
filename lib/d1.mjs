/** Server-only adapter for Cloudflare D1's HTTPS SQL endpoint. */
export const databaseConfigured=()=>Boolean(process.env.D1_ACCOUNT_ID && process.env.D1_DATABASE_ID && process.env.D1_API_TOKEN);
export function db(){
  if(!databaseConfigured())throw new Error("Database not configured");
  const account=process.env.D1_ACCOUNT_ID, database=process.env.D1_DATABASE_ID;
  if(!/^[a-f0-9-]+$/i.test(account)||!/^[a-f0-9-]+$/i.test(database))throw new Error("Invalid database configuration");
  const endpoint="https://api.cloudflare.com/client/v4/accounts/"+account+"/d1/database/"+database+"/query";
  function prepare(sql){
    const statement=params=>{
      const execute=async()=>{
        const response=await fetch(endpoint,{method:"POST",headers:{"Authorization":"Bearer "+process.env.D1_API_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({sql,params}),cache:"no-store",signal:AbortSignal.timeout(15000)});
        const json=await response.json();
        const result=json.result?.[0];
        if(!response.ok||json.success!==true||result?.success!==true)throw new Error("Database request failed");
        return result;
      };
      return {first:async()=>((await execute()).results||[])[0]??null,all:async()=>({results:(await execute()).results||[]}),run:execute};
    };
    return {bind:(...params)=>statement(params),...statement([])};
  }
  return {prepare};
}
