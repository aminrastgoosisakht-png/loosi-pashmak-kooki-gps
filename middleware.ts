import {NextRequest,NextResponse} from "next/server";
import {jwtVerify} from "jose";

export async function middleware(request:NextRequest){
 const token=request.cookies.get("denasil_session")?.value;
 const isPortal=request.nextUrl.pathname.startsWith("/portal")||request.nextUrl.pathname.startsWith("/api/portal");
 if(!token)return isPortal?NextResponse.next():NextResponse.redirect(new URL("/login",request.url));
 try{
  const secret=process.env.SESSION_SECRET;if(!secret||secret.length<32)throw new Error("Invalid secret");
  const {payload}=await jwtVerify(token,new TextEncoder().encode(secret));
  const allowed=isPortal?payload.role==="CUSTOMER":["SUPER_ADMIN","PLATFORM_SUPPORT"].includes(String(payload.role));
  if(!payload.sub||!allowed)throw new Error("Forbidden");
  if(request.nextUrl.pathname==="/portal/login"||request.nextUrl.pathname==="/login")return NextResponse.redirect(new URL(isPortal?"/portal":"/admin",request.url));
  return NextResponse.next();
 }catch{
  const response=NextResponse.redirect(new URL(isPortal?"/portal/login":"/login",request.url));response.cookies.delete("denasil_session");return response;
 }
}
export const config={matcher:["/admin/:path*","/api/admin/:path*","/portal/:path*","/api/portal/:path*"]};
