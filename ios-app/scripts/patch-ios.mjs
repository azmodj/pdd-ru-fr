// Réglages iOS ajoutés automatiquement après « npx cap add ios » :
// nom sous l'icône, langues de l'appli, pas de chiffrement propriétaire (évite une question à chaque envoi), iPhone en portrait.
import {readFileSync,writeFileSync} from 'node:fs';
const p='ios/App/App/Info.plist';let s=readFileSync(p,'utf8');
const set=(k,v)=>{const re=new RegExp(`<key>${k}</key>\\s*(<string>[^<]*</string>|<true/>|<false/>|<array>[\\s\\S]*?</array>)`);
  s=re.test(s)?s.replace(re,`<key>${k}</key>\n\t${v}`):s.replace(/<\/dict>\s*<\/plist>\s*$/,`\t<key>${k}</key>\n\t${v}\n</dict>\n</plist>\n`)};
set('CFBundleDisplayName','<string>ПДД by Azmo</string>');
set('ITSAppUsesNonExemptEncryption','<false/>');
set('CFBundleDevelopmentRegion','<string>ru</string>');
set('CFBundleLocalizations','<array>'+['ru','en','fr','es','tr','zh-Hans','ar','kk','uz','tg','ky'].map(l=>`<string>${l}</string>`).join('')+'</array>');
set('UISupportedInterfaceOrientations','<array><string>UIInterfaceOrientationPortrait</string></array>');
writeFileSync(p,s);console.log('Info.plist mis à jour');
// iPhone uniquement : sinon Xcode refuse l'envoi (iPad exige toutes les orientations) et Apple demande des captures iPad.
const x='ios/App/App.xcodeproj/project.pbxproj';let pb=readFileSync(x,'utf8');
pb=pb.replace(/TARGETED_DEVICE_FAMILY = "1,2";/g,'TARGETED_DEVICE_FAMILY = 1;');writeFileSync(x,pb);console.log('Projet : iPhone uniquement');
