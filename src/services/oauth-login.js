// 30/11 (Edoardo: "metti la possibilità di accedere con Google, con GitHub"). Accesso con Google e GitHub per
// Firebase Authentication (SDK compat dell'app).
// - Nell'APK: il plugin nativo @capacitor-firebase/authentication (skipNativeAuth: true in capacitor.config.json) fa
//   scegliere l'account con le finestre di Android e ci dà i gettoni; con quelli si entra nell'SDK web
//   (signInWithCredential), così tutto il resto dell'app resta uguale. Dentro la WebView i popup di Google non vanno.
// - Sul sito (e nelle prove): signInWithPopup dell'SDK web.
// Configurazione da fare una volta (Edoardo): Firebase → Authentication → Metodo di accesso → Google e GitHub attivi
// (GitHub: app OAuth su github.com con l'indirizzo di ritorno che dà Firebase); impronte SHA-1/SHA-256 dell'app
// Android in Firebase; google-services.json nuovo in resources/.
const PROVIDERS = ["google.com", "github.com"];

function createOAuth({ plugin = () => null, native = () => false, fb = () => (typeof window !== "undefined" ? window.firebase : null) } = {}) {
  const P = () => { try { return plugin(); } catch (e) { return null; } };
  const F = () => { const f = fb(); return f && f.auth ? f : null; };
  function available() {
    if (P()) return true;
    // Nell'APK senza il plugin (build senza google-services.json) i popup nella WebView non funzionano: tasti nascosti.
    try { if (native()) return false; } catch (e) {}
    // Sul sito l'SDK di Authentication arriva solo al primo accesso: prima di allora i tasti ci sono.
    const f = F();
    return !f || !!(f.auth.GoogleAuthProvider && f.auth.GithubAuthProvider);
  }
  function webProvider(provider) {
    const f = F();
    const p = provider === "google.com" ? new f.auth.GoogleAuthProvider() : new f.auth.GithubAuthProvider();
    if (provider === "github.com" && p.addScope) p.addScope("user:email");   // senza, l'email può mancare
    if (provider === "google.com" && p.setCustomParameters) p.setCustomParameters({ prompt: "select_account" });
    return p;
  }
  // Nell'APK: finestra nativa, poi la credenziale per l'SDK web. null = non nell'APK.
  async function nativeCredential(provider) {
    const p = P();
    if (!p) return null;
    const r = provider === "google.com" ? await p.signInWithGoogle() : await p.signInWithGithub({ scopes: ["user:email"] });
    const c = r && r.credential;
    if (!c || !(c.idToken || c.accessToken)) throw Object.assign(new Error("cancelled"), { code: "auth/user-cancelled" });
    const f = F();
    return provider === "google.com"
      ? f.auth.GoogleAuthProvider.credential(c.idToken || null, c.accessToken || null)
      : f.auth.GithubAuthProvider.credential(c.accessToken);
  }
  async function signIn(auth, provider) {
    if (!PROVIDERS.includes(provider)) throw Object.assign(new Error("provider"), { code: "auth/operation-not-allowed" });
    const cred = await nativeCredential(provider);
    if (cred) return auth.signInWithCredential(cred);
    return auth.signInWithPopup(webProvider(provider));
  }
  // Prima di eliminare l'account Firebase vuole un accesso recente: si conferma con lo stesso provider.
  async function reauth(auth, user, provider) {
    const cred = await nativeCredential(provider);
    if (cred) return user.reauthenticateWithCredential(cred);
    return user.reauthenticateWithPopup(webProvider(provider));
  }
  // Esce anche dalla sessione nativa di Google, così la volta dopo si sceglie di nuovo l'account.
  async function signOut() {
    const p = P();
    if (p && p.signOut) { try { await p.signOut(); } catch (e) {} }
  }
  return { available, signIn, reauth, signOut };
}

module.exports = { createOAuth, PROVIDERS };
