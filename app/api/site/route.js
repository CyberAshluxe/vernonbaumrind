import {db,databaseConfigured} from "../../../lib/d1.mjs";
import {authConfigured,equalPassword,newSession,owner,sessionCookie} from "../../../lib/admin-session.mjs";
export const runtime = "nodejs";
import {initialContent,guideFields,upgradeContent} from "../../data";
export const dynamic = "force-dynamic";
const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const trim=(v,max=300)=>typeof v==="string"?v.trim().slice(0,max):"";
const emailOK=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=254;
const safeUrl=v=>typeof v==="string"&&(v.startsWith("https://")||(/^\/images\/[a-zA-Z0-9._-]+$/.test(v)));
async function content(){
  if(!databaseConfigured())return initialContent;
  const row=await db().prepare("SELECT value FROM settings WHERE key = 'content'").first();
  return row?upgradeContent(JSON.parse(row.value)):initialContent;
}
const parseRecord=r=>({id:r.id,kind:r.kind,status:r.status,createdAt:r.created_at,...JSON.parse(r.data),email:r.email});

function cleanContent(c){
  if(!c||typeof c!=="object")throw Error("Invalid content");
  const result={};
  for(const k of ["name","title","headline","intro","bioHeading","biography","journey","quote","quoteCredit","newsletterTitle","newsletterText","contactText","contactEmail","welcomeHeading","welcomeMessage",...guideFields])result[k]=trim(c[k],k==="biography"||k==="journey"||k==="welcomeMessage"||guideFields.includes(k)?5000:1000);
  if(!result.name||!result.headline||!emailOK(result.contactEmail))throw Error("Please enter the author name, headline and valid contact email.");
  result.displaySamples=c.displaySamples===true;
  if(!Array.isArray(c.books)||c.books.length>60)throw Error("Invalid books list");
  result.books=c.books.map(b=>{
    const item={id:trim(b.id,80)||crypto.randomUUID(),title:trim(b.title,160),subtitle:trim(b.subtitle,350),year:trim(b.year,10),genre:trim(b.genre,120),description:trim(b.description,1000),details:trim(b.details,5000),image:trim(b.image,1500),buy:trim(b.buy,1500),reviewUrl:trim(b.reviewUrl,1500),isbn:trim(b.isbn,50),formats:trim(b.formats,200),wrap:b.wrap===true,featured:b.featured===true};
    if(!item.title||!safeUrl(item.image)||!safeUrl(item.buy)||(item.reviewUrl&&!safeUrl(item.reviewUrl)))throw Error("Each book needs a title, a valid HTTPS or local cover image, and purchase link.");
    return item;
  });
  result.samples=(Array.isArray(c.samples)?c.samples:[]).slice(0,25).map(s=>({id:trim(s.id,80)||crypto.randomUUID(),name:trim(s.name,100),initials:trim(s.initials,4),book:trim(s.book,160),text:trim(s.text,1000)}));
  result.achievements=(Array.isArray(c.achievements)?c.achievements:[]).slice(0,35).map(a=>({id:trim(a.id,80)||crypto.randomUUID(),icon:["book","award","light","mic"].includes(a.icon)?a.icon:"award",title:trim(a.title,160),text:trim(a.text,500),url:safeUrl(a.url)?a.url:""}));
  return result;
}
export async function GET(req){
  const params=new URL(req.url).searchParams;
  try{
    if(params.get("admin")==="1"){
      if(!databaseConfigured()||!authConfigured())return reply({error:"Admin access is not configured. Set the database and admin environment variables in Vercel."},503);
      if(!owner(req))return reply({error:"Enter your administrator password."},401);
      const all=await db().prepare("SELECT * FROM records WHERE kind IN ('subscriber','contact','review') ORDER BY created_at DESC LIMIT 1000").all();
      return reply({content:await content(),records:all.results.map(parseRecord)});
    }
    const {samples,displaySamples,...publicContent}=await content();
    return reply({content:publicContent,storageUnavailable:!databaseConfigured()});
  }catch(e){if(params.get("admin")==="1")return reply({error:"Database is temporarily unavailable."},503);const {samples,displaySamples,...publicContent}=initialContent;return reply({content:publicContent,storageUnavailable:true});}
}
export async function POST(req){
  const origin=req.headers.get("origin"), host=req.headers.get("host")||new URL(req.url).host;
  if(origin){try{if(new URL(origin).host!==host)return reply({error:"Request origin not allowed."},403)}catch{return reply({error:"Invalid origin."},403)}}
  const type=req.headers.get("content-type")||"";
  if(!type.includes("application/json"))return reply({error:"Use JSON form data."},415);
  try{
    const raw=await req.text();if(raw.length>100000)return reply({error:"Request too large."},413);
    const b=JSON.parse(raw),action=b.action;
    if(action==="logout"){const res=reply({ok:true});res.headers.append("Set-Cookie",sessionCookie(req,"",0));return res;}
    if(action==="login"){
      if(!databaseConfigured()||!authConfigured())return reply({error:"Admin access is not configured."},503);
      const D=db(),now=Date.now();
      const n=await D.prepare("SELECT COUNT(*) AS n FROM records WHERE kind='admin-attempt' AND created_at>?").bind(now-900000).first();
      if(Number(n?.n)>=5)return reply({error:"Too many unsuccessful attempts. Please wait 15 minutes."},429);
      if(!equalPassword(b.password)){
        await D.prepare("INSERT INTO records (id,kind,email,data,status,created_at) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),"admin-attempt","","{}","failed",now).run();
        return reply({error:"Incorrect password."},401);
      }
      await D.prepare("DELETE FROM records WHERE kind='admin-attempt'").run();
      const res=reply({ok:true});res.headers.append("Set-Cookie",sessionCookie(req,newSession()));return res;
    }
    if(["save","moderate","delete"].includes(action)){
      if(!owner(req))return reply({error:"Owner access required."},403);
      if(action==="save"){
        let c;try{c=cleanContent(b.content)}catch(e){return reply({error:e.message},400)}
        await db().prepare("INSERT INTO settings (key,value) VALUES ('content',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(c)).run();
      }else if(action==="moderate"){
        const status=trim(b.status,20);if(!["approved","rejected","pending"].includes(status))return reply({error:"Invalid status"},400);
        await db().prepare("UPDATE records SET status=? WHERE id=? AND kind='review'").bind(status,trim(b.id,100)).run();
      }else await db().prepare("DELETE FROM records WHERE id=? AND kind IN ('subscriber','contact','review')").bind(trim(b.id,100)).run();
      return reply({ok:true});
    }
    if(!["subscribe","contact"].includes(action))return reply({error:"Unknown form."},400);
    if(!databaseConfigured())return reply({error:action==="contact"?"The online form is not connected yet. Please use the email address in the contact section.":"Newsletter subscriptions are not connected yet. Please check back soon."},503);
    if(b.website)return reply({error:"Unable to process the form."},400);
    const email=trim(b.email,254).toLowerCase();
    if(!emailOK(email))return reply({error:"Enter a valid email address."},400);
    if(b.consent!==true)return reply({error:"Please confirm your consent."},400);
    const D=db(),now=Date.now();
    const n=await D.prepare("SELECT COUNT(*) AS n FROM records WHERE email=? AND created_at>?").bind(email,now-600000).first();
    if(Number(n?.n)>=5)return reply({error:"Please wait before submitting another form."},429);
    const kind=action==="subscribe"?"subscriber":action;
    let data={},status="new";
    if(action==="subscribe"){
      const old=await D.prepare("SELECT id FROM records WHERE kind='subscriber' AND email=?").bind(email).first();
      if(old)return reply({ok:true,message:"You're already on the list."});
      status="subscribed";
    }else{
      const name=trim(b.name,100),text=trim(b.text,4000);
      if(!name||text.length<10)return reply({error:"Please enter your name and at least 10 characters."},400);
      data={name,text};
      data.topic=trim(b.topic,120)||"General enquiry";
    }
    await D.prepare("INSERT INTO records (id,kind,email,data,status,created_at) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),kind,email,JSON.stringify(data),status,now).run();
    return reply({ok:true,message:action==="subscribe"?"Thank you — you're on the list.":"Thank you. Your message has been received."});
  }catch(e){return reply({error:"Unable to save your request right now. Please try again later."},503);}
}
