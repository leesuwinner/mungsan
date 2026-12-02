import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {TwaManifest,TwaGenerator,ConsoleLog,fetchUtils}=require('@bubblewrap/core');
fetchUtils.setFetchEngine('node-fetch');
const root=path.dirname(fileURLToPath(import.meta.url));
const web=path.resolve(root,'../mungsan-vercel-compare');
const manifest=JSON.parse(await readFile(path.join(web,'app/manifest.webmanifest'),'utf8'));
const twa=TwaManifest.fromWebManifestJson(new URL('https://mungsan-web-compare.vercel.app/manifest.webmanifest'),manifest);
twa.packageId='app.mungsan.pilot';
twa.name='멍산책 테스트';
twa.launcherName='멍산책 테스트';
twa.appVersionCode=1;
twa.appVersionName='0.1.0-pilot';
twa.enableNotifications=false;
twa.enableSiteSettingsShortcut=true;
twa.fallbackType='customtabs';
twa.minSdkVersion=24;
twa.additionalTrustedOrigins=[];
twa.signingKey={path:path.join(root,'.secrets/pilot.keystore'),alias:'mungsan-pilot'};
const icons=new Map();
for(const icon of manifest.icons)icons.set(icon.src,await readFile(path.join(web,'public',icon.src)));
// Generation uses only our locally generated PNGs, not third-party image input.
const server=createServer((request,response)=>{const bytes=request.url==='/manifest.webmanifest'?Buffer.from(JSON.stringify(manifest)):icons.get(request.url);response.writeHead(bytes?200:404,{'Content-Type':request.url==='/manifest.webmanifest'?'application/manifest+json':'image/png'});response.end(bytes);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const iconUrl=twa.iconUrl,maskableUrl=twa.maskableIconUrl;
const local=`http://127.0.0.1:${server.address().port}`;
const webManifestUrl=twa.webManifestUrl;
twa.webManifestUrl=new URL(local+'/manifest.webmanifest');
twa.iconUrl=local+new URL(iconUrl).pathname;
twa.maskableIconUrl=local+new URL(maskableUrl).pathname;
try{
  await mkdir(path.join(root,'project'),{recursive:true});
  await new TwaGenerator().createTwaProject(path.join(root,'project'),twa,new ConsoleLog('Mungsan'));
}finally{server.close();twa.iconUrl=iconUrl;twa.maskableIconUrl=maskableUrl;twa.webManifestUrl=webManifestUrl;}
await twa.saveToFile(path.join(root,'twa-manifest.json'));
const androidManifest=path.join(root,'project/app/src/main/AndroidManifest.xml');
await writeFile(androidManifest,(await readFile(androidManifest,'utf8')).replace('package="app.mungsan.pilot"',''));
const gradleFile=path.join(root,'project/build.gradle');
await writeFile(gradleFile,(await readFile(gradleFile,'utf8')).replaceAll('jcenter()','mavenCentral()'));
// Keep all downloaded build tools/caches in this separate workspace.
await writeFile(path.join(root,'project/local.properties'),`sdk.dir=${path.join(root,'.tools/android-sdk').replaceAll('\\','/').replaceAll(':','\\:')}\n`);
await writeFile(path.join(root,'project/gradle.properties'),(await readFile(path.join(root,'project/gradle.properties'),'utf8'))+'\nandroid.overridePathCheck=true\n');
await writeFile(path.join(root,'project/app/build.gradle'),(await readFile(path.join(root,'project/app/build.gradle'),'utf8')).replaceAll(local,'https://'+twa.host)+`
// Pilot signing only. Do not upload this application as the final store release.
android {
    signingConfigs {
        pilot {
            storeFile file('../../.secrets/pilot.keystore')
            storePassword file('../../.secrets/pilot-password.txt').text.trim()
            keyAlias 'mungsan-pilot'
            keyPassword file('../../.secrets/pilot-password.txt').text.trim()
        }
    }
    buildTypes { release { signingConfig signingConfigs.pilot } }
}
`);
console.log('Pilot Android project generated.');
