// Copie la version web (racine du dépôt) dans www/ pour l'appli iPhone.
// Exclus : le serveur, ce dossier, le service worker et les manifestes web (inutiles dans l'appli).
import {cpSync,rmSync,mkdirSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=join(here,'..','..'),out=join(here,'..','www');
const SKIP=new Set(['.git','.github','ios-app','server','docs','sw.js','manifest.json','manifest-ru.json','.nojekyll','README.md','.gitignore']);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
let n=0;for(const f of readdirSync(root)){if(SKIP.has(f))continue;cpSync(join(root,f),join(out,f),{recursive:true});n++}
console.log(`www/ prêt (${n} éléments copiés depuis la racine du dépôt)`);
