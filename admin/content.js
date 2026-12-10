import editorial from '../editorial.json';
import catalog from '../catalog.json';
import cutouts from '../shop_cutouts.json';

export const groups = ['shirts', 'layers', 'bottoms', 'accessories'];
const files = {
  home: {
    title: 'Infimalega',
    description: 'Films, collections, archive and contact details for Infimalega, an independent fashion project founded in Naples.',
    film: '/media/portfolio/proiettore-aura-radiale-web.mp4',
    poster: '/media/portfolio/proiettore-aura-radiale.jpg',
    wordmark: '/media/portfolio/infimalega.png',
  },
  amoreFilm: { asset: 'media/portfolio/amore-tossico-film', width: 1280, height: 720 },
};
const assetPath = src => '/' + src;
const frame = ({src, width, height, alt, anchor}) => ({src: assetPath(src), width, height, alt, anchor});
const cutoutFrame = photo => frame(cutouts[photo.src] ?? photo);

function openingFilm(entry) {
  const film = entry.id === 'amore-tossico' ? files.amoreFilm : entry.film;
  if (!film) return null;
  const posterSuffix = entry.id === 'cuvee-semaine' ? '-opening.jpg' : '.jpg';
  return { src: assetPath(film.asset + '.mp4?v=audio-1'), poster: assetPath(film.asset + posterSuffix),
    width: film.width, height: film.height };
}

const collections = editorial.map(entry => ({
  id: entry.id,
  title: entry.title,
  year: entry.year ?? null,
  intro: entry.copy?.intro?.join(' ') ?? 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  end: entry.copy?.end?.join(' ') ?? 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  film: openingFilm(entry),
  gallery: Object.fromEntries(['opening', 'sequence', 'ending'].map(section => [section, (entry[section] ?? []).map(frame)])),
  lookbook: (entry.lookbook ?? []).map(look => ({description: look.description, photos: look.photos.map(src => ({src: assetPath(src)}))})),
  featuredProducts: entry.featuredProducts ?? [],
  hasRunway: Boolean(entry.runway?.length),
  homePreview: null,
}));

const products = catalog.products.map(record => ({
  id: record.id,
  name: record.name,
  year: Number(record.year),
  collection: collections.find(entry => entry.title === record.series)?.id ?? null,
  legacySeries: collections.some(entry => entry.title === record.series) ? '' : (record.series ?? ''),
  status: record.status,
  group: record.garmentGroup ?? 'shirts',
  materials: record.detailMaterials || record.materials,
  origin: record.origin ?? '',
  cover: { src: '/media/shop-previews/' + record.id.toLowerCase() + '-front.webp', width: 640, height: 800 },
  gallery: (record.statusPhotos?.length ? record.statusPhotos : [{src: record.src}]).map(cutoutFrame),
}));

export const seed = {
  home: files.home,
  collections: Object.fromEntries(collections.map(item => [item.id, item])),
  products: Object.fromEntries(products.map(item => [item.id, {
    ...item, alternate: item.gallery.length > 1 ?
      '/media/shop-previews/' + item.id.toLowerCase() + '-back.webp' : null,
  }])),
};

export const collectionURL = id => '/' + id + '.html';
export const productURL = id => '/' + id.toLowerCase() + '.html';

export function publicContent(changes) {
  const collectionList = Object.values({ ...seed.collections, ...changes.collections });
  const productList = Object.values({ ...seed.products, ...changes.products });
  return {
    home: changes.home ?? seed.home,
    collections: collectionList,
    products: productList.sort((left, right) => groups.indexOf(left.group) - groups.indexOf(right.group)),
  };
}

export function coverFor(collection) {
  return collection.homePreview ?? collection.gallery.opening[0] ?? collection.gallery.sequence[0]
    ?? collection.gallery.ending[0] ?? collection.lookbook[0]?.photos[0];
}
