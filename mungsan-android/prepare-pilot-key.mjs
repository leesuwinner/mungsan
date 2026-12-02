import {mkdir,readFile,writeFile,access} from 'node:fs/promises';
import {randomBytes,X509Certificate} from 'node:crypto';
import {execFileSync} from 'node:child_process';
await mkdir('.secrets',{recursive:true});
let exists=true;try{await access('.secrets/pilot.keystore');}catch{exists=false;}
if(!exists){
  await writeFile('.secrets/pilot-password.txt',randomBytes(32).toString('hex'),{mode:0o600});
  execFileSync('keytool',['-genkeypair','-keystore','.secrets/pilot.keystore','-storepass:file','.secrets/pilot-password.txt','-keypass:file','.secrets/pilot-password.txt','-alias','mungsan-pilot','-dname','CN=Mungsan Pilot, O=Mungsan, C=KR','-keyalg','RSA','-keysize','3072','-validity','3650'],{stdio:['ignore','pipe','pipe']});
}
const cert=execFileSync('keytool',['-exportcert','-keystore','.secrets/pilot.keystore','-storepass:file','.secrets/pilot-password.txt','-alias','mungsan-pilot']);
const fingerprint=new X509Certificate(cert).fingerprint256;
await writeFile('pilot-certificate-sha256.txt',fingerprint+'\n');
const assets=[{relation:['delegate_permission/common.handle_all_urls'],target:{namespace:'android_app',package_name:'app.mungsan.pilot',sha256_cert_fingerprints:[fingerprint]}}];
await mkdir('../mungsan-vercel-compare/public/.well-known',{recursive:true});
const assetPath='../mungsan-vercel-compare/public/.well-known/assetlinks.json';
try{const previous=JSON.parse(await readFile(assetPath,'utf8'));if(previous.some(entry=>entry.target?.package_name!=='app.mungsan.pilot'))throw new Error('Existing non-pilot association needs manual review');}catch(error){if(error.code!=='ENOENT')throw error;}
await writeFile(assetPath,JSON.stringify(assets,null,2)+'\n');
console.log('Pilot key prepared; public certificate fingerprint:',fingerprint);
