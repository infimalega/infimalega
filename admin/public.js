import {collectionURL, productURL, coverFor, publicContent, seed} from './content.js';
import {getState} from './editor.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[char]);
const img = (frame, alt = '') =>
  `<img src="${escape(frame.src)}" alt="${escape(alt)}" draggable="false" loading="lazy" decoding="async"${frame.width && frame.height ? ` width="${frame.width}" height="${frame.height}"` : ''}>`;
const nav = `<header class="site-header inner-header">
  <a class="site-mark" href="/index.html#film" aria-label="Infimalega, back to the homepage">
    <img draggable="false" src="/media/portfolio/croce.png" alt="" width="280" height="279">
  </a>
  <nav class="site-nav" aria-label="Main navigation">
    <a href="/index.html#collezioni">Collections</a><a href="/shop.html">Archive</a><a href="/about.html">About</a><a href="/contatti.html">Contact</a>
  </nav>
</header>`;
const back = `<a class="editorial-back" href="/index.html#collezioni"><span aria-hidden="true">←</span> Collections</a>`;

function collectionName(product, collections) {
  return collections.find(collection => collection.id === product.collection)?.title
    || product.legacySeries || 'Unassigned';
}

function card(product) {
  const name = escape(product.name);
  const href = productURL(product.id);
  return `<article class="shop-card" id="${product.id.toLowerCase()}">
    <a class="shop-card-preview" href="${href}" aria-label="View ${name}">
      <figure class="shop-card-photo${product.alternate ? ' shop-card-photo--swap' : ''}">
        <img class="shop-card-cover" src="${escape(product.cover.src)}" alt="" draggable="false" loading="lazy" decoding="async">
        ${product.alternate ? `<img class="shop-card-alternate" src="${escape(product.alternate)}" alt="" draggable="false" loading="lazy" decoding="async">` : ''}
      </figure>
    </a>
    <div class="shop-card-info">
      <p class="shop-code">${product.id} <span aria-hidden="true">·</span> ${product.year}</p>
      <h2><a class="shop-card-link" href="${href}">${name}</a></h2>
      <p class="shop-status" data-status="${product.status.toLowerCase()}">${product.status}</p>
    </div>
  </article>`;
}

function photoLink(frame, alt) {
  return `<a href="${escape(frame.src)}" data-photo${frame.anchor ? ` id="${escape(frame.anchor)}"` : ''}>${img(frame, alt)}</a>`;
}

function productPage(product, collections) {
  const facts = [
    ['Year', product.year], ['Collection', collectionName(product, collections)],
    ['Materials', product.materials], ['Origin',product.origin], ['Status',product.status],
  ].filter(([,value])=>value).map(([label,value])=>`<dt>${label}</dt><dd>${escape(value)}</dd>`).join('');
  return `<main class="shop-content shop-item">
    <div class="shop-item-top"><header><p class="shop-code">${product.id}</p><h1 class="code-title--large">${escape(product.name)}</h1></header>
      <dl class="shop-item-facts">${facts}</dl>
    </div>
    <div class="shop-item-gallery" data-gallery aria-label="${escape(product.name)}">
      ${product.gallery.map((frame,index)=>photoLink(frame, product.name + ', photo ' + (index+1))).join('')}
    </div>
    <nav class="shop-item-links" aria-label="Piece links">
      <a href="/shop.html#${product.id.toLowerCase()}"><span aria-hidden="true">←</span> Archive</a>
      <a href="/contatti.html">Contact us about this piece</a>
    </nav>
  </main>`;
}

function archiveCallout(collection, products) {
  const featured = collection.featuredProducts.map(id=>products.find(product=>product.id===id)).filter(Boolean);
  for (const product of products) {
    if (featured.length >= 3) break;
    if (product.collection===collection.id && !featured.includes(product)) featured.push(product);
  }
  return `<div class="editorial-archive-callout">
    <a class="editorial-archive-link" href="/shop.html">View the archive</a>
    ${featured.length ? `<ul class="editorial-archive-pieces" aria-label="Pieces from this collection">${featured.map(product=>
      `<li><a href="${productURL(product.id)}">${img(product.cover)}<span>${escape(product.name)}</span></a></li>`).join('')}</ul>` : ''}
  </div>`;
}

function filmMarkup(collection) {
  const film = collection.film;
  const title = escape(collection.title);
  if (!film) return '';
  return `<figure class="collection-film" style="--film-ratio: ${film.width} / ${film.height}">
    <video autoplay muted loop playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noremoteplayback"
      draggable="false" preload="auto"${film.poster ? ` poster="${escape(film.poster)}"` : ''} width="${film.width}" height="${film.height}" aria-label="Film for the ${title} collection">
      <source src="${escape(film.src)}" type="video/mp4">
    </video>
    <button class="film-sound" type="button" aria-label="Film audio" aria-pressed="false" hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <path d="M3 9h4l5-4v14l-5-4H3z"/><path class="sound-muted" d="m16 9 5 6m0-6-5 6"/><path class="sound-audible" d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>
      </svg>
    </button>
  </figure>`;
}

function galleryMarkup(collection) {
  const grids = Object.entries(collection.gallery).filter(([,frames])=>frames.length).map(([section,frames])=>
    `<div class="editorial-grid editorial-grid--${section}">${frames.map(frame=>photoLink(frame, frame.alt || collection.title)).join('')}</div>`).join('');
  return grids ? `<div role="group" data-gallery aria-label="${escape(collection.title)}">${grids}</div>` : '';
}

function lookbookMarkup(collection) {
  if (!collection.lookbook.length) return '';
  const looks = collection.lookbook.map((look,index)=>{
    const label = 'Outfit ' + String(index+1).padStart(2,'0');
    return `<figure class="lookbook-strip" data-gallery aria-label="${label}">
      <div class="lookbook-frames">${look.photos.map((frame,index)=>{
        const thumb = frame.src.startsWith('/media/') ? '/media/lookbook/thumb/' + frame.src.split('/').at(-1) : frame.src;
        return `<a href="${escape(frame.src)}" data-photo><img src="${escape(thumb)}" alt="${escape(look.description || label)}, photo ${index+1} of ${look.photos.length}" width="240" height="300" draggable="false" loading="lazy" decoding="async"></a>`;
      }).join('')}</div>
      <figcaption>${label}</figcaption>
    </figure>`;
  }).join('');
  return `<section id="lookbook" class="lookbook" aria-labelledby="lookbook-title"><h2 id="lookbook-title">Lookbook</h2><div class="lookbook-grid">${looks}</div></section>`;
}

function editableCollection(collection, products) {
  const displayTitle = collection.title === seed.collections[collection.id]?.title
    ? ({'amore-tossico':'AMORE TOSSICO','street-study':'/Street Study','cuvee-semaine':'(Cuvée Semaine)'}[collection.id] ?? collection.title)
    : collection.title;
  const runway = collection.hasRunway ? `<div class="editorial-runway" id="sfilata">
    <select class="runway-menu" aria-label="Runway. Select an option to open the gallery." hidden></select>
    <a class="editorial-back" href="/${collection.id}-sfilata.html">Runway</a>
  </div>` : '';
  const copy = [collection.intro,collection.end].flatMap(text=>text.split(/\n\s*\n/)).filter(text=>text.trim())
    .map(text=>`<p>${escape(text)}</p>`).join('');
  return `${collection.film ? '' : nav}
  <main class="editorial editorial--${collection.id}" aria-label="${escape(collection.title)}">
    ${filmMarkup(collection)}${collection.film ? nav : ''}
    <div class="editorial-heading">
      <div class="editorial-nav">${back}${collection.lookbook.length ? '<a class="editorial-back" href="#lookbook">Lookbook <span aria-hidden="true">↓</span></a>' : ''}</div>
      <h1 id="editorial-title" class="editorial-title">${escape(displayTitle)}</h1>
      ${collection.year ? `<p class="editorial-year">${collection.year}</p>` : ''}
      ${copy ? `<div class="editorial-copy">${copy}</div>` : ''}
    </div>
    ${galleryMarkup(collection)}${runway}${lookbookMarkup(collection)}${archiveCallout(collection,products)}
  </main>`;
}

function html(inner, element) { element.setInnerContent(inner,{html:true}); }
function replace(response, handlers) {
  const rewriter = new HTMLRewriter();
  for (const [selector, element] of Object.entries(handlers)) rewriter.on(selector, {element});
  const result = rewriter.transform(response);
  const headers = new Headers(result.headers);
  for (const name of ['Content-Length','ETag','Last-Modified']) headers.delete(name);
  headers.set('Cache-Control','no-store');
  headers.set('X-Infimalega-Live','1');
  return new Response(result.body,{status:result.status,headers});
}

function homePage(response, home, collections, changes) {
  const items = collections.map(collection=>`<a href="${collectionURL(collection.id)}">${escape(collection.title)}</a>`);
  const previews = collections.flatMap(collection=>{
    const cover = collection.homePreview ?? (!Object.hasOwn(seed.collections,collection.id) ? coverFor(collection) : null);
    return cover ? [{href:collectionURL(collection.id),image:cover.src,ratio:cover.width/cover.height || .8,title:collection.title}] : [];
  });
  const handlers = {};
  if (Object.keys(changes.collections).length) {
    handlers['.collection-index ul'] = element=>html(items.map(item=>'<li>'+item+'</li>').join(''),element);
    handlers['.simple-menu'] = element=>html(items.join('') + '<a href="/shop.html">Archive</a><a href="/about.html">About</a><a href="/contatti.html">Contact</a><a href="/privacy.html">privacy</a><a href="/legal.html">legal</a>',element);
  }
  if (previews.length) handlers['#film-stage'] = element=>element.setAttribute('data-admin-frames',JSON.stringify(previews));
  if (changes.home) {
    Object.assign(handlers,{
      title:element=>element.setInnerContent(home.title),
      'meta[name=description]':element=>element.setAttribute('content',home.description),
      '#thermal-still':element=>element.setAttribute('src',home.poster),
      '#thermal-film':element=>element.setAttribute('poster',home.poster),
      '#thermal-film source':element=>element.setAttribute('src',home.film),
      '.entry-word':element=>{element.setAttribute('src',home.wordmark);element.setAttribute('alt',home.title);},
      'link[rel=preload][as=image]':element=>{
        const src = element.getAttribute('href');
        if (src === seed.home.poster.slice(1)) element.setAttribute('href',home.poster);
        if (src === seed.home.wordmark.slice(1)) element.setAttribute('href',home.wordmark);
      },
    });
  }
  return Object.keys(handlers).length ? replace(response,handlers) : response;
}

function asset(env, origin, path) {
  return env.ASSETS.fetch(new URL(path,origin));
}

export async function servePublic(request, url, env) {
  if (!['GET','HEAD'].includes(request.method)) return env.ASSETS.fetch(request);
  const path = url.pathname;
  const match = /^\/([a-z0-9-]+?)(?:\.html)?$/.exec(path);
  const slug = path === '/' ? 'index' : match?.[1];
  if (!slug) return env.ASSETS.fetch(request);

  const lookup = '/'+slug+'.html';
  const shop = /^inf-\d{3,6}$/.test(slug);
  const collectionCandidate = Object.hasOwn(seed.collections,slug) || !['about','blog','contatti','da-vicino','privacy','privacy-it','legal','legal-it','404'].includes(slug);
  if (!shop && !collectionCandidate) return asset(env,url.origin,lookup);
  const {changes} = await getState(env);
  const {home, collections, products} = publicContent(changes);
  const productChanges = Object.keys(changes.products).length > 0;
  let response;
  if (slug === 'index') {
    response = homePage(await asset(env,url.origin,lookup),home,collections,changes);
  } else if (slug === 'shop' && productChanges) {
    response = replace(await asset(env,url.origin,lookup),{'.shop-grid':element=>html(products.map(card).join(''),element)});
  } else if (slug === 'archivio' && productChanges) {
    const rows = products.map(product=>`<tr><td>${product.id}</td><th scope="row"><a href="${productURL(product.id)}">${escape(product.name)}</a></th><td>${product.year}</td><td>${escape(product.materials)}</td></tr>`).join('');
    response = replace(await asset(env,url.origin,lookup),{tbody:element=>html(rows,element)});
  } else if (slug === 'serie' && Object.keys(changes.collections).length) {
    response = replace(await asset(env,url.origin,lookup),{'.triptych':element=>html(collections.map(collection=>{
      const cover=coverFor(collection), title=escape(collection.title), href=collectionURL(collection.id);
      return `<figure>${cover ? `<a href="${href}">${img(cover,collection.title)}</a>` : ''}<figcaption><a href="${href}">${title}</a></figcaption></figure>`;
    }).join(''),element)});
  } else if (shop) {
    const product = products.find(item=>item.id.toLowerCase()===slug);
    if (product && (Object.hasOwn(changes.products,product.id) || Object.hasOwn(changes.collections,product.collection))) {
      const template = Object.hasOwn(seed.products,product.id) ? lookup : '/inf-135.html';
      response = replace(await asset(env,url.origin,template),{
        title:element=>element.setInnerContent(product.name+' · Infimalega'),
        'main.shop-item':element=>element.replace(productPage(product,collections),{html:true}),
      });
    }
  } else {
    const index = collections.findIndex(collection=>collection.id===slug);
    if (index >= 0) {
      const collection=collections[index], next=collections[index+1];
      const edited=Object.hasOwn(changes.collections,slug);
      const shouldUpdateNext = Boolean(next && Object.hasOwn(changes.collections,next.id));
      if (edited || productChanges || shouldUpdateNext) {
        const template = Object.hasOwn(seed.collections,slug) ? lookup : '/street-study.html';
        const raw = await asset(env,url.origin,template);
        const handlers = {
          '.editorial-next':element=>{
            if (!next) return element.remove();
            element.setAttribute('href',collectionURL(next.id));
            html(escape(next.title)+' <span aria-hidden="true">→</span>',element);
          },
        };
        if (edited) {
          handlers.title = element=>element.setInnerContent(collection.title+' · Infimalega');
          handlers['body > .inner-header'] = element=>element.remove();
          handlers['main.editorial'] = element=>element.replace(editableCollection(collection,products),{html:true});
          if (!Object.hasOwn(seed.collections,slug)) handlers['.editorial-footer'] = element=>
            html(back+(next ? `<a class="editorial-next" href="${collectionURL(next.id)}">${escape(next.title)} <span aria-hidden="true">→</span></a>` : ''),element);
        } else if (productChanges) {
          handlers['.editorial-archive-callout'] = element=>element.replace(archiveCallout(collection, products),{html:true});
        }
        response = replace(raw,handlers);
      }
    }
  }

  response ??= await asset(env,url.origin,lookup);
  if (request.method === 'HEAD') return new Response(null,{status:response.status,headers:response.headers});
  return response;
}
