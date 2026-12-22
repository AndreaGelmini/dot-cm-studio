import {execFileSync} from "node:child_process";
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from "node:fs";
import {resolve,join} from "node:path";
// Include runtime dependency notices plus Tailwind's generated CSS license.
// Regenerate when the lockfile changes. This is an inventory, not a legal review.
const paths=new Set(execFileSync(process.platform==="win32"?"npm.cmd":"npm",["ls","--omit=dev","--all","--parseable"],{encoding:"utf8",shell:process.platform==="win32"}).trim().split(/\r?\n/).slice(1));
paths.add(resolve("node_modules/tailwindcss"));
const packages=[];
for(const path of paths){
 const p=JSON.parse(readFileSync(join(path,"package.json"),"utf8"));
 const files=readdirSync(path,{withFileTypes:true}).filter(e=>e.isFile()&&/^(license|licence|notice|copying)([.-].*)?$/i.test(e.name)).map(e=>e.name).sort();
 packages.push({p,notices:files.map(name=>name+"\n"+readFileSync(join(path,name),"utf8").trim())});
}
packages.sort((a,b)=>a.p.name.localeCompare(b.p.name)||a.p.version.localeCompare(b.p.version));
const header="detihnnt — third-party notices\n\nGenerated from installed runtime dependency metadata and package-supplied license files. The dependency authors retain their respective copyrights. The original software is AGPL-3.0-only; see LICENSE and NOTICE. Official branding has separate terms.\n\n";
const shadcn="shadcn/ui (adapted components)\n"+readFileSync("src/ui/LICENSE.md","utf8");
const inventory=packages.map(({p,notices})=>p.name+" "+p.version+" — "+(p.license||"license not declared")+"\n"+(notices.join("\n\n")||"No separate license file found in package; review metadata and upstream before distribution.")).join("\n\n"+"=".repeat(70)+"\n\n");
mkdirSync("public",{recursive:true});writeFileSync("public/THIRD_PARTY_NOTICES.txt",header+shadcn+"\n\n"+inventory+"\n");
console.log(packages.length+" runtime / CSS packages inventoried");
