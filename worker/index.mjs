// Identity headers are verified and supplied by the Sites gateway, never by this app.
const json = (value, status = 200) => new Response(JSON.stringify(value), {status, headers: {'content-type':'application/json', 'cache-control':'no-store', 'x-content-type-options':'nosniff'}});
const js = value => new Response(value, {headers:{'content-type':'text/javascript;charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const safeJSON = value => JSON.stringify(value).replace(/</g,'\\u003c');
function publicMedia(value, origin) {
  if (typeof value === 'string' && /^(media\/|\/uploads\/)/.test(value)) return new URL(value, origin + '/').href;
  if (Array.isArray(value)) return value.map(item => publicMedia(item, origin));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,publicMedia(item,origin)]));
  return value;
}
const isOwner = (request, env) => Boolean(env.PORTFOLIO_OWNER_EMAIL && request.headers.get('oai-authenticated-user-id') && request.headers.get('oai-authenticated-user-email')?.toLowerCase() === env.PORTFOLIO_OWNER_EMAIL.toLowerCase());
function validURL(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  if (/^(?:media\/|\/uploads\/)[a-zA-Z0-9_.\/-]+$/.test(value)) return !value.includes('..');
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}
function validate(content) {
  if (!content || typeof content !== 'object') throw new Error('Invalid content.');
  for (const [collection, limit] of [['clubs',200],['certificates',1500],['films',200],['sections',100]]) {
    if (!Array.isArray(content[collection]) || content[collection].length > limit) throw new Error('Invalid '+collection+'.');
    const ids=new Set();
    for (const item of content[collection]) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || ids.has(item.id)) throw new Error('Every entry needs a unique ID.');
      ids.add(item.id);
      if (typeof item.title !== 'string' && collection !== 'certificates') throw new Error('Every entry needs a title.');
      for (const [key,value] of Object.entries(item)) {
        if (['title','description','year','category','label','alt','image','src','thumb','poster'].includes(key) && typeof value !== 'string') throw new Error('Invalid text field.');
        if (typeof value === 'string' && value.length > 12000) throw new Error('Text is too long.');
        if (['image','src','thumb','poster'].includes(key) && value && !validURL(value)) throw new Error('Use an uploaded image or a secure HTTPS media URL.');
      }
      if (collection === 'certificates' && (!Array.isArray(item.categories) || !item.categories.length || item.categories.some(x=>typeof x!=='string'||x.length>100))) throw new Error('Choose at least one certificate category.');
      if (collection === 'sections' && !PAGE_NAMES.includes(item.page)) throw new Error('Invalid section page.');
    }
  }
  if (!content.pages || typeof content.pages !== 'object') throw new Error('Missing pages.');
  for (const [page,patches] of Object.entries(content.pages)) {
    if (!PAGE_NAMES.includes(page) || !patches || typeof patches!=='object') throw new Error('Invalid page.');
    for (const [id,patch] of Object.entries(patches)) {
      const descriptor=EDITABLE[page].find(x=>x.id===id);
      if (!descriptor || !patch || typeof patch!=='object') throw new Error('Unknown page field.');
      if (patch.text!==undefined && (typeof patch.text!=='string'||patch.text.length>12000)) throw new Error('Invalid text.');
      if (patch.src!==undefined && (!descriptor.src || !validURL(patch.src))) throw new Error('Invalid image.');
      if (patch.alt!==undefined && (typeof patch.alt!=='string'||patch.alt.length>500)) throw new Error('Invalid image description.');
      if (patch.href!==undefined && (!descriptor.href || typeof patch.href!=='string' || !/^(https:\/\/|mailto:|#|[a-z-]+\.html(?:[?#]|$))/.test(patch.href) || patch.href.length>2048)) throw new Error('Invalid link.');
    }
  }
}
async function current(env) {
  const row=await env.DB.prepare('SELECT revision, content FROM portfolio_content WHERE id = 1').first();
  return row ? {revision:row.revision,content:JSON.parse(row.content)} : {revision:0,content:structuredClone(SEED)};
}
async function route(request, env) {
  const url=new URL(request.url), path=url.pathname;
  const admin=path==='/admin'||path==='/admin/'||path==='/admin.html'||path.startsWith('/api/admin/');
  if(admin && !isOwner(request,env)) {
    if(path.startsWith('/api/')) return json({error:'Sign in with the site owner account.'},403);
    return new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Owner sign-in</title><link rel="stylesheet" href="/admin.css"><main class="login"><p class="eyebrow">ANSHUMAN / STUDIO</p><h1>Your portfolio,<br>in your hands.</h1><p>This editor is reserved for the site owner.</p><a class="primary" target="_top" href="/signin-with-chatgpt?return_to=%2Fadmin">Sign in with ChatGPT ↗</a></main>',{status:401,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store'}});
  }
  if(admin && !['GET','HEAD'].includes(request.method)) {
    if(request.headers.get('origin')!==url.origin || request.headers.get('x-portfolio-editor')!=='1') return json({error:'This update must come from your editor.'},403);
  }
  if(path==='/api/admin/content') {
    if(request.method==='GET') return json({...await current(env),editable:EDITABLE});
    if(request.method!=='PUT') return json({error:'Method not allowed'},405);
    const raw=await request.text(); if(raw.length>2000000)return json({error:'Content is too large.'},413);
    let body;try{body=JSON.parse(raw);validate(body.content);if(!Number.isInteger(body.revision)||body.revision<0)throw Error('Invalid revision.');}catch(e){return json({error:e.message},400);}
    const result=await env.DB.prepare('INSERT INTO portfolio_content (id, revision, content, updated_by, updated_at) VALUES (1, 1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET revision = portfolio_content.revision + 1, content = excluded.content, updated_by = excluded.updated_by, updated_at = excluded.updated_at WHERE portfolio_content.revision = ? RETURNING revision').bind(JSON.stringify(body.content),request.headers.get('oai-authenticated-user-id'),new Date().toISOString(),body.revision).first();
    if(!result)return json({error:'The site was changed in another tab. Export your draft, then reload before saving.'},409);
    return json({revision:result.revision});
  }
  if(path==='/api/admin/upload') {
    if(request.method!=='POST')return json({error:'Method not allowed'},405);
    if(Number(request.headers.get('content-length'))>12582912)return json({error:'Choose an image under 12 MB.'},413);
    const bytes=new Uint8Array(await request.arrayBuffer());
    if(bytes.length>12582912||bytes.length<12)return json({error:'Choose a valid image under 12 MB.'},400);
    const ascii=(a,b)=>String.fromCharCode(...bytes.slice(a,b));
    const type=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'image/jpeg':bytes[0]===137&&ascii(1,4)==='PNG'?'image/png':ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'?'image/webp':ascii(0,3)==='GIF'?'image/gif':null;
    if(!type)return json({error:'Use a JPEG, PNG, WebP or GIF image.'},400);
    const key='uploads/'+crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[type]);
    await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:type}});
    return json({url:'/'+key},201);
  }
  if(path.startsWith('/api/'))return json({error:'Not found'},404);
  if(!['GET','HEAD'].includes(request.method))return json({error:'Method not allowed'},405);
  if(path.startsWith('/uploads/')) {
    if(!/^\/uploads\/[a-f0-9-]+\.(jpg|png|webp|gif)$/.test(path))return new Response('Not found',{status:404});
    const object=await env.BUCKET.get(path.slice(1));if(!object)return new Response('Not found',{status:404});
    return new Response(request.method==='HEAD'?null:object.body,{headers:{'content-type':object.httpMetadata.contentType,'cache-control':'public,max-age=31536000,immutable','x-content-type-options':'nosniff'}});
  }
  if(path==='/archive-data.js') {const {content}=await current(env);return js('window.archiveData='+safeJSON(publicMedia({films:content.films,clubs:content.clubs,certificates:content.certificates},url.origin))+';');}
  if(path==='/cms-data.js') {const {content}=await current(env);return js('window.portfolioContent='+safeJSON(publicMedia({pages:content.pages,sections:content.sections},url.origin))+';');}
  const key=path==='/'?'index.html':path==='/admin'||path==='/admin/'?'admin.html':path.slice(1);
  const asset=ASSETS[key];if(!asset)return new Response('Not found',{status:404});
  const bytes=Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0));
  return new Response(request.method==='HEAD'?null:bytes,{headers:{'content-type':asset[0],'cache-control':key.endsWith('.html')?'no-store':'public,max-age=300','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});
}
export default {async fetch(request,env) {try{return await route(request,env);}catch(error){console.error('Portfolio request failed',error.message);return json({error:'The site could not load or save this change. Please try again.'},503);}}};
