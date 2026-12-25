import {createHmac,randomBytes,timingSafeEqual,createHash} from "node:crypto";
const cookieName="vernon_admin";
const digest=v=>createHash("sha256").update(String(v)).digest();
export const authConfigured=()=>Boolean(process.env.ADMIN_PASSWORD?.length>=12&&process.env.ADMIN_SESSION_SECRET?.length>=32);
export const equalPassword=provided=>authConfigured()&&typeof provided==="string"&&provided.length<=512&&timingSafeEqual(digest(provided),digest(process.env.ADMIN_PASSWORD));
const signature=payload=>createHmac("sha256",process.env.ADMIN_SESSION_SECRET).update(payload+"."+digest(process.env.ADMIN_PASSWORD).toString("hex")).digest("base64url");
export function newSession(now=Date.now()){
  if(!authConfigured())throw new Error("Admin access is not configured");
  const payload=(now+8*60*60*1000)+"."+randomBytes(24).toString("base64url");
  return payload+"."+signature(payload);
}
export function validateSession(value,now=Date.now()){
  if(!authConfigured()||typeof value!=="string"||value.length>200)return false;
  const parts=value.split(".");
  if(parts.length!==3||!/^\d+$/.test(parts[0])||!/^[A-Za-z0-9_-]+$/.test(parts[1])||!/^[A-Za-z0-9_-]+$/.test(parts[2]))return false;
  const expiry=Number(parts[0]);
  if(!Number.isSafeInteger(expiry)||expiry<=now||expiry>now+8*60*60*1000)return false;
  return timingSafeEqual(digest(parts[2]),digest(signature(parts[0]+"."+parts[1])));
}
export function owner(req){
  const value=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(cookieName+"="))?.slice(cookieName.length+1);
  return validateSession(value);
}
export function sessionCookie(req,value,maxAge=28800){
  const secure=process.env.NODE_ENV==="production"||new URL(req.url).protocol==="https:";
  return cookieName+"="+value+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+maxAge+(secure?"; Secure":"");
}
