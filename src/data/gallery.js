// Galería generada automáticamente desde
//   src/assets/galeria/<Etiqueta>/<Nombre del evento - Ubicación>/<n>.webp
// (esos archivos los crea `npm run galeria` a partir de galeria-originales/).
// Un prefijo numérico en la etiqueta ("1 Ferias") o en el álbum sirve para ordenar y no se
// muestra. En los álbumes es la fecha y el orden dentro del día: "2026103001 Pregón…".
// Los álbumes con enlace.txt llevan botón a la publicación.

const files = import.meta.glob('../assets/galeria/*/*/*.webp', { eager: true, import: 'default', query: '?url' });

const linkFiles = import.meta.glob('../assets/galeria/*/*/enlace.txt', { eager: true, import: 'default', query: '?raw' });

const NETWORKS = {
    Facebook: /(^|\.)(facebook\.com|fb\.com|fb\.watch)$/,
    Instagram: /(^|\.)instagram\.com$/,
    TikTok: /(^|\.)tiktok\.com$/,
    YouTube: /(^|\.)(youtube\.com|youtu\.be)$/,
    X: /(^|\.)(x\.com|twitter\.com)$/,
    LinkedIn: /(^|\.)linkedin\.com$/,
};

function parseLinks(text = '') {
    return text.split(/\s+/).filter((url) => /^https?:\/\//.test(url)).map((url) => {
        const host = url.split('/')[2].toLowerCase();
        const network = Object.keys(NETWORKS).find((name) => NETWORKS[name].test(host));
        return { url, label: network ? `Ver más en ${network}` : 'Ver la publicación' };
    });
}

const stripOrder = (s) => s.replace(/^\d+[\s._-]+/, '');
const collator = new Intl.Collator('es', { numeric: true });

const albumsByKey = new Map();

for (const [path, src] of Object.entries(files)) {
    if (path.endsWith('.thumb.webp')) continue;
    const [, tagDir, albumDir, file] = path.match(/galeria\/([^/]+)\/([^/]+)\/(.+)\.webp$/);
    const key = `${tagDir}/${albumDir}`;

    if (!albumsByKey.has(key)) {
        const parts = albumDir.split(' - ');
        const location = parts.length > 1 ? parts.pop() : '';
        albumsByKey.set(key, {
            id: key,
            tagKey: tagDir,
            tag: stripOrder(tagDir),
            title: stripOrder(parts.join(' - ')),
            order: Number(albumDir.match(/^(\d+)[\s._-]/)?.[1] ?? Number.MAX_SAFE_INTEGER),
            location,
            photos: [],
        });
    }
    albumsByKey.get(key).photos.push({
        id: path,
        sortKey: file,
        src,
        thumb: files[path.replace(/\.webp$/, '.thumb.webp')] ?? src,
    });
}

for (const album of albumsByKey.values()) {
    album.photos.sort((a, b) => collator.compare(a.sortKey, b.sortKey));
    album.links = parseLinks(linkFiles[`../assets/galeria/${album.id}/enlace.txt`]);
    album.cover = album.photos[0];
}

// Etiquetas ordenadas; dentro de cada una, primero los álbumes numerados y luego los de más fotos.
export const galleryTags = [...new Set([...albumsByKey.values()].map((a) => a.tagKey))]
    .sort(collator.compare)
    .map((tagKey) => {
        const albums = [...albumsByKey.values()]
            .filter((a) => a.tagKey === tagKey)
            .sort((a, b) => a.order - b.order || b.photos.length - a.photos.length || collator.compare(a.title, b.title));
        return { title: stripOrder(tagKey), albums };
    });

export const galleryAlbums = galleryTags.flatMap((t) => t.albums);

export const galleryPhotoCount = galleryAlbums.reduce((n, a) => n + a.photos.length, 0);
