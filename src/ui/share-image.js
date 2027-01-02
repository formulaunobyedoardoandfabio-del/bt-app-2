// Immagini da condividere (Wrapped, Fanta Oscar): sul telefono il file va nella cache dell'app e si apre il menu di
// Android (Filesystem + Share di Capacitor, condividi o salva dove vuoi); sul sito la condivisione del browser coi file,
// altrimenti si scarica. 12/12: tolto da src/wrapped/Wrapped.jsx per usarlo anche nel Fanta Oscar.
export const blobToB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(b); });
export const native = () => { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } };
export const plug = k => { try { return window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins[k] : null; } catch (e) { return null; } };

export async function nativeShare(blob, name, title) {
  const FS = plug("Filesystem"), SH = plug("Share");
  if (!FS || !SH) throw new Error("plugin");
  const w = await FS.writeFile({ path: name, data: await blobToB64(blob), directory: "CACHE" });
  const uri = w && w.uri ? w.uri : (await FS.getUri({ path: name, directory: "CACHE" })).uri;
  await SH.share({ title, files: [uri], dialogTitle: title });
}

// Download classico (sito), l'indirizzo temporaneo si libera dopo qualche secondo.
export function downloadBlob(blob, name) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
}

// Condividi un'immagine: "shared" (menu del telefono o del browser), "cancel", "saved" (scaricata) o "fail".
export async function shareImage(blob, name, title) {
  if (native()) {
    try { await nativeShare(blob, name, title); return "shared"; } catch (e) { return /cancel/i.test(String(e && e.message)) ? "cancel" : "fail"; }
  }
  const f = typeof File === "function" ? new File([blob], name, { type: blob.type || "image/png" }) : null;
  if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title }); return "shared"; } catch (e) { if (e && e.name === "AbortError") return "cancel"; }
  }
  downloadBlob(blob, name);
  return "saved";
}
