import {json,destroySession,sessionCookie} from "../../_lib/auth.js";
export async function onRequestPost({request,env}){await destroySession(request,env);return json({ok:true},200,{"set-cookie":sessionCookie("",0)});}
