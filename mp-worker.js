self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>{
 const m=e.data?.json()||{}
 e.waitUntil(Promise.all([
 self.registration.showNotification(m.title||'MyPilot',{body:m.body,icon:new URL('icon-192.png',self.registration.scope).href,tag:m.id,data:{id:m.id}}),
 (m.badge?self.navigator.setAppBadge?.(m.badge):self.navigator.clearAppBadge?.())?.catch(()=>{})
 ]))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const id=e.notification.data?.id||''
 e.waitUntil((async()=>{
 const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 const tab=clients.find(t=>t.url.startsWith(self.registration.scope))
 if(tab){await tab.focus();tab.postMessage({notice:id});return}
 await self.clients.openWindow(self.registration.scope+'#notice='+encodeURIComponent(id))
 })())
})
