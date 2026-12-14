import {createServer} from "vite";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
const url="http://localhost:5173/";
async function ready(){
 try{
 const response=await fetch(url,{signal:AbortSignal.timeout(3000),redirect:"error"});
 return response.ok && (await response.text()).includes("<title>STYLIQ");
 }catch{return false}
}
function open(){
 console.log("STYLIQ ready at "+url);
 if(process.argv.includes("--open"))spawn("explorer.exe",[url],{stdio:"ignore"}).unref();
}
if(await ready()){
 console.log("Using the existing STYLIQ server.");
 open();
}else{
 const server=await createServer({server:{host:"127.0.0.1",port:5173,strictPort:true}});
 try{
 await server.listen();
 if(!await ready())throw Error("STYLIQ did not respond on localhost:5173");
 open();
 console.log("Keep this window open while testing. Press Ctrl+C to stop.");
 }catch(error){
 await server.close();
 console.error("Unable to start STYLIQ. Check whether another app is using port 5173.",error);
 process.exitCode=1;
 }
}
