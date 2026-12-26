/** Fotos de la obra en IndexedDB, achicadas: no caben en localStorage. */
export interface Foto { id?: number; casa: string; tarea: string; f: string; b: Blob }
const pide = <T>(r: IDBRequest<T>) => new Promise<T>((si, no) => { r.onsuccess = () => si(r.result); r.onerror = () => no(r.error) });
let db: Promise<IDBDatabase> | null = null;
const abre = () => db ??= new Promise<IDBDatabase>((si, no) => { const r = indexedDB.open('cabanas-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true }).createIndex('casa', 'casa'); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error) }).catch(e => { db = null; throw e });
const caja = async (m: IDBTransactionMode) => (await abre()).transaction('fotos', m).objectStore('fotos');
/** Se resuelve cuando la foto ya quedó escrita. */
export async function guarda(x: Foto) { const t = (await abre()).transaction('fotos', 'readwrite'); t.objectStore('fotos').add(x); await new Promise<void>((si, no) => { t.oncomplete = () => si(); t.onerror = t.onabort = () => no(t.error) }) }
export const borra = async (id: number) => pide((await caja('readwrite')).delete(id));
export const de = async (casa: string): Promise<Foto[]> => pide((await caja('readonly')).index('casa').getAll(casa));
/** Lado mayor de 1.600 px, JPEG: cerca de 300 kB. */
export async function achica(a: Blob): Promise<Blob> {
  const i = await createImageBitmap(a, { imageOrientation: 'from-image' }), q = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * q)); c.height = Math.max(1, Math.round(i.height * q)); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); i.close();
  return new Promise((si, no) => c.toBlob(b => b ? si(b) : no(new Error('foto')), 'image/jpeg', .75));
}
