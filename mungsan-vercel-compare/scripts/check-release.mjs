import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
// Account deletion is independent of the still-unpublished consent-policy draft.
// Allow only the reviewed account entry points; consent endpoints remain blocked.
const accountFiles=new Set(['app/account/page.tsx','app/api/account/route.ts','app/api/account/reauth/route.ts']);
async function scan(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory()){await scan(file);continue;}const name=file.replaceAll('\\','/'),source=await readFile(file,'utf8');if((/^app\/(api\/account|account|onboarding|terms|privacy)\//.test(name)&&!accountFiles.has(name))||/membership|ConsentFields|WithdrawForm|OnboardingForm/.test(name)||/(?:from\s+['"][^'"]*membership|POLICY_READY|saveConsent|pendingConsent|requireMember)/.test(source))throw new Error('Unpublished membership draft in comparison source');}}
for(const dir of ['app','components','lib'])await scan(dir);
console.log('Public release boundary verified.');
