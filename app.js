const SUPABASE_URL = "https://nmhnsfcgwenldmvizdrh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_mWaVdiB45ymbAg49L8n45w_Hwu6mi6j";

const BUCKET_NAME = "arquivos";
const TABLE_NAME = "arquivos";
const CHAT_TABLE = "mensagens_chat";
const PROFILES_TABLE = "perfis";
const LIKES_TABLE = "perfil_likes";
const DM_REQ_TABLE = "dm_requests";
const DM_MSG_TABLE = "dm_messages";

const LOCAL_TOKENS_KEY = "mural_meus_arquivos_tokens";
const LOCAL_CHAT_TOKENS_KEY = "mural_meus_chat_tokens";
const LOCAL_ADMIN_KEY = "mural_admin_ativo_v3";
const LOCAL_ACCOUNT_KEY = "mural_conta_logada_v1";
const LOCAL_SITE_UNLOCKED_KEY = "mural_site_desbloqueado_v1";

const SENHA_SITE_HASH = "4cd30640d9cae8bf7e5b2272cb66664bca3440e45e1689b220edf2814c56d0a3";
const SENHA_ADMIN_HASH = "b9b9d96bbbfc513fe4a772d82a8163eccf018de1dbba968ab7e6d7775cb50c5c";

const memoryStorage = new Map();

function storageGet(key) {
  try {
    const val = window.localStorage.getItem(key);
    if (val !== null) return val;
  } catch {}
  return memoryStorage.has(key) ? memoryStorage.get(key) : null;
}

function storageSet(key, value) {
  memoryStorage.set(key, String(value));
  try {
    window.localStorage.setItem(key, String(value));
  } catch {}
}

function storageRemove(key) {
  memoryStorage.delete(key);
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

async function sha256Hex(texto) {
  const data = new TextEncoder().encode(texto);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// State
let currentUser = null;
let todosArquivos = [];
let todasMensagensChat = [];
let abaAtual = "home";
let chatSubAba = "universal";
let activeDmPeer = null;
let realtimeIniciado = false;
let chatRealtimeIniciado = false;
let dmRealtimeIniciado = false;

// DOM refs
const siteGate = document.getElementById("siteGate");
const formSiteGate = document.getElementById("formSiteGate");
const inputSitePass = document.getElementById("inputSitePass");
const siteGateError = document.getElementById("siteGateError");

const authGate = document.getElementById("authGate");
const authTabLogin = document.getElementById("authTabLogin");
const authTabRegister = document.getElementById("authTabRegister");
const formAuthLogin = document.getElementById("formAuthLogin");
const formAuthRegister = document.getElementById("formAuthRegister");
const loginHandle = document.getElementById("loginHandle");
const loginPass = document.getElementById("loginPass");
const regDisplayName = document.getElementById("regDisplayName");
const regHandle = document.getElementById("regHandle");
const regPass = document.getElementById("regPass");
const authError = document.getElementById("authError");
const restoreGate = document.getElementById("restoreGate");
const restoreTitle = document.getElementById("restoreTitle");
const restoreDesc = document.getElementById("restoreDesc");
const btnRestoreAccount = document.getElementById("btnRestoreAccount");
const btnCancelRestore = document.getElementById("btnCancelRestore");
const btnDeactivateAccount = document.getElementById("btnDeactivateAccount");
const btnDeleteAccount = document.getElementById("btnDeleteAccount");

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🥵", "🔥"];
let pendingRestoreProfile = null;
let openMenuKey = null;
let profilesCache = {};
let dmMessagesCache = [];
let replyingGlobal = null;
let replyingDm = null;

const globalReplyBar = document.getElementById("globalReplyBar");
const globalReplyAuthor = document.getElementById("globalReplyAuthor");
const globalReplyContent = document.getElementById("globalReplyContent");
const btnCancelGlobalReply = document.getElementById("btnCancelGlobalReply");

const dmReplyBar = document.getElementById("dmReplyBar");
const dmReplyAuthor = document.getElementById("dmReplyAuthor");
const dmReplyContent = document.getElementById("dmReplyContent");
const btnCancelDmReply = document.getElementById("btnCancelDmReply");

const logoTitulo = document.getElementById("logoTitulo");
const btnAdminBadge = document.getElementById("btnAdminBadge");
const btnHeaderPerfil = document.getElementById("btnHeaderPerfil");
const headerAvatarWrap = document.getElementById("headerAvatarWrap");
const headerUserLabel = document.getElementById("headerUserLabel");
const btnAbrirUpload = document.getElementById("btnAbrirUpload");

const tabHome = document.getElementById("tabHome");
const tabChat = document.getElementById("tabChat");
const tabPerfil = document.getElementById("tabPerfil");
const viewHome = document.getElementById("viewHome");
const viewChat = document.getElementById("viewChat");
const viewPerfil = document.getElementById("viewPerfil");

const statusMsg = document.getElementById("statusMsg");
const inputBusca = document.getElementById("inputBusca");
const filtroTipo = document.getElementById("filtroTipo");
const galeria = document.getElementById("galeria");

// Upload modal
const modalUpload = document.getElementById("modalUpload");
const btnFecharModal = document.getElementById("btnFecharModal");
const formUpload = document.getElementById("formUpload");
const inputArquivo = document.getElementById("inputArquivo");
const dropzone = document.getElementById("dropzone");
const labelArquivo = document.getElementById("labelArquivo");
const inputTitulo = document.getElementById("inputTitulo");
const inputDescricao = document.getElementById("inputDescricao");
const uploadAuthorLabel = document.getElementById("uploadAuthorLabel");
const btnEnviar = document.getElementById("btnEnviar");
const progressoTexto = document.getElementById("progressoTexto");

// Lightbox
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const btnFecharLightbox = document.getElementById("btnFecharLightbox");

// Chat Universal
const chatSubUniversal = document.getElementById("chatSubUniversal");
const chatSubDm = document.getElementById("chatSubDm");
const dmBadgeCount = document.getElementById("dmBadgeCount");
const chatRoomUniversal = document.getElementById("chatRoomUniversal");
const chatRoomDm = document.getElementById("chatRoomDm");
const chatCurrentUser = document.getElementById("chatCurrentUser");
const chatMessages = document.getElementById("chatMessages");
const formChatSend = document.getElementById("formChatSend");
const inputChatMessage = document.getElementById("inputChatMessage");
const btnChatSend = document.getElementById("btnChatSend");

// DM
const formDmSearch = document.getElementById("formDmSearch");
const inputDmSearch = document.getElementById("inputDmSearch");
const dmSearchResult = document.getElementById("dmSearchResult");
const dmPendingList = document.getElementById("dmPendingList");
const dmFriendsList = document.getElementById("dmFriendsList");
const dmEmptyState = document.getElementById("dmEmptyState");
const dmActiveChat = document.getElementById("dmActiveChat");
const dmPeerAvatar = document.getElementById("dmPeerAvatar");
const dmPeerName = document.getElementById("dmPeerName");
const dmPeerHandle = document.getElementById("dmPeerHandle");
const btnDmViewProfile = document.getElementById("btnDmViewProfile");
const dmMessages = document.getElementById("dmMessages");
const formDmSend = document.getElementById("formDmSend");
const inputDmMessage = document.getElementById("inputDmMessage");
const btnDmSend = document.getElementById("btnDmSend");

// My Profile
const myProfileBanner = document.getElementById("myProfileBanner");
const myProfileAvatar = document.getElementById("myProfileAvatar");
const myLikeCount = document.getElementById("myLikeCount");
const myProfileDisplayName = document.getElementById("myProfileDisplayName");
const myProfileHandle = document.getElementById("myProfileHandle");
const btnLogoutAccount = document.getElementById("btnLogoutAccount");
const formEditProfile = document.getElementById("formEditProfile");
const editDisplayName = document.getElementById("editDisplayName");
const inputAvatarFile = document.getElementById("inputAvatarFile");
const inputBannerFile = document.getElementById("inputBannerFile");
const btnSaveProfile = document.getElementById("btnSaveProfile");
const profileSaveMsg = document.getElementById("profileSaveMsg");
const myUploadsGrid = document.getElementById("myUploadsGrid");

// Other Profile Modal
const modalUserProfile = document.getElementById("modalUserProfile");
const btnCloseUserProfile = document.getElementById("btnCloseUserProfile");
const otherProfileBanner = document.getElementById("otherProfileBanner");
const otherProfileAvatar = document.getElementById("otherProfileAvatar");
const btnLikeProfile = document.getElementById("btnLikeProfile");
const otherLikeCount = document.getElementById("otherLikeCount");
const btnRequestDmFromProfile = document.getElementById("btnRequestDmFromProfile");
const otherProfileDisplayName = document.getElementById("otherProfileDisplayName");
const otherProfileHandle = document.getElementById("otherProfileHandle");
const otherUploadsList = document.getElementById("otherUploadsList");

// Helpers
function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizarHandle(raw) {
  return String(raw || "")
    .trim()
    .replace(/^@+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "");
}

function renderAvatarInto(el, profile) {
  if (!el) return;
  if (profile && profile.avatar_url) {
    el.innerHTML = `<img src="${escapeHtml(profile.avatar_url)}" alt="" />`;
  } else {
    const letter = ((profile && (profile.display_name || profile.handle)) || "?").charAt(0).toUpperCase();
    el.textContent = letter;
  }
}

function mostrarStatus(texto) {
  if (!statusMsg) return;
  statusMsg.textContent = texto;
  statusMsg.hidden = false;
  setTimeout(() => { statusMsg.hidden = true; }, 4500);
}

function gerarTokenSeguro() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID() + "-" + Date.now();
  return Date.now() + "-" + Math.random().toString(36).slice(2);
}

function isAdmin() {
  return storageGet(LOCAL_ADMIN_KEY) === "true";
}

function isSiteUnlocked() {
  return storageGet(LOCAL_SITE_UNLOCKED_KEY) === "true";
}

function setSiteUnlocked(unlocked) {
  if (unlocked) {
    storageSet(LOCAL_SITE_UNLOCKED_KEY, "true");
  } else {
    storageRemove(LOCAL_SITE_UNLOCKED_KEY);
  }
}

function atualizarBadgeAdmin() {
  if (btnAdminBadge) btnAdminBadge.hidden = !isAdmin();
  if (viewChat && !viewChat.hidden && chatSubAba === "universal") renderizarMensagensChat();
}

function getMeusTokens() {
  try { return JSON.parse(storageGet(LOCAL_TOKENS_KEY) || "{}"); } catch { return {}; }
}
function salvarMeuToken(id, token) {
  const t = getMeusTokens(); t[String(id)] = token; storageSet(LOCAL_TOKENS_KEY, JSON.stringify(t));
}
function removerMeuToken(id) {
  const t = getMeusTokens(); delete t[String(id)]; storageSet(LOCAL_TOKENS_KEY, JSON.stringify(t));
}

function getMeusChatTokens() {
  try { return JSON.parse(storageGet(LOCAL_CHAT_TOKENS_KEY) || "{}"); } catch { return {}; }
}
function salvarMeuChatToken(id, token) {
  const t = getMeusChatTokens(); t[String(id)] = token; storageSet(LOCAL_CHAT_TOKENS_KEY, JSON.stringify(t));
}
function removerMeuChatToken(id) {
  const t = getMeusChatTokens(); delete t[String(id)]; storageSet(LOCAL_CHAT_TOKENS_KEY, JSON.stringify(t));
}

function classificarTipo(mime = "", nome = "") {
  const m = mime.toLowerCase();
  const n = nome.toLowerCase();
  if (m.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/.test(n)) return "imagem";
  if (m.startsWith("video/") || /\.(mp4|webm|mov|mkv)$/.test(n)) return "video";
  if (m.startsWith("audio/") || /\.(mp3|wav|ogg|m4a)$/.test(n)) return "audio";
  return "outro";
}

function formatarTamanho(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extrairCaminhoStorage(fileUrl) {
  if (!fileUrl) return null;
  const marcador = `/object/public/${BUCKET_NAME}/`;
  const idx = fileUrl.indexOf(marcador);
  if (idx === -1) return null;
  return decodeURIComponent(fileUrl.slice(idx + marcador.length));
}

// Owner Mode
if (logoTitulo) {
  logoTitulo.addEventListener("dblclick", async () => {
    if (isAdmin()) {
      if (confirm("Desativar o Modo Dono neste computador?")) {
        storageRemove(LOCAL_ADMIN_KEY);
        atualizarBadgeAdmin();
        renderizarGaleria();
        mostrarStatus("Modo Dono desativado.");
      }
      return;
    }
    const tentativa = prompt("Digite a senha de dono do site:");
    if (tentativa === null) return;
    if ((await sha256Hex(tentativa)) === SENHA_ADMIN_HASH) {
      storageSet(LOCAL_ADMIN_KEY, "true");
      atualizarBadgeAdmin();
      renderizarGaleria();
      mostrarStatus("Modo Dono ativado!");
    } else {
      alert("Senha incorreta.");
    }
  });
}

if (btnAdminBadge) {
  btnAdminBadge.addEventListener("click", () => {
    if (confirm("Sair do Modo Dono neste computador?")) {
      storageRemove(LOCAL_ADMIN_KEY);
      atualizarBadgeAdmin();
      renderizarGaleria();
    }
  });
}

// Auth Tabs
if (authTabLogin) {
  authTabLogin.addEventListener("click", () => {
    authTabLogin.classList.add("active");
    authTabRegister.classList.remove("active");
    formAuthLogin.hidden = false;
    formAuthRegister.hidden = true;
    authError.hidden = true;
  });
}

if (authTabRegister) {
  authTabRegister.addEventListener("click", () => {
    authTabRegister.classList.add("active");
    authTabLogin.classList.remove("active");
    formAuthRegister.hidden = false;
    formAuthLogin.hidden = true;
    authError.hidden = true;
  });
}

function showAuthError(msg) {
  if (!authError) return;
  authError.textContent = msg;
  authError.hidden = false;
}

function salvarSessao(profile) {
  const handleLimpo = normalizarHandle(profile.handle);
  setSiteUnlocked(true);
  currentUser = {
    id: profile.id || null,
    handle: handleLimpo,
    display_name: profile.display_name || handleLimpo,
    avatar_url: profile.avatar_url || "",
    banner_url: profile.banner_url || "",
  };
  storageSet(LOCAL_ACCOUNT_KEY, JSON.stringify(currentUser));
}

function atualizarHeaderUsuario() {
  if (!currentUser) {
    if (btnHeaderPerfil) btnHeaderPerfil.hidden = true;
    return;
  }
  if (btnHeaderPerfil) btnHeaderPerfil.hidden = false;
  renderAvatarInto(headerAvatarWrap, currentUser);
  if (headerUserLabel) headerUserLabel.textContent = `@${currentUser.handle}`;
  if (uploadAuthorLabel) uploadAuthorLabel.textContent = `${currentUser.display_name} (@${currentUser.handle})`;
  if (chatCurrentUser) chatCurrentUser.textContent = `${currentUser.display_name} (@${currentUser.handle})`;
}

function fecharPortoes() {
  if (siteGate) siteGate.hidden = true;
  if (authGate) authGate.hidden = true;
  if (restoreGate) restoreGate.hidden = true;
  document.body.classList.remove("gate-locked");
}

function iniciarSite() {
  setSiteUnlocked(true);
  fecharPortoes();
  atualizarBadgeAdmin();
  atualizarHeaderUsuario();
  atualizarBotaoNotif();
  iniciarRealtimeNotificacoes();
  carregarArquivos();
  carregarDmResumo();

  if (!realtimeIniciado) {
    realtimeIniciado = true;
    db.channel("mural-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: TABLE_NAME }, () => carregarArquivos())
      .subscribe();
  }
}

function mostrarTelaLogin() {
  if (currentUser && currentUser.handle) {
    iniciarSite();
    return;
  }
  document.body.classList.add("gate-locked");
  if (siteGate) siteGate.hidden = true;
  if (restoreGate) restoreGate.hidden = true;
  if (authGate) authGate.hidden = false;
  if (loginHandle) loginHandle.focus();
}

// Fecha os portões imediatamente se houver sessão salva
(function preUnlockIfLoggedIn() {
  const saved = storageGet(LOCAL_ACCOUNT_KEY);
  if (!saved) return;
  try {
    const parsed = JSON.parse(saved);
    const handleSalvo = parsed && normalizarHandle(parsed.handle);
    if (handleSalvo) {
      currentUser = { ...parsed, handle: handleSalvo };
      fecharPortoes();
      atualizarHeaderUsuario();
    }
  } catch {}
})();

async function bootApp() {
  const saved = storageGet(LOCAL_ACCOUNT_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      const handleSalvo = parsed && normalizarHandle(parsed.handle);
      if (handleSalvo) {
        currentUser = {
          ...parsed,
          handle: handleSalvo,
        };
        iniciarSite();

        const { data, error } = await db
          .from(PROFILES_TABLE)
          .select("id, handle, display_name, avatar_url, banner_url, status, deleted_at")
          .eq("handle", handleSalvo)
          .maybeSingle();

        if (error) {
          return;
        }

        if (!data) {
          storageRemove(LOCAL_ACCOUNT_KEY);
          currentUser = null;
          mostrarTelaLogin();
          showAuthError("Sua conta não foi encontrada. Entre novamente ou crie uma conta.");
          return;
        }

        if (data.status === "deactivated" || data.status === "deleted") {
          storageRemove(LOCAL_ACCOUNT_KEY);
          currentUser = null;
          mostrarTelaLogin();
          showAuthError("Sua conta está desativada ou agendada para exclusão.");
          return;
        }

        salvarSessao(data);
        atualizarHeaderUsuario();
        if (viewPerfil && !viewPerfil.hidden) renderizarMeuPerfil();
        return;
      }
    } catch {
      storageRemove(LOCAL_ACCOUNT_KEY);
    }
  }

  document.body.classList.add("gate-locked");
  if (isSiteUnlocked()) {
    if (siteGate) siteGate.hidden = true;
    if (restoreGate) restoreGate.hidden = true;
    if (authGate) authGate.hidden = false;
    if (loginHandle) loginHandle.focus();
  } else {
    if (siteGate) siteGate.hidden = false;
    if (authGate) authGate.hidden = true;
    if (restoreGate) restoreGate.hidden = true;
    if (inputSitePass) inputSitePass.focus();
  }
}

if (formSiteGate) {
  formSiteGate.addEventListener("submit", async (e) => {
    e.preventDefault();
    const digitada = inputSitePass.value.trim();
    if ((await sha256Hex(digitada)) === SENHA_SITE_HASH) {
      setSiteUnlocked(true);
      siteGateError.hidden = true;
      siteGate.hidden = true;
      authGate.hidden = false;
      loginHandle.focus();
    } else {
      siteGateError.hidden = false;
      inputSitePass.value = "";
      inputSitePass.focus();
    }
  });
}

if (formAuthRegister) {
  formAuthRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (authError) authError.hidden = true;
    const displayName = sanitizeDisplayName(regDisplayName.value);
    if (!hasVisibleText(displayName)) {
      showAuthError("O nome de exibição não pode ficar vazio ou invisível.");
      return;
    }
    const handle = normalizarHandle(regHandle.value);
    const pass = regPass.value;

    if (!displayName || handle.length < 2 || pass.length < 3) {
      showAuthError("Preencha nome, @ (mín. 2 letras/números) e senha (mín. 3 caracteres).");
      return;
    }

    const { data: oldAcc } = await db
      .from(PROFILES_TABLE)
      .select("id, status, deleted_at")
      .eq("handle", handle)
      .maybeSingle();
    if (oldAcc && oldAcc.status === "deleted" && isPastSevenDays(oldAcc.deleted_at)) {
      await db.from(PROFILES_TABLE).delete().eq("id", oldAcc.id);
    }

    const password_hash = await sha256Hex(pass);
    const { data, error } = await db
      .from(PROFILES_TABLE)
      .insert({ handle, display_name: displayName, password_hash, status: "active" })
      .select("id, handle, display_name, avatar_url, banner_url")
      .single();

    if (error) {
      if (String(error.message).toLowerCase().includes("duplicate") || error.code === "23505") {
        showAuthError("Esse @ já está em uso. Escolha outro.");
      } else {
        showAuthError(`Erro ao criar conta: ${error.message}`);
      }
      return;
    }

    formAuthRegister.reset();
    salvarSessao(data || { handle, display_name: displayName });
    iniciarSite();
  });
}

if (formAuthLogin) {
  formAuthLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (authError) authError.hidden = true;
    const handle = normalizarHandle(loginHandle.value);
    const pass = loginPass.value;
    if (!handle || !pass) return;

    const password_hash = await sha256Hex(pass);
    const { data, error } = await db
      .from(PROFILES_TABLE)
      .select("id, handle, display_name, avatar_url, banner_url, password_hash, status, deleted_at")
      .eq("handle", handle)
      .maybeSingle();

    if (error) {
      showAuthError(`Erro ao entrar: ${error.message}`);
      return;
    }
    if (!data) {
      showAuthError("@ ou senha incorretos.");
      return;
    }
    if (data.status === "deleted" && isPastSevenDays(data.deleted_at)) {
      await db.from(PROFILES_TABLE).delete().eq("id", data.id);
      showAuthError("Essa conta foi apagada definitivamente após 7 dias.");
      return;
    }
    if (data.password_hash !== password_hash) {
      showAuthError("@ ou senha incorretos.");
      return;
    }
    if (data.status === "deactivated") {
      pendingRestoreProfile = data;
      authGate.hidden = true;
      restoreTitle.textContent = "Conta desativada";
      restoreDesc.textContent = `A conta @${data.handle} está desativada. Deseja restaurá-la agora?`;
      restoreGate.hidden = false;
      return;
    }
    if (data.status === "deleted") {
      const left = daysLeftForDeletion(data.deleted_at);
      pendingRestoreProfile = data;
      authGate.hidden = true;
      restoreTitle.textContent = "Conta marcada para exclusão";
      restoreDesc.textContent = `A conta @${data.handle} será apagada definitivamente em ${left} dia(s). Deseja restaurar agora?`;
      restoreGate.hidden = false;
      return;
    }

    formAuthLogin.reset();
    salvarSessao(data);
    iniciarSite();
  });
}

if (btnLogoutAccount) {
  btnLogoutAccount.addEventListener("click", () => {
    if (!confirm("Sair da sua conta?")) return;
    storageRemove(LOCAL_ACCOUNT_KEY);
    currentUser = null;
    activeDmPeer = null;
    location.reload();
  });
}

// Navigation Tabs
function ativarAba(aba) {
  abaAtual = aba;
  if (tabHome) tabHome.classList.toggle("active", aba === "home");
  if (tabChat) tabChat.classList.toggle("active", aba === "chat");
  if (tabPerfil) tabPerfil.classList.toggle("active", aba === "perfil");

  if (viewHome) viewHome.hidden = aba !== "home";
  if (viewChat) viewChat.hidden = aba !== "chat";
  if (viewPerfil) viewPerfil.hidden = aba !== "perfil";
  if (btnAbrirUpload) btnAbrirUpload.hidden = aba !== "home";

  if (aba === "chat") {
    atualizarHeaderUsuario();
    carregarMensagensChat();
    iniciarRealtimeChat();
    carregarDmResumo();
    iniciarRealtimeDm();
  } else if (aba === "perfil") {
    renderizarMeuPerfil();
  }
}

if (tabHome) tabHome.addEventListener("click", () => ativarAba("home"));
if (tabChat) tabChat.addEventListener("click", () => ativarAba("chat"));
if (tabPerfil) tabPerfil.addEventListener("click", () => ativarAba("perfil"));
if (btnHeaderPerfil) btnHeaderPerfil.addEventListener("click", () => ativarAba("perfil"));

// Home Gallery
async function carregarArquivos() {
  const { data, error } = await db
    .from(TABLE_NAME)
    .select("id, title, author, description, file_name, file_url, mime_type, file_size, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    if (galeria) galeria.innerHTML = `<p class="empty">Erro ao carregar arquivos: ${escapeHtml(error.message)}</p>`;
    return;
  }
  todosArquivos = data || [];
  renderizarGaleria();
  if (viewPerfil && !viewPerfil.hidden) renderizarMeuPerfil();
}

function extrairHandleDeAutor(authorStr = "") {
  const m = String(authorStr).match(/@([a-z0-9._-]+)/i);
  return m ? m[1].toLowerCase() : null;
}

function renderizarGaleria() {
  if (!galeria) return;
  const termo = inputBusca ? inputBusca.value.trim().toLowerCase() : "";
  const tipoSelecionado = filtroTipo ? filtroTipo.value : "todos";
  const meusTokens = getMeusTokens();
  const souAdmin = isAdmin();

  const filtrados = todosArquivos.filter((item) => {
    const tipo = classificarTipo(item.mime_type, item.file_name);
    if (tipoSelecionado !== "todos" && tipo !== tipoSelecionado) return false;
    if (!termo) return true;
    return (
      (item.title || "").toLowerCase().includes(termo) ||
      (item.author || "").toLowerCase().includes(termo) ||
      (item.description || "").toLowerCase().includes(termo)
    );
  });

  if (filtrados.length === 0) {
    galeria.innerHTML = '<p class="empty">Nenhum arquivo encontrado.</p>';
    return;
  }

  galeria.innerHTML = "";
  filtrados.forEach((item) => {
    const tipo = classificarTipo(item.mime_type, item.file_name);
    const podeExcluir = souAdmin || Boolean(meusTokens[String(item.id)]);
    const card = document.createElement("article");
    card.className = "card";

    const mediaBox = document.createElement("div");
    mediaBox.className = "media-box";
    if (tipo === "imagem") {
      const img = document.createElement("img");
      img.src = item.file_url;
      img.alt = item.title;
      img.loading = "lazy";
      img.addEventListener("click", () => { lightboxImg.src = item.file_url; lightbox.hidden = false; });
      mediaBox.appendChild(img);
    } else if (tipo === "video") {
      const video = document.createElement("video");
      video.src = item.file_url;
      video.controls = true;
      video.preload = "metadata";
      mediaBox.appendChild(video);
    } else if (tipo === "audio") {
      const audio = document.createElement("audio");
      audio.src = item.file_url;
      audio.controls = true;
      audio.preload = "metadata";
      mediaBox.appendChild(audio);
    } else {
      const info = document.createElement("div");
      info.className = "file-icon";
      info.textContent = item.file_name || "Arquivo";
      mediaBox.appendChild(info);
    }

    const handle = extrairHandleComFallback(item);
    const authorHtml = handle
      ? `<button type="button" class="author-link" data-handle="${escapeHtml(handle)}">${escapeHtml(item.author)}</button>`
      : escapeHtml(item.author || "Anônimo");

    const body = document.createElement("div");
    body.className = "card-body";
    const dataFormatada = new Date(item.created_at).toLocaleString("pt-BR");
    body.innerHTML = `
      <h3 class="card-title">${escapeHtml(item.title)}</h3>
      <p class="card-meta">Por ${authorHtml} • ${dataFormatada}${item.file_size ? " • " + formatarTamanho(item.file_size) : ""}</p>
      ${item.description ? `<p class="card-desc">${escapeHtml(item.description)}</p>` : ""}
      <div class="card-actions">
        <a class="btn-link" href="${escapeHtml(item.file_url)}" target="_blank" rel="noopener">Abrir</a>
        <a class="btn-link" href="${escapeHtml(item.file_url)}" download="${escapeHtml(item.file_name || "arquivo")}">Baixar</a>
      </div>
    `;

    const authorBtn = body.querySelector(".author-link");
    if (authorBtn) {
      authorBtn.addEventListener("click", () => abrirPerfilUsuario(authorBtn.dataset.handle));
    }

    if (podeExcluir) {
      const actions = body.querySelector(".card-actions");
      const btnExcluir = document.createElement("button");
      btnExcluir.type = "button";
      btnExcluir.className = "btn-danger";
      btnExcluir.textContent = "Excluir";
      btnExcluir.addEventListener("click", () => excluirArquivo(item, btnExcluir));
      actions.appendChild(btnExcluir);
    }

    card.appendChild(mediaBox);
    card.appendChild(body);
    galeria.appendChild(card);
  });
}

async function excluirArquivo(item, btn) {
  const tokens = getMeusTokens();
  const meuToken = tokens[String(item.id)];
  const souAdmin = isAdmin();
  if (!souAdmin && !meuToken) return;
  if (!confirm(`Tem certeza que deseja excluir "${item.title}"?`)) return;

  btn.disabled = true;
  btn.textContent = "Excluindo...";
  try {
    let query = db.from(TABLE_NAME).delete().eq("id", item.id);
    if (!souAdmin) query = query.eq("delete_token", meuToken);
    const { data: deletado, error: dbError } = await query.select("id, file_url");
    if (dbError) throw dbError;
    if (!deletado || deletado.length === 0) throw new Error("Sem permissão.");
    const storagePath = extrairCaminhoStorage(item.file_url);
    if (storagePath) await db.storage.from(BUCKET_NAME).remove([storagePath]);
    if (meuToken) removerMeuToken(item.id);
    mostrarStatus("Arquivo excluído!");
    await carregarArquivos();
  } catch (err) {
    alert(`Falha ao excluir: ${err.message}`);
    btn.disabled = false;
    btn.textContent = "Excluir";
  }
}

// Upload modal
if (btnAbrirUpload) btnAbrirUpload.addEventListener("click", () => { atualizarHeaderUsuario(); modalUpload.hidden = false; });
if (btnFecharModal) btnFecharModal.addEventListener("click", () => { modalUpload.hidden = true; });
if (btnFecharLightbox) btnFecharLightbox.addEventListener("click", () => { lightbox.hidden = true; });
if (lightbox) lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.hidden = true; });
if (inputArquivo) {
  inputArquivo.addEventListener("change", () => {
    const file = inputArquivo.files[0];
    if (file) labelArquivo.textContent = `${file.name} (${formatarTamanho(file.size)})`;
  });
}
if (dropzone) {
  dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault(); dropzone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) {
      inputArquivo.files = e.dataTransfer.files;
      labelArquivo.textContent = `${e.dataTransfer.files[0].name} (${formatarTamanho(e.dataTransfer.files[0].size)})`;
    }
  });
}

if (formUpload) {
  formUpload.addEventListener("submit", async (e) => {
    e.preventDefault();
    const file = inputArquivo.files[0];
    if (!file || !currentUser) return;
    btnEnviar.disabled = true;
    progressoTexto.hidden = false;
    progressoTexto.textContent = "Enviando arquivo...";

    try {
      const ext = file.name.includes(".") ? file.name.split(".").pop() : "bin";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const deleteToken = gerarTokenSeguro();
      const { error: upErr } = await db.storage.from(BUCKET_NAME).upload(path, file, { cacheControl: "3600", upsert: false });
      if (upErr) throw upErr;
      const { data: urlData } = db.storage.from(BUCKET_NAME).getPublicUrl(path);

      const authorFormatted = `${currentUser.display_name} (@${currentUser.handle})`;
      const { data: ins, error: dbErr } = await db
        .from(TABLE_NAME)
        .insert({
          title: inputTitulo.value.trim(),
          author: authorFormatted,
          description: inputDescricao.value.trim(),
          file_name: file.name,
          file_url: urlData.publicUrl,
          mime_type: file.type,
          file_size: file.size,
          delete_token: deleteToken,
        })
        .select("id")
        .single();

      if (dbErr) throw dbErr;
      if (ins && ins.id !== undefined) salvarMeuToken(ins.id, deleteToken);
      formUpload.reset();
      labelArquivo.textContent = "Clique ou arraste um arquivo (MP4, MP3, PNG, JPG, etc.)";
      modalUpload.hidden = true;
      mostrarStatus("Arquivo publicado!");
      await carregarArquivos();
    } catch (err) {
      alert(`Falha ao enviar: ${err.message}`);
    } finally {
      btnEnviar.disabled = false;
      progressoTexto.hidden = true;
    }
  });
}

if (inputBusca) inputBusca.addEventListener("input", renderizarGaleria);
if (filtroTipo) filtroTipo.addEventListener("change", renderizarGaleria);

// Single media playback
document.addEventListener("play", (e) => {
  const target = e.target;
  if (target && (target.tagName === "VIDEO" || target.tagName === "AUDIO")) {
    document.querySelectorAll("video, audio").forEach((el) => {
      if (el !== target && !el.paused) el.pause();
    });
  }
}, true);

// Chat sub-tabs
if (chatSubUniversal) {
  chatSubUniversal.addEventListener("click", () => {
    chatSubAba = "universal";
    chatSubUniversal.classList.add("active");
    chatSubDm.classList.remove("active");
    chatRoomUniversal.hidden = false;
    chatRoomDm.hidden = true;
  });
}

if (chatSubDm) {
  chatSubDm.addEventListener("click", () => {
    chatSubAba = "dm";
    chatSubDm.classList.add("active");
    chatSubUniversal.classList.remove("active");
    chatRoomUniversal.hidden = true;
    chatRoomDm.hidden = false;
    carregarDmResumo();
  });
}

// Chat Universal
async function carregarMensagensChat() {
  const { data, error } = await db
    .from(CHAT_TABLE)
    .select("id, author, content, created_at, edited, reactions, reply_to_id, reply_to_author, reply_to_content, attachment_url, attachment_name, attachment_mime")
    .order("created_at", { ascending: true });

  if (error) {
    if (chatMessages) chatMessages.innerHTML = `<p class="empty">Erro ao carregar mensagens. Verifique se a tabela <strong>${CHAT_TABLE}</strong> existe no Supabase.</p>`;
    return;
  }
  todasMensagensChat = data || [];
  const handles = todasMensagensChat.map((m) => extrairHandleDeAutor(m.author)).filter(Boolean);
  await fetchProfilesByHandles(handles);
  renderizarMensagensChat();
}

function limparNomeExibicao(authorStr = "") {
  return String(authorStr).replace(/\s*\(@[^)]+\)\s*$/, "").trim() || "Anônimo";
}

function renderizarMensagensChat() {
  if (!chatMessages) return;
  const meusTokens = getMeusChatTokens();
  const souAdmin = isAdmin();
  const myTag = currentUser ? `${currentUser.display_name} (@${currentUser.handle})` : "";

  if (todasMensagensChat.length === 0) {
    chatMessages.innerHTML = '<p class="empty">Nenhuma mensagem ainda.</p>';
    return;
  }

  chatMessages.innerHTML = "";
  let prevTime = null;
  let prevAuthorKey = null;

  todasMensagensChat.forEach((msg) => {
    const handle = extrairHandleDeAutor(msg.author);
    const isMe = Boolean(currentUser && (
      (handle && handle === currentUser.handle) ||
      msg.author === myTag ||
      msg.author === currentUser.handle ||
      msg.author === `@${currentUser.handle}`
    ));
    const authorKey = handle || msg.author || "anon";
    const isGrouped = isSameAuthorGroup(prevAuthorKey, authorKey, prevTime, msg.created_at);
    const showTimeDivider = shouldShowTimestamp(prevTime, msg.created_at);

    if (showTimeDivider && prevTime !== null) {
      const div = document.createElement("div");
      div.className = "chat-time-divider";
      div.textContent = formatDividerTime(msg.created_at);
      chatMessages.appendChild(div);
    }

    prevTime = msg.created_at;
    prevAuthorKey = authorKey;

    const podeEditar = isMe || Boolean(meusTokens[String(msg.id)]);
    const podeExcluir = souAdmin || podeEditar;

    const group = document.createElement("div");
    group.className = `msg-group ${isMe ? "me" : "other"}${isGrouped ? " compact" : ""}`;
    group.dataset.msgId = String(msg.id);

    const avCol = document.createElement("div");
    avCol.className = "msg-avatar-col";
    if (!isGrouped) {
      const p = isMe
        ? currentUser
        : ((handle && profilesCache[handle]) || { handle, display_name: limparNomeExibicao(msg.author) });
      const avBtn = document.createElement("button");
      avBtn.type = "button";
      avBtn.className = "msg-avatar-btn";
      avBtn.title = isMe ? "Meu perfil" : `Ver perfil de ${p.display_name}`;
      const avSpan = document.createElement("span");
      avSpan.className = "avatar-sm";
      renderAvatarInto(avSpan, p);
      avBtn.appendChild(avSpan);
      avBtn.addEventListener("click", () => {
        if (isMe) ativarAba("perfil");
        else if (handle) abrirPerfilUsuario(handle);
      });
      avCol.appendChild(avBtn);
    }
    group.appendChild(avCol);

    const body = document.createElement("div");
    body.className = "msg-body";

    if (!isGrouped) {
      const headerRow = document.createElement("div");
      headerRow.className = "msg-header-row";
      const senderName = document.createElement("div");
      senderName.className = "msg-sender-name";
      const displayLabel = isMe && currentUser ? currentUser.display_name : limparNomeExibicao(msg.author);
      senderName.innerHTML = `${escapeHtml(displayLabel)} ${buildRoleBadgesHtml(handle, isMe)}`;
      headerRow.appendChild(senderName);

      const timeEl = document.createElement("span");
      timeEl.className = "msg-time-inline";
      timeEl.textContent = formatDividerTime(msg.created_at);
      headerRow.appendChild(timeEl);

      body.appendChild(headerRow);
    }

    const qEl = renderReplyQuote(msg.reply_to_author, msg.reply_to_content);
    if (qEl) {
      qEl.addEventListener("click", (e) => {
        e.stopPropagation();
        scrollToRepliedMessage(chatMessages, msg.reply_to_id);
      });
      body.appendChild(qEl);
    }

    const wrap = document.createElement("div");
    wrap.className = "msg-bubble-wrap";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = escapeHtml(msg.content || "") + (msg.edited ? '<span class="msg-edited-tag">(editada)</span>' : "");
    attachLongPress(bubble, group);
    const mediaEl = renderMediaBlock(msg.attachment_url, msg.attachment_name, msg.attachment_mime);
    if (mediaEl) bubble.appendChild(mediaEl);
    wrap.appendChild(bubble);

    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "msg-more-btn";
    moreBtn.textContent = "...";
    moreBtn.title = "Opções";
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const key = `g-${msg.id}`;
      const wasSame = openMenuKey === key;
      closeAllMsgMenus();
      if (wasSame) return;
      openMenuKey = key;
      moreBtn.classList.add("open");

      const menu = document.createElement("div");
      const bReply = document.createElement("button");
      bReply.type = "button";
      bReply.textContent = "Responder";
      bReply.addEventListener("click", () => {
        closeAllMsgMenus();
        setGlobalReply(msg);
      });
      menu.appendChild(bReply);

      if (podeEditar) {
        const bEdit = document.createElement("button");
        bEdit.type = "button";
        bEdit.textContent = "Editar";
        bEdit.addEventListener("click", async () => {
          closeAllMsgMenus();
          const novo = prompt("Editar mensagem:", msg.content || "");
          if (novo === null) return;
          const cleanNovo = sanitizeDisplayName(novo);
          if (!hasVisibleText(cleanNovo)) {
            alert("A mensagem não pode ficar vazia.");
            return;
          }
          const prevContent = msg.content;
          const prevEdited = msg.edited;
          msg.content = cleanNovo;
          msg.edited = true;
          renderizarMensagensChat();
          try {
            await updateMessageContentReliable(CHAT_TABLE, msg.id, cleanNovo);
          } catch (err) {
            msg.content = prevContent;
            msg.edited = prevEdited;
            renderizarMensagensChat();
            alert("Erro ao editar mensagem: " + err.message);
          }
        });
        menu.appendChild(bEdit);
      }

      if (podeExcluir) {
        const bDel = document.createElement("button");
        bDel.type = "button";
        bDel.className = "danger";
        bDel.textContent = "Excluir";
        bDel.addEventListener("click", () => {
          closeAllMsgMenus();
          excluirMensagemChat(msg, bDel);
        });
        menu.appendChild(bDel);
      }

      const emojiRow = document.createElement("div");
      emojiRow.className = "emoji-picker-row";
      QUICK_EMOJIS.forEach((em) => {
        const eb = document.createElement("button");
        eb.type = "button";
        eb.textContent = em;
        eb.addEventListener("click", async () => {
          closeAllMsgMenus();
          const snap = msg.reactions ? JSON.parse(JSON.stringify(msg.reactions)) : {};
          const list = Array.isArray(snap[em]) ? snap[em] : [];
          const idx = currentUser ? list.indexOf(currentUser.handle) : -1;
          if (idx >= 0) list.splice(idx, 1);
          else if (currentUser) list.push(currentUser.handle);
          if (list.length === 0) delete snap[em]; else snap[em] = list;
          msg.reactions = snap;
          renderizarMensagensChat();
          await toggleReactionInTable(CHAT_TABLE, msg.id, snap, em);
        });
        emojiRow.appendChild(eb);
      });
      menu.appendChild(emojiRow);
      openFloatingMenu(moreBtn, menu);
    });
    wrap.appendChild(moreBtn);
    body.appendChild(wrap);

    const reactBar = buildReactionBar(msg.reactions, async (em) => {
      await toggleReactionInTable(CHAT_TABLE, msg.id, msg.reactions, em);
      await carregarMensagensChat();
    });
    if (reactBar) body.appendChild(reactBar);

    group.appendChild(body);
    chatMessages.appendChild(group);
  });
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function excluirMensagemChat(msg, btn) {
  if (!confirm("Excluir esta mensagem?")) return;
  btn.disabled = true;
  try {
    const { error } = await db.from(CHAT_TABLE).delete().eq("id", msg.id);
    if (error) throw error;
    removerMeuChatToken(msg.id);
    await carregarMensagensChat();
  } catch (err) {
    alert(`Falha ao excluir: ${err.message}`);
    btn.disabled = false;
  }
}

if (formChatSend) {
  formChatSend.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const content = inputChatMessage.value.trim();
    const fileToUpload = pendingGlobalFile;
    if (!content && !fileToUpload) return;

    const author = `${currentUser.display_name} (@${currentUser.handle})`;
    const deleteToken = gerarTokenSeguro();
    const tempId = "tmp-" + Date.now();
    const replySnap = replyingGlobal ? { ...replyingGlobal } : null;

    const optimisticMsg = {
      id: tempId,
      author,
      content: content || (fileToUpload ? fileToUpload.name : ""),
      created_at: new Date().toISOString(),
      edited: false,
      reactions: {},
      reply_to_id: replySnap ? replySnap.id : null,
      reply_to_author: replySnap ? replySnap.author : null,
      reply_to_content: replySnap ? replySnap.content : null,
      attachment_url: fileToUpload ? URL.createObjectURL(fileToUpload) : null,
      attachment_name: fileToUpload ? fileToUpload.name : null,
      attachment_mime: fileToUpload ? fileToUpload.type : null,
    };
    todasMensagensChat.push(optimisticMsg);
    renderizarMensagensChat();

    inputChatMessage.value = "";
    pendingGlobalFile = null;
    inputChatFile.value = "";
    renderAttachPreview(globalAttachPreview, null);
    replyingGlobal = null;
    globalReplyBar.hidden = true;
    inputChatMessage.focus();

    try {
      let attData = null;
      if (fileToUpload) attData = await uploadChatAttachment(fileToUpload);
      const payload = {
        author,
        content: content || (attData ? attData.name : ""),
        delete_token: deleteToken,
        attachment_url: attData ? attData.url : null,
        attachment_name: attData ? attData.name : null,
        attachment_mime: attData ? attData.mime : null,
      };
      if (replySnap) {
        payload.reply_to_id = replySnap.id;
        payload.reply_to_author = replySnap.author;
        payload.reply_to_content = replySnap.content;
      }
      const { data: ins, error } = await db.from(CHAT_TABLE).insert(payload).select("id").single();
      if (error) throw error;
      if (ins && ins.id !== undefined) salvarMeuChatToken(ins.id, deleteToken);
      emitirNotificacao("chat", `Chat • ${currentUser.display_name}`, payload.content);
      await carregarMensagensChat();
    } catch (err) {
      todasMensagensChat = todasMensagensChat.filter((m) => m.id !== tempId);
      renderizarMensagensChat();
      alert(`Falha ao enviar: ${err.message}`);
    }
  });
}

function iniciarRealtimeChat() {
  if (chatRealtimeIniciado) return;
  chatRealtimeIniciado = true;
  db.channel("mural-chat-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: CHAT_TABLE }, () => carregarMensagensChat())
    .subscribe();
}

// Shortcuts ; and /
document.addEventListener("keydown", (e) => {
  if (document.body.classList.contains("gate-locked")) return;
  if (abaAtual !== "chat") return;
  const tag = (document.activeElement && document.activeElement.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (e.key === ";" || e.key === "/") {
    e.preventDefault();
    if (chatSubAba === "universal") inputChatMessage.focus();
    else if (dmActiveChat && !dmActiveChat.hidden) inputDmMessage.focus();
  }
});

// DM System
if (formDmSearch) {
  formDmSearch.addEventListener("submit", async (e) => {
    e.preventDefault();
    const handle = normalizarHandle(inputDmSearch.value);
    if (!handle || !currentUser) return;
    if (handle === currentUser.handle) {
      dmSearchResult.innerHTML = '<span>Esse é o seu próprio @.</span>';
      dmSearchResult.hidden = false;
      return;
    }

    const { data: target } = await db
      .from(PROFILES_TABLE)
      .select("handle, display_name, avatar_url")
      .eq("handle", handle)
      .maybeSingle();

    if (!target) {
      dmSearchResult.innerHTML = '<span>Usuário não encontrado.</span>';
      dmSearchResult.hidden = false;
      return;
    }

    dmSearchResult.innerHTML = `
      <div class="dm-item-user">
        <div>
          <div class="dm-item-name">${escapeHtml(target.display_name)}</div>
          <div class="dm-item-handle">@${escapeHtml(target.handle)}</div>
        </div>
      </div>
      <button type="button" id="btnSendDmReq" class="btn-primary btn-small">Pedir chat</button>
    `;
    dmSearchResult.hidden = false;
    document.getElementById("btnSendDmReq").addEventListener("click", () => enviarPedidoDm(target.handle));
  });
}

async function enviarPedidoDm(toHandle) {
  if (!currentUser || !toHandle || toHandle === currentUser.handle) return;
  const { data: existing } = await db
    .from(DM_REQ_TABLE)
    .select("id, status, from_handle, to_handle")
    .or(`and(from_handle.eq.${currentUser.handle},to_handle.eq.${toHandle}),and(from_handle.eq.${toHandle},to_handle.eq.${currentUser.handle})`)
    .maybeSingle();

  if (existing) {
    if (existing.status === "accepted") {
      mostrarStatus("Vocês já têm chat privado liberado!");
      ativarAba("chat");
      chatSubDm.click();
      return;
    }
    mostrarStatus("Já existe um pedido de chat pendente entre vocês.");
    return;
  }

  const { error } = await db.from(DM_REQ_TABLE).insert({
    from_handle: currentUser.handle,
    to_handle: toHandle,
    status: "pending",
  });
  if (error) {
    alert(`Erro ao enviar pedido: ${error.message}`);
    return;
  }
  mostrarStatus(`Pedido de chat enviado para @${toHandle}!`);
  dmSearchResult.hidden = true;
  await carregarDmResumo();
}

async function carregarDmResumo() {
  if (!currentUser) return;
  const { data: reqs, error } = await db
    .from(DM_REQ_TABLE)
    .select("id, from_handle, to_handle, status")
    .or(`from_handle.eq.${currentUser.handle},to_handle.eq.${currentUser.handle}`);

  if (error) return;
  const incomingPending = (reqs || []).filter((r) => r.to_handle === currentUser.handle && r.status === "pending");
  const accepted = (reqs || []).filter((r) => r.status === "accepted");

  if (dmBadgeCount) {
    if (incomingPending.length > 0) {
      dmBadgeCount.textContent = String(incomingPending.length);
      dmBadgeCount.hidden = false;
    } else {
      dmBadgeCount.hidden = true;
    }
  }

  const handles = new Set();
  incomingPending.forEach((r) => handles.add(r.from_handle));
  accepted.forEach((r) => handles.add(r.from_handle === currentUser.handle ? r.to_handle : r.from_handle));

  let profilesMap = {};
  if (handles.size > 0) {
    const { data: profs } = await db
      .from(PROFILES_TABLE)
      .select("handle, display_name, avatar_url")
      .in("handle", Array.from(handles));
    (profs || []).forEach((p) => { profilesMap[p.handle] = p; });
  }

  if (dmPendingList) {
    if (incomingPending.length === 0) {
      dmPendingList.innerHTML = '<p class="dm-empty">Nenhum pedido pendente.</p>';
    } else {
      dmPendingList.innerHTML = "";
      incomingPending.forEach((r) => {
        const p = profilesMap[r.from_handle] || { handle: r.from_handle, display_name: r.from_handle };
        const el = document.createElement("div");
        el.className = "dm-item";
        el.innerHTML = `
          <div class="dm-item-user">
            <div>
              <div class="dm-item-name">${escapeHtml(p.display_name)}</div>
              <div class="dm-item-handle">@${escapeHtml(p.handle)}</div>
            </div>
          </div>
          <div class="dm-req-actions">
            <button type="button" class="btn-primary btn-small btn-acc">Aceitar</button>
            <button type="button" class="btn-danger btn-small btn-rej">Recusar</button>
          </div>
        `;
        el.querySelector(".btn-acc").addEventListener("click", async () => {
          await db.from(DM_REQ_TABLE).update({ status: "accepted" }).eq("id", r.id);
          await carregarDmResumo();
        });
        el.querySelector(".btn-rej").addEventListener("click", async () => {
          await db.from(DM_REQ_TABLE).delete().eq("id", r.id);
          await carregarDmResumo();
        });
        dmPendingList.appendChild(el);
      });
    }
  }

  if (dmFriendsList) {
    if (accepted.length === 0) {
      dmFriendsList.innerHTML = '<p class="dm-empty">Nenhuma conversa ainda.</p>';
    } else {
      dmFriendsList.innerHTML = "";
      accepted.forEach((r) => {
        const peerHandle = r.from_handle === currentUser.handle ? r.to_handle : r.from_handle;
        const p = profilesMap[peerHandle] || { handle: peerHandle, display_name: peerHandle };
        const el = document.createElement("div");
        el.className = `dm-item clickable ${activeDmPeer && activeDmPeer.handle === peerHandle ? "active" : ""}`;
        const av = document.createElement("span");
        av.className = "avatar-sm";
        renderAvatarInto(av, p);
        el.innerHTML = `
          <div class="dm-item-user">
            <div class="av-slot"></div>
            <div>
              <div class="dm-item-name">${escapeHtml(p.display_name)}</div>
              <div class="dm-item-handle">@${escapeHtml(p.handle)}</div>
            </div>
          </div>
        `;
        el.querySelector(".av-slot").appendChild(av);
        el.addEventListener("click", () => abrirConversaDm(p));
        dmFriendsList.appendChild(el);
      });
    }
  }
}

async function abrirConversaDm(peerProfile) {
  activeDmPeer = peerProfile;
  if (dmEmptyState) dmEmptyState.hidden = true;
  if (dmActiveChat) dmActiveChat.hidden = false;
  renderAvatarInto(dmPeerAvatar, peerProfile);
  if (dmPeerName) dmPeerName.textContent = peerProfile.display_name;
  if (dmPeerHandle) dmPeerHandle.textContent = `@${peerProfile.handle}`;
  await carregarMensagensDm();
  await carregarDmResumo();
}

if (btnDmViewProfile) {
  btnDmViewProfile.addEventListener("click", () => {
    if (activeDmPeer) abrirPerfilUsuario(activeDmPeer.handle);
  });
}

function renderizarMensagensDm() {
  if (!currentUser || !activeDmPeer || !dmMessages) return;
  const data = dmMessagesCache || [];
  if (data.length === 0) {
    dmMessages.innerHTML = '<p class="empty">Mande a primeira mensagem privada!</p>';
    return;
  }

  dmMessages.innerHTML = "";
  let prevTime = null;
  let prevAuthorKey = null;

  data.forEach((m) => {
    const isMe = m.from_handle === currentUser.handle;
    const authorKey = m.from_handle;
    const isGrouped = isSameAuthorGroup(prevAuthorKey, authorKey, prevTime, m.created_at);
    const showTimeDivider = shouldShowTimestamp(prevTime, m.created_at);

    if (showTimeDivider && prevTime !== null) {
      const div = document.createElement("div");
      div.className = "chat-time-divider";
      div.textContent = formatDividerTime(m.created_at);
      dmMessages.appendChild(div);
    }

    prevTime = m.created_at;
    prevAuthorKey = authorKey;

    const group = document.createElement("div");
    group.className = `msg-group ${isMe ? "me" : "other"}${isGrouped ? " compact" : ""}`;
    group.dataset.msgId = String(m.id);

    const avCol = document.createElement("div");
    avCol.className = "msg-avatar-col";
    if (!isGrouped) {
      const p = isMe ? currentUser : activeDmPeer;
      const avBtn = document.createElement("button");
      avBtn.type = "button";
      avBtn.className = "msg-avatar-btn";
      avBtn.title = isMe ? "Meu perfil" : `Ver perfil de ${activeDmPeer.display_name}`;
      const avSpan = document.createElement("span");
      avSpan.className = "avatar-sm";
      renderAvatarInto(avSpan, p);
      avBtn.appendChild(avSpan);
      avBtn.addEventListener("click", () => {
        if (isMe) ativarAba("perfil");
        else abrirPerfilUsuario(activeDmPeer.handle);
      });
      avCol.appendChild(avBtn);
    }
    group.appendChild(avCol);

    const body = document.createElement("div");
    body.className = "msg-body";

    if (!isGrouped) {
      const headerRow = document.createElement("div");
      headerRow.className = "msg-header-row";
      const senderName = document.createElement("div");
      senderName.className = "msg-sender-name";
      const dmLabel = isMe ? currentUser.display_name : activeDmPeer.display_name;
      const dmHandle = isMe ? currentUser.handle : activeDmPeer.handle;
      senderName.innerHTML = `${escapeHtml(dmLabel || `@${dmHandle}`)} ${buildRoleBadgesHtml(dmHandle, isMe)}`;
      headerRow.appendChild(senderName);

      const timeEl = document.createElement("span");
      timeEl.className = "msg-time-inline";
      timeEl.textContent = formatDividerTime(m.created_at);
      headerRow.appendChild(timeEl);

      body.appendChild(headerRow);
    }

    const qEl = renderReplyQuote(m.reply_to_author, m.reply_to_content);
    if (qEl) {
      qEl.addEventListener("click", (e) => {
        e.stopPropagation();
        scrollToRepliedMessage(dmMessages, m.reply_to_id);
      });
      body.appendChild(qEl);
    }

    const wrap = document.createElement("div");
    wrap.className = "msg-bubble-wrap";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = escapeHtml(m.content || "") + (m.edited ? '<span class="msg-edited-tag">(editada)</span>' : "");
    attachLongPress(bubble, group);
    const mediaElDm = renderMediaBlock(m.attachment_url, m.attachment_name, m.attachment_mime);
    if (mediaElDm) bubble.appendChild(mediaElDm);
    wrap.appendChild(bubble);

    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "msg-more-btn";
    moreBtn.textContent = "...";
    moreBtn.title = "Opções";
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const key = `d-${m.id}`;
      const wasSame = openMenuKey === key;
      closeAllMsgMenus();
      if (wasSame) return;
      openMenuKey = key;
      moreBtn.classList.add("open");

      const menu = document.createElement("div");
      const bReply = document.createElement("button");
      bReply.type = "button";
      bReply.textContent = "Responder";
      bReply.addEventListener("click", () => {
        closeAllMsgMenus();
        const senderLabel = isMe ? currentUser.display_name : activeDmPeer.display_name;
        setDmReply(m, senderLabel || `@${m.from_handle}`);
      });
      menu.appendChild(bReply);

      if (isMe || isAdmin()) {
        const bDelDm = document.createElement("button");
        bDelDm.type = "button";
        bDelDm.className = "danger";
        bDelDm.textContent = "Excluir";
        bDelDm.addEventListener("click", async () => {
          closeAllMsgMenus();
          if (!confirm("Excluir esta mensagem da DM?")) return;
          const prevList = dmMessagesCache.slice();
          dmMessagesCache = dmMessagesCache.filter((item) => item.id !== m.id);
          renderizarMensagensDm();
          const { error } = await db.from(DM_MSG_TABLE).delete().eq("id", m.id);
          if (error) {
            dmMessagesCache = prevList;
            renderizarMensagensDm();
            alert("Erro ao excluir DM: " + error.message);
          }
        });
        menu.appendChild(bDelDm);
      }

      if (isMe) {
        const bEdit = document.createElement("button");
        bEdit.type = "button";
        bEdit.textContent = "Editar";
        bEdit.addEventListener("click", async () => {
          closeAllMsgMenus();
          const novo = prompt("Editar mensagem:", m.content || "");
          if (novo === null) return;
          const cleanNovo = sanitizeDisplayName(novo);
          if (!hasVisibleText(cleanNovo)) {
            alert("A mensagem não pode ficar vazia.");
            return;
          }
          const prevContent = m.content;
          const prevEdited = m.edited;
          m.content = cleanNovo;
          m.edited = true;
          renderizarMensagensDm();
          try {
            await updateMessageContentReliable(DM_MSG_TABLE, m.id, cleanNovo);
          } catch (err) {
            m.content = prevContent;
            m.edited = prevEdited;
            renderizarMensagensDm();
            alert("Erro ao editar DM: " + err.message);
          }
        });
        menu.appendChild(bEdit);
      }

      const emojiRow = document.createElement("div");
      emojiRow.className = "emoji-picker-row";
      QUICK_EMOJIS.forEach((em) => {
        const eb = document.createElement("button");
        eb.type = "button";
        eb.textContent = em;
        eb.addEventListener("click", async () => {
          closeAllMsgMenus();
          const snap = m.reactions ? JSON.parse(JSON.stringify(m.reactions)) : {};
          const list = Array.isArray(snap[em]) ? snap[em] : [];
          const idx = currentUser ? list.indexOf(currentUser.handle) : -1;
          if (idx >= 0) list.splice(idx, 1);
          else if (currentUser) list.push(currentUser.handle);
          if (list.length === 0) delete snap[em]; else snap[em] = list;
          m.reactions = snap;
          renderizarMensagensDm();
          await toggleReactionInTable(DM_MSG_TABLE, m.id, snap, em);
        });
        emojiRow.appendChild(eb);
      });
      menu.appendChild(emojiRow);
      openFloatingMenu(moreBtn, menu);
    });
    wrap.appendChild(moreBtn);
    body.appendChild(wrap);

    const reactBar = buildReactionBar(m.reactions, async (em) => {
      const snap = m.reactions ? JSON.parse(JSON.stringify(m.reactions)) : {};
      const list = Array.isArray(snap[em]) ? snap[em] : [];
      const idx = currentUser ? list.indexOf(currentUser.handle) : -1;
      if (idx >= 0) list.splice(idx, 1);
      else if (currentUser) list.push(currentUser.handle);
      if (list.length === 0) delete snap[em]; else snap[em] = list;
      m.reactions = snap;
      renderizarMensagensDm();
      await toggleReactionInTable(DM_MSG_TABLE, m.id, snap, em);
    });
    if (reactBar) body.appendChild(reactBar);

    group.appendChild(body);
    dmMessages.appendChild(group);
  });
  dmMessages.scrollTop = dmMessages.scrollHeight;
}

async function carregarMensagensDm() {
  if (!currentUser || !activeDmPeer) return;
  const { data, error } = await db
    .from(DM_MSG_TABLE)
    .select("id, from_handle, to_handle, content, created_at, edited, reactions, reply_to_id, reply_to_author, reply_to_content, attachment_url, attachment_name, attachment_mime")
    .or(`and(from_handle.eq.${currentUser.handle},to_handle.eq.${activeDmPeer.handle}),and(from_handle.eq.${activeDmPeer.handle},to_handle.eq.${currentUser.handle})`)
    .order("created_at", { ascending: true });

  if (error) return;
  dmMessagesCache = data || [];
  renderizarMensagensDm();
}

if (formDmSend) {
  formDmSend.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser || !activeDmPeer) return;
    const content = inputDmMessage.value.trim();
    const fileToUpload = pendingDmFile;
    if (!content && !fileToUpload) return;

    const replySnap = replyingDm ? { ...replyingDm } : null;
    const tempId = "dm-tmp-" + Date.now();
    const optimisticDm = {
      id: tempId,
      from_handle: currentUser.handle,
      to_handle: activeDmPeer.handle,
      content: content || (fileToUpload ? fileToUpload.name : ""),
      created_at: new Date().toISOString(),
      edited: false,
      reactions: {},
      reply_to_id: replySnap ? replySnap.id : null,
      reply_to_author: replySnap ? replySnap.author : null,
      reply_to_content: replySnap ? replySnap.content : null,
      attachment_url: fileToUpload ? URL.createObjectURL(fileToUpload) : null,
      attachment_name: fileToUpload ? fileToUpload.name : null,
      attachment_mime: fileToUpload ? fileToUpload.type : null,
    };
    dmMessagesCache.push(optimisticDm);
    renderizarMensagensDm();

    inputDmMessage.value = "";
    pendingDmFile = null;
    inputDmFile.value = "";
    renderAttachPreview(dmAttachPreview, null);
    replyingDm = null;
    dmReplyBar.hidden = true;
    inputDmMessage.focus();

    try {
      let attData = null;
      if (fileToUpload) attData = await uploadChatAttachment(fileToUpload);
      const basePayload = {
        from_handle: currentUser.handle,
        to_handle: activeDmPeer.handle,
        content: content || (attData ? attData.name : ""),
      };
      const fullPayload = {
        ...basePayload,
        attachment_url: attData ? attData.url : null,
        attachment_name: attData ? attData.name : null,
        attachment_mime: attData ? attData.mime : null,
      };
      if (replySnap) {
        fullPayload.reply_to_id = replySnap.id;
        fullPayload.reply_to_author = replySnap.author;
        fullPayload.reply_to_content = replySnap.content;
      }

      let { error } = await db.from(DM_MSG_TABLE).insert(fullPayload);

      if (error && /column|schema cache|does not exist/i.test(String(error.message || ""))) {
        const retry = await db.from(DM_MSG_TABLE).insert(basePayload);
        error = retry.error;
      }
      if (error) throw error;
      emitirNotificacao("dm", `DM de ${currentUser.display_name}`, fullPayload.content, activeDmPeer.handle);
      await carregarMensagensDm();
    } catch (err) {
      dmMessagesCache = dmMessagesCache.filter((item) => item.id !== tempId);
      renderizarMensagensDm();
      alert(`Erro ao enviar DM: ${err.message}`);
    }
  });
}

function iniciarRealtimeDm() {
  if (dmRealtimeIniciado) return;
  dmRealtimeIniciado = true;
  db.channel("mural-dm-realtime")
    .on("postgres_changes", { event: "*", schema: "public", table: DM_REQ_TABLE }, () => carregarDmResumo())
    .on("postgres_changes", { event: "*", schema: "public", table: DM_MSG_TABLE }, () => {
      if (activeDmPeer) carregarMensagensDm();
    })
    .subscribe();
}

// My Profile
async function renderizarMeuPerfil() {
  if (!currentUser) return;
  if (myProfileDisplayName) {
    myProfileDisplayName.innerHTML = `${escapeHtml(currentUser.display_name)} <span class="profile-badges-row">${buildRoleBadgesHtml(currentUser.handle, true)}</span>`;
  }
  if (myProfileHandle) myProfileHandle.textContent = `@${currentUser.handle}`;
  if (editDisplayName) editDisplayName.value = currentUser.display_name;
  renderAvatarInto(myProfileAvatar, currentUser);
  applyBannerMedia(myProfileBanner, myProfileBannerVideo, currentUser.banner_url);

  const { count } = await db
    .from(LIKES_TABLE)
    .select("*", { count: "exact", head: true })
    .eq("target_handle", currentUser.handle);
  if (myLikeCount) myLikeCount.textContent = `❤️ ${count || 0} likes`;

  const mine = todosArquivos.filter((a) => extrairHandleComFallback(a) === currentUser.handle);
  if (myUploadsGrid) {
    if (mine.length === 0) {
      myUploadsGrid.innerHTML = '<p class="empty">Você ainda não publicou arquivos.</p>';
    } else {
      myUploadsGrid.innerHTML = "";
      mine.forEach((item) => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="card-body">
            <h4 class="card-title">${escapeHtml(item.title)}</h4>
            <p class="card-meta">${new Date(item.created_at).toLocaleString("pt-BR")}</p>
            <div class="card-actions">
              <a class="btn-link" href="${escapeHtml(item.file_url)}" target="_blank" rel="noopener">Abrir</a>
            </div>
          </div>
        `;
        myUploadsGrid.appendChild(card);
      });
    }
  }
}

async function subirImagemPerfil(file, prefix) {
  const ext = file.name.includes(".") ? file.name.split(".").pop() : "png";
  const path = `perfis/${currentUser.handle}-${prefix}-${Date.now()}.${ext}`;
  const { error } = await db.storage.from(BUCKET_NAME).upload(path, file, { cacheControl: "3600", upsert: true });
  if (error) throw error;
  const { data } = db.storage.from(BUCKET_NAME).getPublicUrl(path);
  return data.publicUrl;
}

if (formEditProfile) {
  formEditProfile.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    btnSaveProfile.disabled = true;
    profileSaveMsg.hidden = false;
    profileSaveMsg.textContent = "Salvando...";

    try {
      const updates = { display_name: editDisplayName.value.trim() || currentUser.display_name };
      if (inputAvatarFile.files[0]) {
        updates.avatar_url = await subirImagemPerfil(inputAvatarFile.files[0], "avatar");
      }
      if (inputBannerFile.files[0]) {
        updates.banner_url = await subirImagemPerfil(inputBannerFile.files[0], "banner");
      }

      const { data, error } = await db
        .from(PROFILES_TABLE)
        .update(updates)
        .eq("handle", currentUser.handle)
        .select("id, handle, display_name, avatar_url, banner_url")
        .single();

      if (error) throw error;
      const avatarChanged = Boolean(updates.avatar_url);
      const bannerChanged = Boolean(updates.banner_url);
      salvarSessao(data || { ...currentUser, ...updates });
      atualizarHeaderUsuario();
      if (avatarChanged) triggerSwapAnim(myProfileAvatar);
      if (bannerChanged) triggerSwapAnim(myProfileBanner);
      inputAvatarFile.value = "";
      inputBannerFile.value = "";
      profileSaveMsg.textContent = "Perfil atualizado!";
      await renderizarMeuPerfil();
    } catch (err) {
      alert(`Erro ao salvar perfil: ${err.message}`);
      profileSaveMsg.hidden = true;
    } finally {
      btnSaveProfile.disabled = false;
      setTimeout(() => { profileSaveMsg.hidden = true; }, 3000);
    }
  });
}

// Other User Profile Modal
let viewingHandle = null;
if (btnCloseUserProfile) btnCloseUserProfile.addEventListener("click", () => { modalUserProfile.hidden = true; });
if (modalUserProfile) modalUserProfile.addEventListener("click", (e) => { if (e.target === modalUserProfile) modalUserProfile.hidden = true; });

async function abrirPerfilUsuario(handle) {
  if (!handle) return;
  if (currentUser && handle === currentUser.handle) {
    ativarAba("perfil");
    return;
  }
  viewingHandle = handle;
  const { data: prof } = await db
    .from(PROFILES_TABLE)
    .select("handle, display_name, avatar_url, banner_url")
    .eq("handle", handle)
    .maybeSingle();

  if (!prof) {
    alert("Perfil não encontrado.");
    return;
  }

  otherProfileDisplayName.innerHTML = `${escapeHtml(prof.display_name)} <span class="profile-badges-row">${buildRoleBadgesHtml(prof.handle, false)}</span>`;
  otherProfileHandle.textContent = `@${prof.handle}`;
  renderAvatarInto(otherProfileAvatar, prof);
  applyBannerMedia(otherProfileBanner, otherProfileBannerVideo, prof.banner_url);

  await atualizarLikesOutroPerfil(handle);

  const userFiles = todosArquivos.filter((a) => extrairHandleDeAutor(a.author) === handle);
  if (userFiles.length === 0) {
    otherUploadsList.innerHTML = '<p class="dm-empty">Nenhum arquivo publicado ainda.</p>';
  } else {
    otherUploadsList.innerHTML = "";
    userFiles.forEach((f) => {
      const row = document.createElement("div");
      row.className = "mini-upload-item";
      row.innerHTML = `<span>${escapeHtml(f.title)}</span><a class="btn-link btn-small" href="${escapeHtml(f.file_url)}" target="_blank" rel="noopener">Abrir</a>`;
      otherUploadsList.appendChild(row);
    });
  }

  modalUserProfile.hidden = false;
}

async function atualizarLikesOutroPerfil(handle) {
  const { count } = await db
    .from(LIKES_TABLE)
    .select("*", { count: "exact", head: true })
    .eq("target_handle", handle);
  if (otherLikeCount) otherLikeCount.textContent = String(count || 0);

  if (currentUser && btnLikeProfile) {
    const { data: myLike } = await db
      .from(LIKES_TABLE)
      .select("id")
      .eq("target_handle", handle)
      .eq("liker_handle", currentUser.handle)
      .maybeSingle();
    const liked = Boolean(myLike);
    btnLikeProfile.classList.toggle("liked", liked);
    btnLikeProfile.innerHTML = `${liked ? "❤️" : "🤍"} <span id="otherLikeCount">${count || 0}</span>`;
  }
}

if (btnLikeProfile) {
  btnLikeProfile.addEventListener("click", async () => {
    if (!currentUser || !viewingHandle) return;
    const { data: existing } = await db
      .from(LIKES_TABLE)
      .select("id")
      .eq("target_handle", viewingHandle)
      .eq("liker_handle", currentUser.handle)
      .maybeSingle();

    if (existing) {
      await db.from(LIKES_TABLE).delete().eq("id", existing.id);
    } else {
      await db.from(LIKES_TABLE).insert({ target_handle: viewingHandle, liker_handle: currentUser.handle });
      emitirNotificacao("like", "Novo like no perfil", `${currentUser.display_name} (@${currentUser.handle}) curtiu seu perfil!`, viewingHandle);
    }
    await atualizarLikesOutroPerfil(viewingHandle);
  });
}

if (btnRequestDmFromProfile) {
  btnRequestDmFromProfile.addEventListener("click", async () => {
    if (!viewingHandle) return;
    modalUserProfile.hidden = true;
    await enviarPedidoDm(viewingHandle);
  });
}

bootApp();

document.addEventListener("click", (e) => {
  if (!e.target.closest(".msg-menu-floating") && !e.target.closest(".msg-menu") && !e.target.closest(".msg-more-btn")) {
    if (openMenuKey) {
      openMenuKey = null;
      document.querySelectorAll(".msg-menu-floating, .msg-menu").forEach((m) => m.remove());
      document.querySelectorAll(".msg-more-btn.open").forEach((b) => b.classList.remove("open"));
    }
  }
  if (!e.target.closest(".msg-group")) {
    document.querySelectorAll(".msg-group.pressed").forEach((g) => g.classList.remove("pressed"));
  }
});

function shouldShowTimestamp(prevIso, currIso) {
  if (!prevIso) return true;
  const diffMs = new Date(currIso).getTime() - new Date(prevIso).getTime();
  return diffMs >= 10 * 60 * 1000;
}

function formatDividerTime(iso) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

async function fetchProfilesByHandles(handles) {
  const unique = Array.from(new Set(handles.filter(Boolean)));
  const missing = unique.filter((h) => !profilesCache[h]);
  if (missing.length === 0) return;
  const { data } = await db
    .from(PROFILES_TABLE)
    .select("handle, display_name, avatar_url, status")
    .in("handle", missing);
  (data || []).forEach((p) => { profilesCache[p.handle] = p; });
}

function isPastSevenDays(deletedAtIso) {
  if (!deletedAtIso) return false;
  const diffMs = Date.now() - new Date(deletedAtIso).getTime();
  return diffMs >= 7 * 24 * 60 * 60 * 1000;
}

function daysLeftForDeletion(deletedAtIso) {
  const diffMs = 7 * 24 * 60 * 60 * 1000 - (Date.now() - new Date(deletedAtIso).getTime());
  return Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

function buildReactionBar(reactionsObj, onToggle) {
  const reactions = reactionsObj && typeof reactionsObj === "object" ? reactionsObj : {};
  const entries = Object.entries(reactions).filter(([, list]) => Array.isArray(list) && list.length > 0);
  if (entries.length === 0) return null;

  const wrap = document.createElement("div");
  wrap.className = "msg-reactions";
  entries.forEach(([emoji, list]) => {
    const pill = document.createElement("button");
    pill.type = "button";
    const reacted = Boolean(currentUser && list.includes(currentUser.handle));
    pill.className = "reaction-pill" + (reacted ? " reacted" : "");
    pill.textContent = `${emoji} ${list.length}`;
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      onToggle(emoji);
    });
    wrap.appendChild(pill);
  });
  return wrap;
}

async function toggleReactionInTable(tableName, msgId, currentReactions, emoji) {
  if (!currentUser) return;
  const reactions = currentReactions && typeof currentReactions === "object"
    ? JSON.parse(JSON.stringify(currentReactions))
    : {};
  const list = Array.isArray(reactions[emoji]) ? reactions[emoji] : [];
  const idx = list.indexOf(currentUser.handle);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(currentUser.handle);
  if (list.length === 0) delete reactions[emoji];
  else reactions[emoji] = list;

  await db.from(tableName).update({ reactions }).eq("id", msgId);
}

// Restore Gate buttons
if (btnCancelRestore) {
  btnCancelRestore.addEventListener("click", () => {
    pendingRestoreProfile = null;
    restoreGate.hidden = true;
    authGate.hidden = false;
  });
}

if (btnRestoreAccount) {
  btnRestoreAccount.addEventListener("click", async () => {
    if (!pendingRestoreProfile) return;
    btnRestoreAccount.disabled = true;
    try {
      const { data, error } = await db
        .from(PROFILES_TABLE)
        .update({ status: "active", deleted_at: null })
        .eq("handle", pendingRestoreProfile.handle)
        .select("id, handle, display_name, avatar_url, banner_url")
        .single();
      if (error) throw error;
      pendingRestoreProfile = null;
      restoreGate.hidden = true;
      salvarSessao(data);
      iniciarSite();
    } catch (err) {
      alert("Erro ao restaurar conta: " + err.message);
    } finally {
      btnRestoreAccount.disabled = false;
    }
  });
}

// Deactivate & Delete account in Profile
if (btnDeactivateAccount) {
  btnDeactivateAccount.addEventListener("click", async () => {
    if (!currentUser) return;
    if (!confirm("Desativar sua conta? Você pode restaurar quando entrar de novo.")) return;
    const { error } = await db
      .from(PROFILES_TABLE)
      .update({ status: "deactivated" })
      .eq("handle", currentUser.handle);
    if (error) { alert("Erro: " + error.message); return; }
    storageRemove(LOCAL_ACCOUNT_KEY);
    currentUser = null;
    location.reload();
  });
}

if (btnDeleteAccount) {
  btnDeleteAccount.addEventListener("click", async () => {
    if (!currentUser) return;
    if (!confirm("Sua conta ficará agendada para exclusão e será apagada definitivamente após 7 dias (liberando seu @ para outra pessoa). Se você entrar antes dos 7 dias, pode restaurar. Continuar?")) return;
    const { error } = await db
      .from(PROFILES_TABLE)
      .update({ status: "deleted", deleted_at: new Date().toISOString() })
      .eq("handle", currentUser.handle);
    if (error) { alert("Erro: " + error.message); return; }
    storageRemove(LOCAL_ACCOUNT_KEY);
    currentUser = null;
    location.reload();
  });
}

if (btnCancelGlobalReply) {
  btnCancelGlobalReply.addEventListener("click", () => {
    replyingGlobal = null;
    globalReplyBar.hidden = true;
  });
}

if (btnCancelDmReply) {
  btnCancelDmReply.addEventListener("click", () => {
    replyingDm = null;
    dmReplyBar.hidden = true;
  });
}

function setGlobalReply(msg) {
  replyingGlobal = {
    id: msg.id,
    author: limparNomeExibicao(msg.author),
    content: msg.content || "",
  };
  globalReplyAuthor.textContent = replyingGlobal.author;
  globalReplyContent.textContent = replyingGlobal.content;
  globalReplyBar.hidden = false;
  inputChatMessage.focus();
}

function setDmReply(msg, authorName) {
  replyingDm = {
    id: msg.id,
    author: authorName,
    content: msg.content || "",
  };
  dmReplyAuthor.textContent = authorName;
  dmReplyContent.textContent = replyingDm.content;
  dmReplyBar.hidden = false;
  inputDmMessage.focus();
}

function attachLongPress(bubbleEl, groupEl) {
  let timer = null;
  const show = () => {
    document.querySelectorAll(".msg-group.pressed").forEach((g) => {
      if (g !== groupEl) g.classList.remove("pressed");
    });
    groupEl.classList.add("pressed");
  };
  bubbleEl.addEventListener("click", (e) => {
    if (e.target.closest("a") || e.target.closest("button")) return;
    e.stopPropagation();
    show();
  });
  bubbleEl.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") {
      timer = setTimeout(show, 320);
    }
  });
  bubbleEl.addEventListener("pointerup", () => clearTimeout(timer));
  bubbleEl.addEventListener("pointerleave", () => clearTimeout(timer));
  bubbleEl.addEventListener("pointercancel", () => clearTimeout(timer));
  bubbleEl.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    show();
  });
}

function renderReplyQuote(replyAuthor, replyContent) {
  if (!replyContent && !replyAuthor) return null;
  const q = document.createElement("div");
  q.className = "msg-reply-quote";
  q.innerHTML = `<span class="msg-reply-quote-author">${escapeHtml(replyAuthor || "Mensagem")}:</span>${escapeHtml(replyContent || "")}`;
  return q;
}

function closeAllMsgMenus() {
  openMenuKey = null;
  document.querySelectorAll(".msg-menu-floating, .msg-menu").forEach((m) => m.remove());
  document.querySelectorAll(".msg-more-btn.open").forEach((b) => b.classList.remove("open"));
}

function openFloatingMenu(anchorBtn, menuEl) {
  menuEl.classList.add("msg-menu-floating");
  menuEl.style.visibility = "hidden";
  document.body.appendChild(menuEl);

  const btnRect = anchorBtn.getBoundingClientRect();
  const menuRect = menuEl.getBoundingClientRect();
  const pad = 8;

  let left = btnRect.left;
  if (left + menuRect.width > window.innerWidth - pad) {
    left = window.innerWidth - menuRect.width - pad;
  }
  if (left < pad) left = pad;

  let top = btnRect.bottom + 4;
  if (top + menuRect.height > window.innerHeight - pad) {
    top = btnRect.top - menuRect.height - 4;
  }
  if (top < pad) top = pad;

  menuEl.style.left = `${left}px`;
  menuEl.style.top = `${top}px`;
  menuEl.style.visibility = "visible";
}

function isSameAuthorGroup(prevAuthorKey, currAuthorKey, prevIso, currIso) {
  if (!prevAuthorKey || !prevIso) return false;
  if (prevAuthorKey !== currAuthorKey) return false;
  const diffMs = new Date(currIso).getTime() - new Date(prevIso).getTime();
  return diffMs < 10 * 60 * 1000;
}

const DEV_HANDLES = new Set(["alek", "alekine28ff"]);
const VERIFIED_HANDLES = new Set(["zzpff", "biel", "alek", "alekine28ff"]);
const NOTIF_TABLE = "notificacoes_app";
const LOCAL_NOTIF_ENABLED_KEY = "mural_notif_enabled_v1";

const btnNotifications = document.getElementById("btnNotifications");
const myProfileBannerVideo = document.getElementById("myProfileBannerVideo");
const otherProfileBannerVideo = document.getElementById("otherProfileBannerVideo");

const inputChatFile = document.getElementById("inputChatFile");
const btnChatRecordAudio = document.getElementById("btnChatRecordAudio");
const globalAttachPreview = document.getElementById("globalAttachPreview");

const inputDmFile = document.getElementById("inputDmFile");
const btnDmRecordAudio = document.getElementById("btnDmRecordAudio");
const dmAttachPreview = document.getElementById("dmAttachPreview");

let pendingGlobalFile = null;
let pendingDmFile = null;
let mediaRecorderRef = null;
let recordedChunks = [];
let recordingTarget = null;
let notifRealtimeIniciado = false;
let lastSeenNotifId = 0;

const toastStack = document.createElement("div");
toastStack.className = "toast-stack";
document.body.appendChild(toastStack);

function showToast(title, body) {
  const el = document.createElement("div");
  el.className = "toast-item";
  el.innerHTML = `<strong>${escapeHtml(title)}</strong><div>${escapeHtml(body)}</div>`;
  toastStack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 4200);
}

function isDevHandle(handle) {
  return DEV_HANDLES.has(String(handle || "").toLowerCase());
}

function isVerifiedHandle(handle) {
  return VERIFIED_HANDLES.has(String(handle || "").toLowerCase());
}

function isVideoUrl(url = "") {
  return /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(String(url));
}

function buildRoleBadgesHtml(handle, showOwnerTag = false) {
  const h = String(handle || "").toLowerCase();
  const parts = [];
  if (isDevHandle(h)) {
    parts.push('<span class="tag-badge tag-dev">Dev</span>');
  } else if (showOwnerTag && isAdmin()) {
    parts.push('<span class="tag-badge tag-dono">Modo dono</span>');
  }
  if (isVerifiedHandle(h)) {
    parts.push('<span class="tag-badge tag-verified" title="Verificado">✓</span>');
  }
  return parts.join(" ");
}

function applyBannerMedia(bannerEl, videoEl, url) {
  if (!bannerEl) return;
  if (url && isVideoUrl(url)) {
    bannerEl.style.backgroundImage = "";
    if (videoEl) {
      videoEl.src = url;
      videoEl.hidden = false;
      videoEl.play().catch(() => {});
    }
  } else {
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.hidden = true;
    }
    bannerEl.style.backgroundImage = url ? `url("${url}")` : "";
  }
}

function triggerSwapAnim(el) {
  if (!el) return;
  el.classList.remove("media-anim-swap");
  void el.offsetWidth;
  el.classList.add("media-anim-swap");
}

function atualizarBotaoNotif() {
  if (!btnNotifications) return;
  const enabled = storageGet(LOCAL_NOTIF_ENABLED_KEY) === "true";
  btnNotifications.classList.toggle("enabled", enabled);
  btnNotifications.title = enabled ? "Notificações ativadas (clique para desativar)" : "Ativar notificações";
}

if (btnNotifications) {
  btnNotifications.addEventListener("click", async () => {
    const current = storageGet(LOCAL_NOTIF_ENABLED_KEY) === "true";
    if (current) {
      storageSet(LOCAL_NOTIF_ENABLED_KEY, "false");
      atualizarBotaoNotif();
      showToast("Notificações", "Notificações desativadas neste navegador.");
      return;
    }

    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {}
    }
    storageSet(LOCAL_NOTIF_ENABLED_KEY, "true");
    atualizarBotaoNotif();
    showToast("Notificações", "Notificações ativadas! Você receberá avisos de mensagens, curtidas e novidades.");
  });
}

async function emitirNotificacao(tipo, titulo, mensagem, targetHandle = null) {
  try {
    await db.from(NOTIF_TABLE).insert({
      actor_handle: currentUser ? currentUser.handle : "sistema",
      target_handle: targetHandle,
      tipo,
      titulo,
      mensagem,
    });
  } catch {}
}

function iniciarRealtimeNotificacoes() {
  if (notifRealtimeIniciado) return;
  notifRealtimeIniciado = true;

  db.channel("mural-notif-realtime")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: NOTIF_TABLE }, (payload) => {
      const n = payload.new;
      if (!n || (n.id && n.id <= lastSeenNotifId)) return;
      if (n.id) lastSeenNotifId = n.id;

      if (currentUser && n.actor_handle === currentUser.handle) return;
      if (n.target_handle && currentUser && n.target_handle !== currentUser.handle) return;

      const enabled = storageGet(LOCAL_NOTIF_ENABLED_KEY) === "true";
      if (!enabled) return;

      showToast(n.titulo || "Notificação", n.mensagem || "");
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          new Notification(n.titulo || "Mural Compartilhado", { body: n.mensagem || "" });
        } catch {}
      }
    })
    .subscribe();
}

async function uploadChatAttachment(file) {
  const ext = file.name.includes(".") ? file.name.split(".").pop() : "bin";
  const path = `chat/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await db.storage.from(BUCKET_NAME).upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const { data } = db.storage.from(BUCKET_NAME).getPublicUrl(path);
  return {
    url: data.publicUrl,
    name: file.name,
    mime: file.type || "",
  };
}

function renderAttachPreview(barEl, fileObj, onClear) {
  if (!barEl) return;
  if (!fileObj) {
    barEl.hidden = true;
    barEl.innerHTML = "";
    return;
  }
  barEl.hidden = false;
  barEl.innerHTML = `
    <span>Anexo pronto: <strong>${escapeHtml(fileObj.name)}</strong></span>
    <button type="button" class="btn-icon reply-cancel-btn" aria-label="Remover anexo">&times;</button>
  `;
  barEl.querySelector("button").addEventListener("click", onClear);
}

if (inputChatFile) {
  inputChatFile.addEventListener("change", () => {
    const f = inputChatFile.files[0];
    if (!f) return;
    pendingGlobalFile = f;
    renderAttachPreview(globalAttachPreview, f, () => {
      pendingGlobalFile = null;
      inputChatFile.value = "";
      renderAttachPreview(globalAttachPreview, null);
    });
  });
}

if (inputDmFile) {
  inputDmFile.addEventListener("change", () => {
    const f = inputDmFile.files[0];
    if (!f) return;
    pendingDmFile = f;
    renderAttachPreview(dmAttachPreview, f, () => {
      pendingDmFile = null;
      inputDmFile.value = "";
      renderAttachPreview(dmAttachPreview, null);
    });
  });
}

async function toggleAudioRecording(mode) {
  const btn = mode === "global" ? btnChatRecordAudio : btnDmRecordAudio;
  if (mediaRecorderRef && mediaRecorderRef.state === "recording") {
    mediaRecorderRef.stop();
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("Seu navegador não suporta gravação de áudio.");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    recordingTarget = mode;
    mediaRecorderRef = new MediaRecorder(stream);
    mediaRecorderRef.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };
    mediaRecorderRef.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      btn.classList.remove("recording");
      const blob = new Blob(recordedChunks, { type: "audio/webm" });
      const file = new File([blob], `audio-${Date.now()}.webm`, { type: "audio/webm" });
      if (recordingTarget === "global") {
        pendingGlobalFile = file;
        renderAttachPreview(globalAttachPreview, file, () => {
          pendingGlobalFile = null;
          renderAttachPreview(globalAttachPreview, null);
        });
      } else {
        pendingDmFile = file;
        renderAttachPreview(dmAttachPreview, file, () => {
          pendingDmFile = null;
          renderAttachPreview(dmAttachPreview, null);
        });
      }
      mediaRecorderRef = null;
      recordingTarget = null;
    };
    mediaRecorderRef.start();
    btn.classList.add("recording");
    showToast("Gravando áudio", "Clique no microfone novamente para parar e anexar.");
  } catch (err) {
    alert("Não foi possível acessar o microfone: " + err.message);
  }
}

if (btnChatRecordAudio) btnChatRecordAudio.addEventListener("click", () => toggleAudioRecording("global"));
if (btnDmRecordAudio) btnDmRecordAudio.addEventListener("click", () => toggleAudioRecording("dm"));

function renderMediaBlock(attUrl, attName, attMime) {
  if (!attUrl) return null;
  const wrap = document.createElement("div");
  wrap.className = "msg-media";
  const nameOrUrl = String(attName || attUrl || "").toLowerCase();
  const mime = String(attMime || "").toLowerCase();

  const isImg = mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(nameOrUrl);
  const isVid = mime.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(nameOrUrl);
  const isAud = mime.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|opus|flac|webm)(\?.*)?$/i.test(nameOrUrl) && !isVid;

  if (isImg) {
    const img = document.createElement("img");
    img.src = attUrl;
    img.alt = attName || "Imagem";
    img.addEventListener("click", () => { lightboxImg.src = attUrl; lightbox.hidden = false; });
    wrap.appendChild(img);
  } else if (isVid) {
    const video = document.createElement("video");
    video.src = attUrl;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    wrap.appendChild(video);
  } else if (isAud) {
    const audio = document.createElement("audio");
    audio.src = attUrl;
    audio.controls = true;
    audio.preload = "metadata";
    wrap.appendChild(audio);
  } else {
    const a = document.createElement("a");
    a.className = "msg-file-link";
    a.href = attUrl;
    a.target = "_blank";
    a.rel = "noopener";
    a.download = attName || "arquivo";
    a.textContent = `📎 ${attName || "Baixar arquivo"}`;
    wrap.appendChild(a);
  }
  return wrap;
}

function extrairHandleComFallback(item) {
  const h = extrairHandleDeAutor(item.author);
  if (h) return h;
  if (currentUser && item.author && item.author.trim().toLowerCase() === currentUser.display_name.trim().toLowerCase()) {
    return currentUser.handle;
  }
  return null;
}

function hasVisibleText(str = "") {
  const cleaned = String(str)
    .replace(/[\u200B-\u200D\uFEFF\u2060\u180E\u034F\u2800\u00A0]/g, "")
    .trim();
  return cleaned.length > 0;
}

function sanitizeDisplayName(str = "") {
  return String(str)
    .replace(/[\u200B-\u200D\uFEFF\u2060\u180E\u034F\u2800]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function updateMessageContentReliable(tableName, msgId, newContent) {
  let res = await db
    .from(tableName)
    .update({ content: newContent, edited: true })
    .eq("id", msgId)
    .select("id, content, edited");

  if (res.error && /column|schema cache|does not exist/i.test(String(res.error.message || ""))) {
    res = await db
      .from(tableName)
      .update({ content: newContent })
      .eq("id", msgId)
      .select("id, content");
  }
  if (res.error) throw res.error;
  return res.data && res.data[0] ? res.data[0] : { id: msgId, content: newContent, edited: true };
}

function scrollToRepliedMessage(containerEl, replyId) {
  if (!containerEl || replyId === null || replyId === undefined) return;
  const target = containerEl.querySelector(`[data-msg-id="${CSS.escape(String(replyId))}"]`);
  if (!target) {
    showToast("Mensagem", "A mensagem original não está carregada nesta visualização.");
    return;
  }
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.classList.remove("reply-highlight");
  void target.offsetWidth;
  target.classList.add("reply-highlight");
  setTimeout(() => target.classList.remove("reply-highlight"), 1400);
}
