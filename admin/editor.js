import {bodyAsJSON, json, RequestError} from './auth.js';
import {groups, publicContent, seed} from './content.js';
import {uploadPattern} from './media.js';

const collectionId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const productId = /^INF-\d{3,6}$/;
const sections = ['opening', 'sequence', 'ending'];

function text(value, limit, required = false) {
  if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) {
    throw new RequestError(400, 'Controlla i campi di testo e la loro lunghezza.');
  }
  return value.trim();
}

function year(value, optional = false) {
  if (value === null && optional) return null;
  if (!Number.isInteger(value) || value < 1900 || value > 2100) throw new RequestError(400, 'Controlla l’anno inserito.');
  return value;
}

function assetSet(root, paths = new Set()) {
  if (typeof root === 'string' && root.startsWith('/media/')) paths.add(root);
  else if (root && typeof root === 'object') Object.values(root).forEach(item => assetSet(item, paths));
  return paths;
}
const originalPaths = assetSet(seed);

function collectMedia() {
  const uploads = new Set();
  function src(value, kind) {
    if (typeof value !== 'string' || (kind === 'video') !== /\.mp4(?:\?|$)/.test(value) ||
      (!originalPaths.has(value) && !uploadPattern.test(value))) {
      throw new RequestError(400, 'Scegli un file valido da caricare.');
    }
    if (uploadPattern.test(value)) uploads.add(value.slice('/uploads/'.length));
    return value;
  }
  function frame(value) {
    if (!value || typeof value !== 'object') throw new RequestError(400, 'Foto non valida.');
    return { src:src(value.src,'image'),
      width:Number.isInteger(value.width) && value.width > 0 && value.width <= 16_384 ? value.width : undefined,
      height:Number.isInteger(value.height) && value.height > 0 && value.height <= 16_384 ? value.height : undefined,
      alt:text(value.alt ?? '', 240),
      anchor:typeof value.anchor === 'string' && /^[a-z0-9-]+$/.test(value.anchor) ? value.anchor : undefined,
    };
  }
  return {uploads, src, frame};
}

function array(value, limit) {
  if (!Array.isArray(value) || value.length > limit) throw new RequestError(400, 'Troppe foto o elementi nella lista.');
  return value;
}

export async function getState(env) {
  const row = await env.DB.prepare('SELECT revision, data FROM content WHERE id = 1').first();
  return row ? {revision:row.revision, changes:JSON.parse(row.data)}
    : {revision:0, changes:{home:null,collections:{},products:{}}};
}

async function normalize(env, url, type, id, fields, state, create) {
  const collectionList = {...seed.collections, ...state.changes.collections};
  const media = collectMedia();
  let validated;
  if (type === 'home') {
    validated = {
      title:text(fields.title, 80, true),
      description:text(fields.description, 250),
      film:media.src(fields.film,'video'),
      poster:media.src(fields.poster,'image'),
      wordmark:media.src(fields.wordmark,'image'),
    };
  } else if (type === 'collections') {
    const previous = Object.hasOwn(collectionList, id) ? collectionList[id] : null;
    if (!collectionId.test(id) || id.length > 70 || /^inf-\d+$/.test(id)) throw new RequestError(400, 'Usa un indirizzo breve, con lettere minuscole e trattini.');
    if (create && (previous || ['admin','api','media','type','uploads','404'].includes(id) ||
      (await env.ASSETS.fetch(new URL('/'+id+'.html',url))).ok)) {
      throw new RequestError(409, 'L’indirizzo è già in uso.');
    }
    if (!create && !previous) throw new RequestError(404, 'Collezione non trovata.');
    let film = null;
    if (fields.film && fields.film.src) {
      const {width,height} = fields.film;
      if (!Number.isInteger(width) || !Number.isInteger(height) || width<1 || height<1 || width>8192 || height>8192) {
        throw new RequestError(400, 'Impossibile leggere le dimensioni del video.');
      }
      film = {src:media.src(fields.film.src,'video'), poster:fields.film.poster ? media.src(fields.film.poster,'image') : '',
        width,height};
    }
    validated = {
      id,
      title:text(fields.title,110,true),
      year:year(fields.year,true),
      intro:text(fields.intro,14_000),
      end:text(fields.end,14_000),
      gallery:Object.fromEntries(sections.map(section=>[section,array(fields.gallery?.[section],40).map(media.frame)])),
      lookbook:array(fields.lookbook,35).map(look=>{
        if (!look || typeof look !== 'object') throw new RequestError(400, 'Outfit non valido.');
        const photos = array(look.photos,3).map(media.frame);
        if (!photos.length) throw new RequestError(400, 'Aggiungi almeno una foto per ogni outfit.');
        return {description:text(look.description,180),photos};
      }),
      film,
      homePreview:fields.homePreview ? media.frame(fields.homePreview) : null,
      featuredProducts:previous?.featuredProducts ?? [],
      hasRunway:previous?.hasRunway ?? false,
    };
  } else {
    if (!productId.test(id)) throw new RequestError(400, 'Usa un codice come INF-200.');
    const previous = state.changes.products[id] ?? seed.products[id];
    if (create && previous) throw new RequestError(409, 'Questo codice è già in uso.');
    if (!create && !previous) throw new RequestError(404, 'Prodotto non trovato.');
    if (!['Available','Archived'].includes(fields.status)) throw new RequestError(400, 'Seleziona uno stato valido.');
    if (!groups.includes(fields.group)) throw new RequestError(400, 'Seleziona un tipo di capo.');
    if (fields.collection !== null && (typeof fields.collection !== 'string' || !Object.hasOwn(collectionList, fields.collection))) {
      throw new RequestError(400, 'La collezione selezionata non esiste.');
    }
    const gallery = array(fields.gallery,30).map(media.frame);
    if (!gallery.length) throw new RequestError(400, 'Aggiungi almeno una foto del capo.');
    const cover = fields.cover ? media.frame(fields.cover) : gallery[0];
    const sameSecond = previous?.gallery[1]?.src === gallery[1]?.src;
    validated = {
      id, name:text(fields.name,120,true), year:year(fields.year), collection:fields.collection,
      legacySeries:fields.collection === null && previous?.collection === null ? previous.legacySeries : '',
      status:fields.status, group:fields.group, materials:text(fields.materials,320), origin:text(fields.origin,140),
      gallery, cover,
      alternate:gallery[1] ? (sameSecond && previous.alternate ? previous.alternate : gallery[1].src) : null,
    };
  }
  if (media.uploads.size) {
    const count = await env.DB.prepare('SELECT COUNT(*) AS count FROM uploaded_media WHERE key IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify([...media.uploads])).first('count');
    if (count !== media.uploads.size) throw new RequestError(400, 'Un file selezionato non è stato caricato.');
  }
  return validated;
}

export async function saveContent(request, url, env, type, id) {
  const {revision, fields, create} = await bodyAsJSON(request);
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new RequestError(400, 'Dati mancanti.');
  const state = await getState(env);
  if (revision !== state.revision) throw new RequestError(409, 'Il contenuto è cambiato in un’altra scheda. Ricarica prima di salvare.');
  const value = await normalize(env, url, type, id, fields, state, create === true);
  if (type === 'home') state.changes.home = value;
  else state.changes[type][id] = value;
  const data = JSON.stringify(state.changes);
  if (new TextEncoder().encode(data).length > 1_800_000) throw new RequestError(413, 'Lo spazio per i contenuti testuali è esaurito.');
  const result = await env.DB.prepare(`INSERT INTO content VALUES (1, 1, ?)
    ON CONFLICT(id) DO UPDATE SET revision = content.revision + 1, data = excluded.data
    WHERE content.revision = ?`)
    .bind(data,revision).run();
  if (!result.meta.changes) throw new RequestError(409, 'Il contenuto è cambiato in un’altra scheda. Ricarica prima di salvare.');
  return json({revision:revision+1, ...publicContent(state.changes)});
}
