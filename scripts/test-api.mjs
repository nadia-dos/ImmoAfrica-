// Test de bout en bout de l'API (npm run test:api). Variable optionnelle : API_URL.
const B=(process.env.API_URL||'http://localhost:4000')+'/api';
const EMAIL=`test${Date.now()}@test.ci`; let fails=0;
const call=async(m,p,body,tok)=>{const r=await fetch(B+p,{method:m,headers:{...(body?{'content-type':'application/json'}:{}),...(tok?{authorization:'Bearer '+tok}:{})},body:body?JSON.stringify(body):undefined});return{s:r.status,d:await r.json().catch(()=>({}))}};
const ok=(n,c,x='')=>{console.log((c?'OK   ':'FAIL ')+n+(c?'':'  '+x));if(!c)fails++};
if(!(await fetch(B+'/health').catch(()=>null))){console.log('API injoignable sur '+B+' : lancez npm run dev:server');process.exit(1)}
let r;
r=await call('GET','/health');ok('health',r.s===200);
r=await call('POST','/auth/login',{email:'admin@bsc.ci',password:'admin123'});ok('login admin démo',r.s===200&&r.d.user.role==='admin'&&!r.d.user.passwordHash);const adm=r.d.token;
r=await call('POST','/auth/login',{email:'pro@demo.ci',password:'demo1234'});ok('login pro démo',r.s===200);const pro=r.d.token;
r=await call('POST','/auth/login',{email:'client@demo.ci',password:'demo1234'});ok('login client démo',r.s===200);const cli=r.d.token;
r=await call('POST','/auth/login',{email:'client@demo.ci',password:'mauvais'});ok('mauvais mot de passe refusé',r.s===401);
r=await call('POST','/auth/register',{email:EMAIL,password:'abcdef',name:'Nouveau',role:'admin',city:'Abidjan',phone:'0700'});ok('inscription (admin refusé -> particulier)',r.s===201&&r.d.user.role==='particulier');
r=await call('POST','/auth/register',{email:EMAIL,password:'abcdef',name:'X'});ok('e-mail déjà utilisé = 409',r.s===409);
r=await call('GET','/auth/me',null,cli);ok('/auth/me',r.s===200&&r.d.email==='client@demo.ci');
r=await call('POST','/listings',{kind:'mat',title:'Ciment',category:'Ciment',city:'Abidjan',price:5000,priceLabel:'5 000 FCFA',description:'d',phone:'1',whatsapp:'1',image:'x',tags:['a'],provider:'PIRATE',ownerEmail:'pirate@x.ci',verified:true},cli);ok('client ne peut pas publier',r.s===403);
r=await call('POST','/listings',{kind:'mat',title:'Ciment CPJ 42',category:'Ciment',city:'Abidjan',price:5000,priceLabel:'5 000 FCFA',description:'d',phone:'1',whatsapp:'1',image:'x',tags:['a'],provider:'PIRATE',ownerEmail:'pirate@x.ci',verified:true},pro);ok('pro publie, champs sensibles imposés',r.s===201&&r.d.provider==='Kouassi Yao'&&r.d.ownerEmail==='pro@demo.ci'&&r.d.verified===false&&r.d.isCustom===true,JSON.stringify(r.d));const lid=r.d.id;
r=await call('GET','/listings');ok('annonce visible publiquement',r.d.some(l=>l.id===lid));
r=await call('PATCH',`/listings/${lid}/verify`,null,pro);ok('pro ne peut pas vérifier',r.s===403);
r=await call('PATCH',`/listings/${lid}/verify`,null,adm);ok('admin vérifie',r.s===200&&r.d.verified===true);
r=await call('PATCH',`/listings/cat-demo-1/verify`,null,adm);ok('admin vérifie annonce du catalogue',r.s===200);
r=await call('GET','/verifications');ok('vérifications publiques',r.d[lid]===true);
r=await call('POST','/quotes',{name:'Awa',phone:'1',email:'Awa@Demo.ci',city:'Abidjan',category:'Maçon',deadline:'1m',message:'Besoin devis'});ok('devis anonyme',r.s===201&&r.d.id.startsWith('DV-'));const qid=r.d.id;
r=await call('GET','/quotes',null,pro);ok('pro voit les devis',r.d.some(q=>q.id===qid));
r=await call('GET','/quotes',null,cli);ok('client voit seulement les siens',!r.d.some(q=>q.id===qid)||r.d.every(q=>q.email==='client@demo.ci'));
r=await call('PATCH',`/quotes/${qid}/toggle`,null,pro);ok('toggle devis',r.d.status==='done');
r=await call('DELETE',`/quotes/${qid}`,null,cli);ok('client ne supprime pas un devis',r.s===403);
r=await call('DELETE',`/quotes/${qid}`,null,pro);ok('pro supprime un devis',r.s===200);
r=await call('POST','/reviews',{listingKey:'mat:'+lid,author:'Visiteur',rating:4,comment:'Très bien'});ok('avis anonyme',r.s===201&&r.d.author==='Visiteur');
r=await call('GET','/reviews');ok('liste des avis',r.d.length>=1);
r=await call('POST','/reports',{target:'Ciment',targetKey:'mat:'+lid,reason:'Arnaque',details:'..'});ok('signalement anonyme',r.s===201);const rid=r.d.id;
r=await call('GET','/reports',null,cli);ok('client ne lit pas les signalements',r.s===403);
r=await call('GET','/reports',null,adm);ok('admin lit les signalements',r.d.some(x=>x.id===rid));
r=await call('PATCH',`/reports/${rid}/resolve`,null,adm);ok('admin résout',r.d.status==='resolved');
r=await call('POST','/favorites/'+encodeURIComponent('mat:'+lid),null,cli);ok('favori ajouté',r.d.includes('mat:'+lid));
r=await call('GET','/favorites',null,cli);ok('favoris relus',r.d.includes('mat:'+lid));
r=await call('POST','/favorites/'+encodeURIComponent('mat:'+lid),null,cli);ok('favori retiré',!r.d.includes('mat:'+lid));
r=await call('GET','/users',null,adm);ok('admin liste les utilisateurs',r.d.length>=5&&!JSON.stringify(r.d).includes('passwordHash'));
r=await call('GET','/users',null,pro);ok('pro ne liste pas les utilisateurs',r.s===403);
r=await call('PATCH','/users/client@demo.ci/suspend',null,adm);ok('admin suspend le client',r.d.suspended===true);
r=await call('POST','/auth/login',{email:'client@demo.ci',password:'demo1234'});ok('client suspendu ne peut plus se connecter',r.s===403);
r=await call('GET','/quotes',null,cli);ok('session du suspendu coupée',r.s===403);
r=await call('PATCH','/users/client@demo.ci/suspend',null,adm);ok('admin réactive le client',r.d.suspended===false);
r=await call('DELETE',`/listings/${lid}`,null,cli);ok('autre utilisateur ne supprime pas',r.s!==200);
r=await call('DELETE',`/listings/${lid}`,null,pro);ok('propriétaire supprime son annonce',r.s===200);
r=await call('GET','/nimporte');ok('route inconnue = 404 JSON',r.s===404);

// ---- Nouveautés : profil, mot de passe, déconnexion, édition, messages, stats ----
r=await call('POST','/auth/register',{email:'n'+EMAIL,password:'abcdef',name:'Profil Test',role:'professionnel',city:'Abidjan',phone:'0700'});const ntok=r.d.token;
r=await call('PATCH','/auth/me',{name:'Nouveau Nom',city:'Bouaké',role:'admin',email:'x@x.ci'},ntok);ok('profil modifiable (rôle/e-mail ignorés)',r.s===200&&r.d.name==='Nouveau Nom'&&r.d.city==='Bouaké'&&r.d.role==='professionnel');
r=await call('POST','/auth/password',{current:'faux',password:'nouveau1'},ntok);ok('mauvais mot de passe actuel refusé',r.s===401);
r=await call('POST','/auth/password',{current:'abcdef',password:'nouveau1'},ntok);ok('changement de mot de passe',r.s===200);
r=await call('POST','/auth/login',{email:'n'+EMAIL,password:'nouveau1'});ok('connexion avec le nouveau mot de passe',r.s===200);
r=await call('POST','/auth/logout',null,ntok);ok('déconnexion',r.s===200);
r=await call('GET','/auth/me',null,ntok);ok('jeton invalide après déconnexion',r.s===401);
r=await call('POST','/listings',{kind:'mat',title:'Sable',category:'Sable',city:'Abidjan',price:'abc'},pro);ok('prix invalide refusé',r.s===400);
r=await call('POST','/listings',{kind:'mat',title:'Gravier',category:'Gravier',city:'Abidjan',price:3000,priceLabel:'3 000',description:'d',phone:'1',whatsapp:'1',image:'x',tags:['a'],rating:1,reviewCount:99,isCustom:false,id:'hack'},pro);ok('note/id imposés par le serveur',r.s===201&&r.d.rating===5&&r.d.reviewCount===0&&r.d.id!=='hack');const gid=r.d.id;
r=await call('PUT',`/listings/${gid}`,{title:'Gravier 15/25',category:'Gravier',city:'Bouaké',price:3500,priceLabel:'3 500',description:'maj',phone:'1',whatsapp:'1',image:'x',tags:['b'],verified:true,ownerEmail:'x@x.ci'},pro);ok('propriétaire modifie son annonce (champs sensibles intacts)',r.s===200&&r.d.title==='Gravier 15/25'&&r.d.verified===false&&r.d.ownerEmail==='pro@demo.ci');
r=await call('PUT',`/listings/${gid}`,{title:'Piratage',kind:'mat'},cli);ok('autre utilisateur ne modifie pas',r.s===403);
r=await call('GET','/listings?sort=price_desc&limit=1');ok('tri + pagination',r.s===200&&r.d.length<=1);
r=await call('GET','/listings/mine',null,pro);ok('mes annonces',r.d.some(l=>l.id===gid));
await call('DELETE',`/listings/${gid}`,null,pro);
r=await call('POST','/messages',{name:'Awa',email:'awa@demo.ci',subject:'Question',message:'Bonjour, une question'});ok('message de contact',r.s===201&&r.d.status==='new');const mid=r.d.id;
r=await call('POST','/messages',{name:'A',email:'pas-un-email',message:'x'});ok('message invalide refusé',r.s===400);
r=await call('GET','/messages',null,cli);ok('client ne lit pas les messages',r.s===403);
r=await call('GET','/messages',null,adm);ok('admin lit les messages',r.d.some(m=>m.id===mid));
r=await call('PATCH',`/messages/${mid}/read`,null,adm);ok('message marqué lu',r.d.status==='read');
r=await call('DELETE',`/messages/${mid}`,null,adm);ok('message supprimé',r.s===200);
r=await call('GET','/stats',null,adm);ok('statistiques admin',r.s===200&&r.d.users.total>=4);
r=await call('GET','/stats',null,pro);ok('statistiques interdites au pro',r.s===403);
const bad=await fetch(B+'/quotes',{method:'POST',headers:{'content-type':'application/json'},body:'{oups'});ok('JSON invalide = 400',bad.status===400);

// ---- Photos ----
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
r=await call('POST','/uploads',{data:PNG},cli);ok('client ne peut pas envoyer de photo',r.s===403);
r=await call('POST','/uploads',{data:PNG});ok('photo sans connexion refusée',r.s===401);
r=await call('POST','/uploads',{data:'data:image/png;base64,'+Buffer.from('<script>alert(1)</script>').toString('base64')},pro);ok('faux fichier image refusé',r.s===400);
r=await call('POST','/uploads',{data:'data:text/html;base64,PGI+'},pro);ok('type non image refusé',r.s===400);
r=await call('POST','/uploads',{data:PNG},pro);ok('pro envoie une photo',r.s===201&&/^\/uploads\/[a-f0-9]{32}\.png$/.test(r.d.url),JSON.stringify(r.d));const photo=r.d.url;
const ROOT=B.replace(/\/api$/,'');
let f=await fetch(ROOT+photo);ok('photo servie par le serveur',f.status===200&&(f.headers.get('content-type')||'').includes('image/png'));
r=await call('POST','/listings',{kind:'immo',title:'Villa photo',category:'Villa',city:'Abidjan',price:1,priceLabel:'1',description:'d',phone:'1',whatsapp:'1',image:'x',tags:[],images:[photo,'https://evil.example/x.jpg','/uploads/../../etc/passwd']},pro);ok('seules les photos du serveur sont retenues',r.s===201&&r.d.images.length===1&&r.d.images[0]===photo,JSON.stringify(r.d.images));const pid=r.d.id;
r=await call('PUT',`/listings/${pid}`,{title:'Villa photo 2',category:'Villa',city:'Abidjan'},pro);ok('modification sans images = photos conservées',r.s===200&&r.d.images[0]===photo);
await call('DELETE',`/listings/${pid}`,null,pro);
await new Promise(r=>setTimeout(r,300));
f=await fetch(ROOT+photo);ok('photo supprimée avec l\'annonce',f.status===404||(f.headers.get('content-type')||'').includes('json'));
await call('PATCH','/listings/cat-demo-1/verify',null,adm); // remise en état
// ---- Images du site ----
r=await call('GET','/settings');ok('réglages publics',r.s===200&&typeof r.d.images==='object');
r=await call('POST','/uploads',{data:PNG},adm);ok('admin envoie une photo',r.s===201);const sitePhoto=r.d.url;
r=await call('PUT','/settings/images',{slot:'hero',url:sitePhoto},pro);ok('pro ne change pas les images du site',r.s===403);
r=await call('PUT','/settings/images',{slot:'inconnu',url:sitePhoto},adm);ok('emplacement inconnu refusé',r.s===400);
r=await call('PUT','/settings/images',{slot:'hero',url:'https://evil.example/x.jpg'},adm);ok('URL externe refusée',r.s===400);
r=await call('PUT','/settings/images',{slot:'hero',url:sitePhoto},adm);ok('admin change l’image d’accueil',r.s===200&&r.d.images.hero===sitePhoto);
r=await call('GET','/settings');ok('image d’accueil publique',r.d.images.hero===sitePhoto);
r=await call('PUT','/settings/images',{slot:'hero',url:null},adm);ok('admin rétablit l’image par défaut',r.s===200&&!r.d.images.hero);

console.log(fails?`\n${fails} ÉCHEC(S)`:'\nTOUS LES TESTS PASSENT');

process.exit(fails?1:0);
