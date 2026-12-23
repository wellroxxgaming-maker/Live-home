self.addEventListener('notificationclick',e=>{e.notification.close();const id=e.notification.data&&e.notification.data.id;
e.waitUntil(clients.matchAll({type:'window'}).then(l=>{if(!l.length)return clients.openWindow('./');const c=l[0];if(id&&e.action)c.postMessage({id,action:e.action});return c.focus()}))});
