/** Isolated test only. Requires empty fresh PostgreSQL and locally started app.
 * Synthetic data and locally signed session JWTs, no emails/cloud uploads. */
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const { encode } = require('next-auth/jwt');
const fs = require('node:fs');
const prisma = new PrismaClient();
const origin = 'http://127.0.0.1:3143';
const secret = process.env.NEXTAUTH_SECRET;
const dbUrl = new URL(process.env.DATABASE_URL || 'postgresql://invalid.invalid/invalid');
const paths = {
    '/crud/banner':['POST'], '/crud/destinos':['POST','PUT','DELETE'],
    '/crud/faqs':['POST','PUT','DELETE'], '/crud/gallery':['POST','PUT','DELETE'],
    '/crud/homepage':['GET','POST','DELETE'], '/crud/menu':['POST'], '/crud/pacotes':['DELETE'],
    '/crud/testimonials':['GET','POST','PUT','DELETE'], '/dashboard/pacotes-stats':['GET'],
    '/export-subscribers':['GET'], '/upload':['POST'],
};
async function cookie(user, role=user.role) {
    return 'next-auth.session-token=' + await encode({secret,token:{id:user.id,sub:user.id,name:user.name,email:user.email,role},maxAge:3600});
}
async function req(path, method='GET', session, body={}, override={}) {
    const headers = {origin,'content-type':'application/json',...(session?{cookie:session}:{}),...override};
    return fetch(origin+'/api'+path,{method,headers,body:method==='GET'?undefined:JSON.stringify(body),redirect:'manual'});
}
async function check(path,method,session,body,status,override) {
    const res=await req(path,method,session,body,override);
    assert.equal(res.status,status,path+' '+method+': '+await res.clone().text().then(x=>x.slice(0,140)));
    return res;
}
async function main() {
    assert.equal(process.env.NINA_SECURITY_TEST,'1');
    assert.equal(dbUrl.hostname,'127.0.0.1');assert.equal(dbUrl.port,'55471');assert.equal(dbUrl.username,'nina_test');assert.equal(dbUrl.pathname,'/nina_security_test');
    assert.equal(process.env.NEXTAUTH_URL,origin);assert.ok(secret.startsWith('synthetic-only-'));
    const [proof]=await prisma.$queryRaw`SELECT system_identifier::text id,current_database() db,current_user::text role,inet_server_port() port FROM pg_control_system()`;
    assert.equal(proof.id,process.env.NINA_SECURITY_CLUSTER);assert.equal(proof.db,'nina_security_test');assert.equal(proof.role,'nina_test');assert.equal(proof.port,55471);
    assert.deepEqual(await Promise.all([prisma.user.count(),prisma.subscriber.count(),prisma.pacote.count()]),[0,0,0]);
    const admin=await prisma.user.create({data:{name:'Admin fictício',email:'admin@fixture.test',role:'ADMIN',emailVerified:new Date()}});
    const user=await prisma.user.create({data:{name:'Visitante fictício',email:'user@fixture.test',role:'USER'}});
    await prisma.banner.create({data:{id:1,banners:[]}});
    await prisma.menu.create({data:{id:1,links:[]}});
    await prisma.fAQ.create({data:{pergunta:'Pergunta fictícia',resposta:'Resposta fictícia'}});
    await prisma.subscriber.create({data:{name:'Pessoa Sintética',email:'subscriber@fixture.test',phone:'+5591000000000'}});
    const col=await prisma.destino.create({data:{title:'Coleção fictícia',slug:'colecao-fixture',description:{html:'<p>Teste</p>'},pacotes:{create:[{title:'Vestido de teste',slug:'vestido-fixture',description:{html:'<p>Vestido sintético.</p>'}},{title:'Excluído fictício',slug:'excluido-fixture',description:{html:'<p>Teste</p>'},deletedAt:new Date()}]}}});
    const stale=await cookie(user,'ADMIN'), userCookie=await cookie(user), adminCookie=await cookie(admin);
    const before=await prisma.fAQ.count();
    let count=0;
    for(const [path,methods] of Object.entries(paths)) for(const method of methods) {
        const anonymous=await check(path,method,undefined,{},401);
        assert.match(anonymous.headers.get('cache-control')||'',/no-store/);
        await check(path,method,userCookie,{},403);
        await check(path,method,stale,{},403);
        count++;
    }
    assert.equal(await prisma.fAQ.count(),before);
    await check('/crud/faqs','POST','next-auth.session-token=not-a-token',{},401);
    await check('/crud/faqs','POST',adminCookie,{pergunta:'Bloqueada',resposta:'Bloqueada'},403,{origin:'https://evil.test'});
    await check('/crud/faqs','POST',adminCookie,{pergunta:'Bloqueada',resposta:'Bloqueada'},403,{'sec-fetch-site':'cross-site'});
    await check('/export-subscribers','GET',adminCookie,{},403,{'sec-fetch-site':'cross-site'});
    await check('/crud/faqs','PATCH',adminCookie,{},405);
    console.log('PASS',count,'protected methods × anonymous, USER and stale role; invalid token, origin, method; no writes');

    for(const path of ['/crud/banner','/crud/menu','/crud/gallery','/crud/destinos']) await check(path,'GET',undefined,{},200);
    const list=await (await req('/crud/destinos')).json();
    assert.equal(list.destinos[0].pacotes.length,1);
    assert.equal(list.destinos[0].pacotes[0].title,'Vestido de teste');
    for(const path of ['/','/catalogo','/vestidos/colecao-fixture/vestido-fixture']) {
        const page=await fetch(origin+path);
        assert.equal(page.status,200,path);
        assert.ok((await page.text()).includes('Vestido de teste'),path);
    }
    console.log('PASS public catalog, home, detail and 4 reads; deleted mannequin absent');
    // Authenticated administrator performs representative *synthetic-only* writes.
    await check('/crud/banner','POST',adminCookie,{banners:[{id:'fixture-banner',url:'/test.jpg',title:'Teste'}]},200);
    await check('/crud/menu','POST',adminCookie,{logoUrl:null,links:[]},200);
    const faq=await (await check('/crud/faqs','POST',adminCookie,{pergunta:'FAQ admin fictícia',resposta:'Teste'},200)).json();
    const faqId=faq.find(x=>x.pergunta==='FAQ admin fictícia').id;
    await check('/crud/faqs','PUT',adminCookie,{id:faqId,pergunta:'FAQ editada fictícia',resposta:'Alterada'},200);
    await check('/crud/faqs','DELETE',adminCookie,{id:faqId},200);
    const gallery=await (await check('/crud/gallery','POST',adminCookie,{title:'Galeria fictícia',slug:'gallery-fixture',photos:[]},201)).json();
    await check('/crud/gallery','PUT',adminCookie,{id:gallery.id,title:'Galeria fictícia editada'},200);
    await check('/crud/gallery','DELETE',adminCookie,{id:gallery.id},200);
    const created=await (await check('/crud/destinos','POST',adminCookie,{title:'Nova coleção fictícia',description:{html:'<p>Teste</p>'},pacotes:[{title:'Novo vestido fictício',description:{html:'<p>Teste</p>'},fotos:[]}]},201)).json();
    const group=created.data;
    await check('/crud/destinos','PUT',adminCookie,{id:group.id,title:'Coleção fictícia editada',description:{html:'<p>Teste</p>'},pacotes:[{id:group.pacotes[0].id,title:'Vestido fictício editado',description:{html:'<p>Teste</p>'},fotos:[]}]},200);
    await check('/crud/pacotes','DELETE',adminCookie,{id:group.pacotes[0].id},200);
    await check('/crud/destinos','DELETE',adminCookie,{id:group.id},200);
    await check('/crud/homepage','POST',adminCookie,{sections:[{id:'fixture-section',type:'text',order:0,content:{text:'Teste'}}]},200);
    await check('/crud/homepage','GET',adminCookie,{},200);
    await check('/crud/homepage?id=fixture-section','DELETE',adminCookie,{},200);
    const testimonial=await (await check('/crud/testimonials','POST',adminCookie,{name:'Pessoa fictícia',type:'text',content:'Teste'},201)).json();
    await check('/crud/testimonials','PUT',adminCookie,{id:testimonial.id,name:'Pessoa fictícia',type:'text',content:'Editado'},200);
    await check('/crud/testimonials','GET',adminCookie,{},200);
    await check('/crud/testimonials?id='+testimonial.id,'DELETE',adminCookie,{},200);
    const dashboard=await (await check('/dashboard/pacotes-stats','GET',adminCookie,{},200)).json();
    assert.equal(dashboard.data.totalSubscribers,1);
    const csv=await check('/export-subscribers','GET',adminCookie,{},200);
    assert.match(csv.headers.get('cache-control')||'',/no-store/);
    assert.ok((await csv.text()).includes('subscriber@fixture.test'));
    // Allowed upload reaches parser but no local file/cloud resource is sent.
    const empty=new FormData();empty.append('fixture','synthetic');
    const noFile=await fetch(origin+'/api/upload',{method:'POST',headers:{origin,cookie:adminCookie},body:empty});
    assert.equal(noFile.status,400);
    console.log('PASS administrator CRUD workflow, dashboard, synthetic export, multipart upload admission without cloud writes');
    const pageList=['/admin','/admin/banner','/admin/colecoes','/admin/faq','/admin/gallery','/admin/homepage','/admin/menu','/admin/pacotes','/admin/testimonials'];
    for(const path of pageList){
        let page=await fetch(origin+path,{headers:{cookie:adminCookie},redirect:'manual'});
        assert.equal(page.status,200,path);
        assert.match(page.headers.get('cache-control')||'',/no-store/);
        page=await fetch(origin+path,{headers:{cookie:stale},redirect:'manual'});
        assert.ok([302,307,308].includes(page.status),path);assert.ok(page.headers.get('location').includes('/403'),path);
    }
    await prisma.user.update({where:{id:admin.id},data:{role:'USER'}});
    await check('/crud/faqs','POST',adminCookie,{pergunta:'Negada',resposta:'Negada'},403);
    await check('/export-subscribers','GET',adminCookie,{},403);
    await prisma.user.update({where:{id:admin.id},data:{role:'ADMIN'}});
    // Browser test passes synthetic cookie within the same local shell, never commit or print it.
    if(process.env.NINA_BROWSER_COOKIE_FILE) fs.writeFileSync(process.env.NINA_BROWSER_COOKIE_FILE,adminCookie,{mode:0o600});
    assert.ok(await prisma.destino.findUnique({where:{id:col.id}}));
    console.log('PASS all 9 admin pages SSR, stale-role denial and role revocation on next request');
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
