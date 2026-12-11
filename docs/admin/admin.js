const app = document.querySelector('#app');
const brand = '<span class="brand"><img src="/media/portfolio/croce.png" alt=""><span>infimalega</span></span>';
const sections = {home:'Home', collections:'Collezioni', products:'Archivio'};
const groups = [['shirts','Maglie'],['layers','Capispalla'],['bottoms','Pantaloni e gonne'],['accessories','Accessori']];
const mediaTypes = 'image/jpeg,image/png,image/webp';
const state = {section:'home', id:null, create:false, data:null, draft:null, dirty:false, busy:false, search:'', notice:null};
const esc = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const yearNow = () => new Date().getFullYear();
const previewURL = src => src.replace(/^\/uploads\//,'/api/admin/preview/');

async function api(path, {method = 'GET', body, file} = {}) {
  const options = {method};
  if (file) {
    options.headers = {'Content-Type':file.type};
    options.body = file;
  } else if (body !== undefined) {
    options.headers = {'Content-Type':'application/json'};
    options.body = JSON.stringify(body);
  }
  const response = await fetch('/api/admin/'+path,options);
  const result = await response.json().catch(()=>({error:'Il server non ha risposto correttamente.'}));
  if (!response.ok) throw Object.assign(new Error(result.error),{status:response.status});
  return result;
}

function notify(message, type = '') {
  state.notice = message ? {message,type} : null;
  const target = document.querySelector('#feedback');
  if (target) {
    target.textContent = message;
    target.className = 'feedback ' + type;
  }
}

function pathValue(path) {
  return path.split('.').reduce((value,key)=>value?.[key],state.draft);
}
function setPath(path,value) {
  const keys = path.split('.');
  const last = keys.pop();
  const parent = keys.reduce((record,key)=>record[key],state.draft);
  parent[last]=value;
}
function markDirty() {
  state.dirty = true;
  notify('Modifiche da salvare');
}

const slugify = title => title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70).replace(/-$/,'');
const blankCollection = () => ({id:'',title:'',year:yearNow(),intro:'',end:'',film:null,
  gallery:{opening:[],sequence:[],ending:[]},lookbook:[],homePreview:null});
const blankProduct = () => ({id:'',name:'',year:yearNow(),status:'Available',group:'shirts',collection:null,materials:'',origin:'',gallery:[],cover:null});
function select(section, id = null, create = false) {
  if (state.busy || (state.dirty && !confirm('Scartare le modifiche a questa scheda?'))) return;
  if (state.section !== section) state.search='';
  state.section=section;
  state.create=create;
  const record=section==='home' ? state.data.home
    : create ? (section==='collections' ? blankCollection() : blankProduct())
    : (state.data[section].find(item=>item.id===id) ?? state.data[section][0]);
  state.id=record?.id ?? null;
  state.draft=record ? structuredClone(record) : null;
  state.dirty=false;
  state.notice=null;
  render();
  scrollTo(0,0);
}

function field(label,path,attrs = '',type = 'text') {
  return `<label>${label}<input type="${type}" data-field="${path}" value="${esc(pathValue(path))}" ${attrs}></label>`;
}
function textarea(label,path,max) {
  return `<label class="wide">${label}<textarea data-field="${path}" maxlength="${max}">${esc(pathValue(path))}</textarea></label>`;
}
function dropdown(label,path,options) {
  return `<label>${label}<select aria-label="${label}" data-field="${path}">${options.map(([value,name])=>
    `<option value="${esc(value)}"${String(pathValue(path) ?? '')===value ? ' selected' : ''}>${esc(name)}</option>`).join('')}</select></label>`;
}
function uploadButton(label,path,mode='frame',multiple=false) {
  return `<label class="upload">${label}<input type="file" aria-label="${label}" data-upload="${path}" data-mode="${mode}"
    accept="${mode==='video' || mode==='home-video' ? 'video/mp4' : mediaTypes}" ${multiple?'multiple':''} ${state.busy?'disabled':''}></label>`;
}
function mediaCard(label,path,mode='frame',{remove=false,light=false}={}) {
  const value = pathValue(path);
  const src = typeof value==='string' ? value : value?.src;
  const video = mode==='video' || mode==='home-video';
  const display = src ? video
    ? `<video src="${esc(previewURL(src))}"${value?.poster?` poster="${esc(previewURL(value.poster))}"`:''} preload="metadata" controls muted playsinline></video>`
    : `<img class="${light?'light':''}" src="${esc(previewURL(src))}" alt="${label}" loading="lazy">`
    : '<p class="hint">Nessun file selezionato</p>';
  return `<div class="edit-media"><h3>${label}</h3>${display}<div>
    ${uploadButton((src?'Sostituisci ':'Carica ') + label.toLowerCase(),path,mode)}
    ${src && remove ? `<button class="secondary" type="button" data-action="remove-media" data-path="${path}">Rimuovi</button>` : ''}
  </div></div>`;
}

function mediaList(label,path,limit=40) {
  const items = pathValue(path);
  const button = (action,index,key,name,disabled=false)=>
    `<button type="button" data-action="${action}" data-path="${path}" data-index="${index}" aria-label="${name}" ${disabled?'disabled':''}>${key}</button>`;
  return `<div class="media-list"><h3>${label}</h3>
    ${items.length ? `<ol class="thumbs">${items.map((item,index)=>`<li class="thumb">
      <img src="${esc(previewURL(item.src))}" alt="${esc(item.alt || 'Foto '+(index+1))}" loading="lazy">
      <div class="thumb-actions">
        ${button('earlier',index,'←','Sposta foto '+(index+1)+' indietro',index===0)}
        ${button('later',index,'→','Sposta foto '+(index+1)+' avanti',index===items.length-1)}
        ${button('remove-frame',index,'×','Rimuovi foto '+(index+1))}
      </div></li>`).join('')}</ol>` : '<p class="hint">Nessuna foto</p>'}
    ${items.length < limit ? uploadButton('Aggiungi foto',path,'list',true) : ''}
  </div>`;
}
const panel = (title,html)=>`<section class="panel"><h2>${title}</h2>${html}</section>`;

function homeForm() {
  return panel('Testo',`<div class="fields">
    ${field('Titolo della pagina','title','required maxlength="80"')}
    ${field('Descrizione della pagina','description','maxlength="250"')}
  </div>`) + panel('Apertura della home',`<div class="media-pair">
    ${mediaCard('Video di sfondo','film','home-video')}
    ${mediaCard('Immagine di copertina','poster','image')}
    ${mediaCard('Immagine del marchio','wordmark','image')}
  </div>`);
}

function collectionForm() {
  const details = panel('Testo e anno',`<div class="fields">
    ${field('Titolo','title','required maxlength="110"')}
    ${field('Anno','year','min="1900" max="2100"','number')}
    ${state.create ? field('Indirizzo della pagina','id','required maxlength="70" pattern="[a-z0-9]+(?:-[a-z0-9]+)*"') : ''}
    ${textarea('Descrizione','intro',14000)}${textarea('Testo aggiuntivo','end',14000)}
  </div>`);
  const media = panel('Video e anteprima',`<div class="media-pair">
    ${mediaCard('Video di apertura','film','video',{remove:true})}
    ${state.draft.film ? mediaCard('Copertina del video','film.poster','image',{remove:true}) : ''}
    ${mediaCard('Foto per la home','homePreview','frame',{remove:true})}
  </div>`);
  const gallery = panel('Galleria',mediaList('Foto di apertura','gallery.opening') +
    mediaList('Sequenza','gallery.sequence') + mediaList('Foto finali','gallery.ending'));
  const looks = panel('Lookbook',state.draft.lookbook.map((look,index)=>
    `<div class="outfit">
       <div class="outfit-head"><h3>Outfit ${String(index+1).padStart(2,'0')}</h3>
        <button class="secondary" type="button" data-action="remove-look" data-index="${index}">Rimuovi outfit</button></div>
       ${field('Descrizione','lookbook.'+index+'.description','maxlength="180"')}
       ${mediaList('Foto','lookbook.'+index+'.photos',3)}
     </div>`).join('') +
    '<p><button class="secondary" type="button" data-action="new-look">Aggiungi outfit</button></p>');
  return details+media+gallery+looks;
}

function productForm() {
  return panel('Dati del capo',`<div class="fields">
    ${field('Nome','name','required maxlength="120"')}
    ${field('Codice','id',state.create?'required pattern="[Ii][Nn][Ff]-[0-9]{3,6}"':'disabled')}
    ${field('Anno','year','required min="1900" max="2100"','number')}
    ${dropdown('Collezione','collection',[['','Senza collezione'],...state.data.collections.map(item=>[item.id,item.title])])}
    ${dropdown('Stato','status',[['Available','Available'],['Archived','Archived (archiviato)']])}
    ${dropdown('Categoria','group',groups)}
    ${field('Materiali','materials','maxlength="320"')}
    ${field('Origine','origin','maxlength="140"')}
  </div>`) + panel('Foto',`<div class="media-pair">
    ${mediaCard('Anteprima in archivio','cover','frame',{remove:true,light:true})}
  </div>${mediaList('Foto della scheda','gallery',30)}`);
}

function displayRecords() {
  const records = state.data[state.section];
  if (!Array.isArray(records)) return '';
  const query = state.search.toLowerCase().trim();
  return `<button class="create" type="button" data-action="create"${state.create ? ' aria-current="true"' : ''}>
    + ${state.section==='collections'?'Nuova collezione':'Nuovo capo'}
  </button>` + records.filter(item=>[item.title || item.name,item.id,item.status,item.year].some(value=>String(value ?? '').toLowerCase().includes(query)))
    .map(item=>`<button type="button" data-action="record" data-id="${esc(item.id)}" ${!state.create&&item.id===state.id?'aria-current="true"':''}>
      <span>${esc(item.title || item.name)}</span><small>${esc(state.section==='products'?(item.id+' · '+item.status):item.year ?? item.id)}</small></button>`).join('');
}

function lockEditor() {
  state.busy=true;
  const form=document.querySelector('#edit');
  form.setAttribute('aria-busy','true');
  const active=form.querySelectorAll('input:enabled, select:enabled, textarea:enabled, button:enabled');
  active.forEach(control=>{ control.disabled=true; });
  return ()=>{
    state.busy=false;
    form.setAttribute('aria-busy','false');
    active.forEach(control=>{ control.disabled=false; });
  };
}

function publicLink() {
  if (state.section==='home') return '/';
  if (!state.id || state.create) return '';
  return '/' + state.id.toLowerCase() + '.html';
}
function render() {
  const title = state.section==='home'?'Home':state.create
    ? (state.section==='collections'?'Nuova collezione':'Nuovo capo')
    : state.draft?.title ?? state.draft?.name ?? sections[state.section];
  const edit = state.section==='home'?homeForm():state.section==='collections'?collectionForm():productForm();
  const preview=publicLink();
  const sectionButtons=Object.entries(sections).map(([id,label])=>
    `<button type="button" data-action="section" data-id="${id}" ${id===state.section?'aria-current="true"':''}>${label}</button>`).join('');
  app.innerHTML=`<header class="topbar">${brand}<div class="top-actions">
    <a href="/" target="_blank" rel="noopener">Apri il sito</a><button type="button" data-action="logout">Esci</button>
  </div></header>
  <div class="workspace">
    <aside class="side"><nav aria-label="Gestione del sito">${sectionButtons}</nav>
    ${state.section==='home'?'':`<label class="search">Cerca <input type="search" id="search" value="${esc(state.search)}"></label><div class="records" id="records">${displayRecords()}</div>`}</aside>
    <main class="main">
      <div class="heading"><h1>${esc(title)}</h1>${preview?`<a href="${preview}" target="_blank" rel="noopener">Vedi sul sito</a>`:''}</div>
      <form id="edit" aria-busy="${state.busy}">
        ${edit}
        <div class="savebar"><p class="feedback" id="feedback" role="status" aria-live="polite"></p>
          <button type="submit" class="primary" ${state.busy?'disabled':''}>Salva modifiche</button>
        </div>
      </form>
    </main>
  </div>`;
  notify(state.notice?.message ?? '',state.notice?.type ?? '');
}

function loginView(configured = true) {
  const errors = {
    retry:'Accesso interrotto. Riprova con GitHub.',
    denied:'Questo account GitHub non è autorizzato.',
    expired:'La richiesta di accesso è scaduta. Riprova da questa pagina.',
    'oauth-credentials':'GitHub ha rifiutato le credenziali dell’app. Il proprietario può controllare il Client ID e il Client Secret in Cloudflare.',
    'oauth-callback':'GitHub ha rifiutato l’indirizzo di ritorno. Il proprietario può controllare la callback nell’app OAuth.',
    'verify-email':'GitHub richiede la verifica dell’indirizzo email principale prima dell’accesso.',
    'github-token':'GitHub non ha completato la richiesta di accesso. Riprova tra poco.',
    'github-profile':'GitHub non ha restituito il profilo. Riprova tra poco.',
    github:'La verifica con GitHub non è riuscita. Riprova tra poco.',
    session:'GitHub ha verificato l’account, ma la sessione non è stata salvata. Riprova tra poco.',
  };
  const reason = new URLSearchParams(location.search).get('login');
  const error = Object.hasOwn(errors,reason) ? errors[reason] : '';
  app.innerHTML=`<main class="login"><div class="panel">${brand}
    <h1>Accesso admin</h1>
    ${error ? `<p class="feedback error" role="alert">${error}</p>` : ''}
    ${configured ? '<a class="primary" href="/api/admin/login">Accedi con GitHub</a>'
      : '<p class="hint">L’accesso con GitHub è in attesa di configurazione.</p>'}
    <p class="hint"><a href="/privacy-it.html#admin-access">Privacy</a></p>
  </div></main>`;
}

async function start() {
  try {
    const session = await api('session');
    if (!session.authenticated) return loginView(session.configured);
    state.data = await api('content');
    state.dirty=false;
    state.busy=false;
    select('home');
  } catch (error) {
    app.innerHTML = `<main class="login"><div class="panel"><h1>Accesso non disponibile</h1><p role="alert">${esc(error.message)}</p>
      <a href="/admin/">Riprova</a></div></main>`;
  }
}

function measure(file) {
  const url=URL.createObjectURL(file);
  const video=file.type==='video/mp4';
  const preview=document.createElement(video?'video':'img');
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>complete(new Error('Impossibile leggere il file.')),15000);
    function complete(error) {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      if (error) reject(error);
      else resolve(video?{width:preview.videoWidth,height:preview.videoHeight}:{width:preview.naturalWidth,height:preview.naturalHeight});
    }
    preview.addEventListener(video?'loadedmetadata':'load',()=>complete(),{once:true});
    preview.addEventListener('error',()=>complete(new Error('Impossibile leggere il file.')), {once:true});
    preview.preload='metadata';
    preview.src=url;
  });
}

async function upload(input) {
  const {upload:path,mode}=input.dataset;
  const files=[...input.files];
  if (!files.length || state.busy) return;
  const listLimit = path.startsWith('lookbook.') ? 3 : state.section==='products' ? 30 : 40;
  if (mode==='list' && pathValue(path).length+files.length>listLimit) {
    input.value='';
    return notify('Limite: '+listLimit+' foto per questa sezione.','error');
  }
  const unlock=lockEditor();
  const scroll=scrollY;
  notify('Caricamento in corso…');
  const results=[];
  let error;
  try {
    for (const file of files) {
      const isVideo=mode==='video'||mode==='home-video';
      const allowed=isVideo?file.type==='video/mp4':mediaTypes.split(',').includes(file.type);
      if (!allowed) throw new Error(isVideo?'Seleziona un video MP4.':'Seleziona una foto JPG, PNG o WebP.');
      if (file.size > (isVideo?25:12)*1024*1024) throw new Error(isVideo?'Il video può pesare fino a 25 MiB.':'La foto può pesare fino a 12 MiB.');
      const dimensions=await measure(file);
      if (!dimensions.width||!dimensions.height) throw new Error('Impossibile leggere le dimensioni del file.');
      const {src}=await api('media',{method:'POST',file});
      results.push({src,...dimensions});
    }
  } catch (failure) { error=failure; }
  if (results.length) {
    if (mode==='list') pathValue(path).push(...results);
    else if (mode==='video') setPath(path,{...results[0],poster:pathValue(path)?.poster ?? ''});
    else if (mode==='image'||mode==='home-video') setPath(path,results[0].src);
    else setPath(path,results[0]);
    markDirty();
  }
  unlock();
  notify(error?error.message:'File caricato. Salva per aggiornare la pagina.',error?'error':'success');
  render();
  scrollTo(0,scroll);
}

app.addEventListener('input',event=>{
  const input=event.target;
  const path=input.dataset.field;
  if (input.id==='search') {
    state.search=input.value;
    document.querySelector('#records').innerHTML=displayRecords();
  } else if (path) {
    const value=input.type==='number' ? (input.value ? Number(input.value) : null)
      : path==='collection' ? input.value || null : input.value;
    setPath(path,value);
    if (path==='title'&&state.create&&!state.slugTouched) {
      state.draft.id=slugify(input.value);
      app.querySelector('[data-field=id]').value=state.draft.id;
    }
    if (path==='id') state.slugTouched=true;
    markDirty();
  }
});
app.addEventListener('change',event=>{
  if (event.target.dataset.upload) upload(event.target);
});

app.addEventListener('click',async event=>{
  const button=event.target.closest('button[data-action]');
  if (!button||state.busy) return;
  const {action,id,path,index}=button.dataset;
  if (action==='section') return select(id);
  if (action==='record') return select(state.section,id);
  if (action==='create') { state.slugTouched=false; return select(state.section,null,true); }
  if (action==='logout') {
    if(state.dirty&&!confirm('Uscire senza salvare le modifiche?')) return;
    try {
      await api('logout',{method:'POST'});
      state.dirty=false;
      loginView();
    } catch (error) { notify(error.message,'error'); }
    return;
  }
  const scroll=scrollY;
  if (action==='remove-media') setPath(path,path.endsWith('.poster')?'':null);
  if (action==='new-look') {
    if (state.draft.lookbook.length>=35) return notify('Limite: 35 outfit.','error');
    state.draft.lookbook.push({description:'',photos:[]});
  }
  if (action==='remove-look') state.draft.lookbook.splice(Number(index),1);
  if (action==='remove-frame') pathValue(path).splice(Number(index),1);
  if (action==='earlier'||action==='later') {
    const photos=pathValue(path), current=Number(index), next=current+(action==='earlier'?-1:1);
    [photos[current],photos[next]]=[photos[next],photos[current]];
  }
  markDirty();
  render();
  scrollTo(0,scroll);
});

app.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.target;
  if(form.id!=='edit'||state.busy) return;
  const fields=state.draft;
  const id=state.section==='products'?fields.id.trim().toUpperCase():fields.id;
  const route=state.section==='home'?'home':state.section+'/'+encodeURIComponent(id);
  const unlock=lockEditor();
  notify('Salvataggio in corso…');
  try {
    state.data=await api(route,{method:'PUT',body:{revision:state.data.revision,fields,create:state.create}});
    state.dirty=false;
    state.busy=false;
    select(state.section,id);
    notify('Modifiche salvate. Apri la pagina per verificarle.','success');
  } catch (error) {
    unlock();
    notify(error.message,'error');
  }
});
window.addEventListener('beforeunload',event=>{
  if (state.dirty) { event.preventDefault(); event.returnValue=''; }
});
start();
