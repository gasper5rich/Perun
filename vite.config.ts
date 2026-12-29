import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Po gradnji popiše vse datoteke, da jih service worker shrani za delo brez povezave. */
function offline(): Plugin {
  return {
    name: 'perun-offline', apply: 'build',
    // knjižnica za prepoznavo bi sicer pošiljala statistiko uporabe; strani dovolimo stik samo s seboj
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: "connect-src 'self' data: blob:" }, injectTo: 'head-prepend' }],
    closeBundle() {
      const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p] })
      const all = walk('dist').filter((f) => !f.endsWith('sw.js'))
      // modela za kamero (20 MB) se shranita šele ob prvi uporabi štetja
      const files = all.filter((f) => !f.includes('vision/') && !f.includes('posnetki/'))
      const hash = createHash('md5'); files.forEach((f) => hash.update(readFileSync(f)))
      const list = ['./', ...files.map((f) => './' + relative('dist', f).replaceAll('\\', '/'))]
      writeFileSync('dist/sw.js', `const C='perun-${hash.digest('hex').slice(0, 10)}',F=${JSON.stringify(list)};
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('perun-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
const V='vizija-1';
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;if(u.pathname.includes('/vision/')){e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreVary:true}).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(e.request,n.clone());return n}))));return}e.respondWith(caches.match(e.request,{ignoreSearch:true,ignoreVary:true}).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('./'):Response.error())))});
`)
    },
  }
}
export default defineConfig({ base: './', plugins: [react(), offline()], build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } })
