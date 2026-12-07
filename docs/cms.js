(()=>{
  const page=location.pathname.split('/').pop()||'index.html';
  const content=window.portfolioContent||{pages:{},sections:[]};
  for(const [id,patch] of Object.entries(content.pages[page]||{})){
    const el=document.querySelector('[data-edit-id="'+id+'"]');if(!el)continue;
    if(patch.text!==undefined)el.textContent=patch.text;
    if(patch.src)el.setAttribute('src',patch.src);
    if(patch.alt!==undefined)el.setAttribute('alt',patch.alt);
    if(patch.href)el.setAttribute('href',patch.href);
  }
  const make=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;};
  for(const section of content.sections.filter(x=>x.page===page)){
    const el=make('section','custom-section wrap');
    el.append(make('p','overline',section.label),make('h2','',section.title),make('p','custom-section-copy',section.description));
    if(section.image){const img=make('img','');img.src=section.image;img.alt=section.alt||section.title;img.loading='lazy';el.append(img);}
    const anchor=document.querySelector('#contact')||document.querySelector('main > :last-child');
    if(anchor)anchor.before(el);else document.querySelector('main')?.append(el);
  }
  if(new URLSearchParams(location.search).get('editor')==='1'&&window.parent!==window){
    document.documentElement.classList.add('editing-preview');
    document.addEventListener('click',event=>{const el=event.target.closest('[data-edit-id]');event.preventDefault();event.stopImmediatePropagation();if(el)parent.postMessage({type:'portfolio-select',page,id:el.dataset.editId},location.origin);},true);
  }
})();
