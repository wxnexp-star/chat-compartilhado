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

async function sha256Hex(texto) {
  const data = new TextEncoder().encode(texto);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// State
let currentUser = null; // { id, handle, display_name, avatar_url, banner_url }
let todosArquivos = [];
let todasMensagensChat = [];
let abaAtual = "home";
let chatSubAba = "universal";
let activeDmPeer = null; // { handle, display_name, avatar_url }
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
let replyingGlobal = null; // { id, author, content }
let replyingDm = null;     // { id, author, content }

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
  if (profile && profile.avatar_url) {
    el.innerHTML = `<img src="${escapeHtml(profile.avatar_url)}" alt="" />`;
  } else {
    const letter = ((profile && (profile.display_name || profile.handle)) || "?").charAt(0).toUpperCase();
    el.textContent = letter;
  }
}

function mostrarStatus(texto) {
  statusMsg.textContent = texto;
  statusMsg.hidden = false;
  setTimeout(() => { statusMsg.hidden = true; }, 4500);
}

function gerarTokenSeguro() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID() + "-" + Date.now();
  return Date.now() + "-" + Math.random().toString(36).slice(2);
}

function isAdmin() {
  return localStorage.getItem(LOCAL_ADMIN_KEY) === "true";
}

function atualizarBadgeAdmin() {
  btnAdminBadge.hidden = !isAdmin();
  if (!viewChat.hidden && chatSubAba === "universal") renderizarMensagensChat();
}

function getMeusTokens() {
  try { return JSON.parse(localStorage.getItem(LOCAL_TOKENS_KEY) || "{}"); } catch { return {}; }
}
function salvarMeuToken(id, token) {
  const t = getMeusTokens(); t[String(id)] = token; localStorage.setItem(LOCAL_TOKENS_KEY, JSON.stringify(t));
}
function removerMeuToken(id) {
  const t = getMeusTokens(); delete t[String(id)]; localStorage.setItem(LOCAL_TOKENS_KEY, JSON.stringify(t));
}

function getMeusChatTokens() {
  try { return JSON.parse(localStorage.getItem(LOCAL_CHAT_TOKENS_KEY) || "{}"); } catch { return {}; }
}
function salvarMeuChatToken(id, token) {
  const t = getMeusChatTokens(); t[String(id)] = token; localStorage.setItem(LOCAL_CHAT_TOKENS_KEY, JSON.stringify(t));
}
function removerMeuChatToken(id) {
  const t = getMeusChatTokens(); delete t[String(id)]; localStorage.setItem(LOCAL_CHAT_TOKENS_KEY, JSON.stringify(t));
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
logoTitulo.addEventListener("dblclick", async () => {
  if (isAdmin()) {
    if (confirm("Desativar o Modo Dono neste computador?")) {
      localStorage.removeItem(LOCAL_ADMIN_KEY);
      atualizarBadgeAdmin();
      renderizarGaleria();
      mostrarStatus("Modo Dono desativado.");
    }
    return;
  }
  const tentativa = prompt("Digite a senha de dono do site:");
  if (tentativa === null) return;
  if ((await sha256Hex(tentativa)) === SENHA_ADMIN_HASH) {
    localStorage.setItem(LOCAL_ADMIN_KEY, "true");
    atualizarBadgeAdmin();
    renderizarGaleria();
    mostrarStatus("Modo Dono ativado!");
  } else {
    alert("Senha incorreta.");
  }
});

btnAdminBadge.addEventListener("click", () => {
  if (confirm("Sair do Modo Dono neste computador?")) {
    localStorage.removeItem(LOCAL_ADMIN_KEY);
    atualizarBadgeAdmin();
    renderizarGaleria();
  }
});

// Auth Tabs
authTabLogin.addEventListener("click", () => {
  authTabLogin.classList.add("active");
  authTabRegister.classList.remove("active");
  formAuthLogin.hidden = false;
  formAuthRegister.hidden = true;
  authError.hidden = true;
});

authTabRegister.addEventListener("click", () => {
  authTabRegister.classList.add("active");
  authTabLogin.classList.remove("active");
  formAuthRegister.hidden = false;
  formAuthLogin.hidden = true;
  authError.hidden = true;
});

function showAuthError(msg) {
  authError.textContent = msg;
  authError.hidden = false;
}

function salvarSessao(profile) {
  currentUser = {
    id: profile.id,
    handle: profile.handle,
    display_name: profile.display_name,
    avatar_url: profile.avatar_url || "",
    banner_url: profile.banner_url || "",
  };
  localStorage.setItem(LOCAL_ACCOUNT_KEY, JSON.stringify(currentUser));
  localStorage.setItem(LOCAL_SITE_UNLOCKED_KEY, "true");
}

function atualizarHeaderUsuario() {
  if (!currentUser) {
    btnHeaderPerfil.hidden = true;
    return;
  }
  btnHeaderPerfil.hidden = false;
  renderAvatarInto(headerAvatarWrap, currentUser);
  headerUserLabel.textContent = `@${currentUser.handle}`;
  uploadAuthorLabel.textContent = `${currentUser.display_name} (@${currentUser.handle})`;
  chatCurrentUser.textContent = `${currentUser.display_name} (@${currentUser.handle})`;
}

function iniciarSite() {
  siteGate.hidden = true;
  authGate.hidden = true;
  document.body.classList.remove("gate-locked");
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

// Boot: se já estiver logado na conta, pula senha do site E login!
async function bootApp() {
  const saved = localStorage.getItem(LOCAL_ACCOUNT_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.handle) {
        currentUser = parsed;
        iniciarSite();
        const { data } = await db
          .from(PROFILES_TABLE)
          .select("id, handle, display_name, avatar_url, banner_url, status")
          .eq("handle", parsed.handle)
          .maybeSingle();
        if (data && (!data.status || data.status === "active")) {
          salvarSessao(data);
          atualizarHeaderUsuario();
        } else if (data && data.status !== "active") {
          localStorage.removeItem(LOCAL_ACCOUNT_KEY);
          currentUser = null;
          document.body.classList.add("gate-locked");
          siteGate.hidden = true;
          authGate.hidden = false;
          loginHandle.focus();
        }
        return;
      }
    } catch {
      localStorage.removeItem(LOCAL_ACCOUNT_KEY);
    }
  }

  if (localStorage.getItem(LOCAL_SITE_UNLOCKED_KEY) === "true") {
    document.body.classList.add("gate-locked");
    siteGate.hidden = true;
    authGate.hidden = false;
    loginHandle.focus();
    return;
  }

  // Não logado -> pede a senha do site primeiro
  document.body.classList.add("gate-locked");
  siteGate.hidden = false;
  authGate.hidden = true;
  inputSitePass.focus();
}

formSiteGate.addEventListener("submit", async (e) => {
  e.preventDefault();
  const digitada = inputSitePass.value.trim();
  if ((await sha256Hex(digitada)) === SENHA_SITE_HASH) {
    localStorage.setItem(LOCAL_SITE_UNLOCKED_KEY, "true");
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

formAuthRegister.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.hidden = true;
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

  // Se existir uma conta deletada há 7+ dias com esse @, remove para liberar o username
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

  salvarSessao(data);
  iniciarSite();
});

formAuthLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.hidden = true;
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

  salvarSessao(data);
  iniciarSite();
});

btnLogoutAccount.addEventListener("click", () => {
  if (!confirm("Sair da sua conta?")) return;
  localStorage.removeItem(LOCAL_ACCOUNT_KEY);
  currentUser = null;
  activeDmPeer = null;
  location.reload();
});

// Navigation Tabs
function ativarAba(aba) {
  abaAtual = aba;
  tabHome.classList.toggle("active", aba === "home");
  tabChat.classList.toggle("active", aba === "chat");
  tabPerfil.classList.toggle("active", aba === "perfil");

  viewHome.hidden = aba !== "home";
  viewChat.hidden = aba !== "chat";
  viewPerfil.hidden = aba !== "perfil";
  btnAbrirUpload.hidden = aba !== "home";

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

tabHome.addEventListener("click", () => ativarAba("home"));
tabChat.addEventListener("click", () => ativarAba("chat"));
tabPerfil.addEventListener("click", () => ativarAba("perfil"));
btnHeaderPerfil.addEventListener("click", () => ativarAba("perfil"));

// Home Gallery
async function carregarArquivos() {
  const { data, error } = await db
    .from(TABLE_NAME)
    .select("id, title, author, description, file_name, file_url, mime_type, file_size, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    galeria.innerHTML = `<p class="empty">Erro ao carregar arquivos: ${escapeHtml(error.message)}</p>`;
    return;
  }
  todosArquivos = data || [];
  renderizarGaleria();
  if (!viewPerfil.hidden) renderizarMeuPerfil();
}

function extrairHandleDeAutor(authorStr = "") {
  const m = String(authorStr).match(/@([a-z0-9._-]+)/i);
  return m ? m[1].toLowerCase() : null;
}

function renderizarGaleria() {
  const termo = inputBusca.value.trim().toLowerCase();
  const tipoSelecionado = filtroTipo.value;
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
btnAbrirUpload.addEventListener("click", () => { atualizarHeaderUsuario(); modalUpload.hidden = false; });
btnFecharModal.addEventListener("click", () => { modalUpload.hidden = true; });
btnFecharLightbox.addEventListener("click", () => { lightbox.hidden = true; });
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.hidden = true; });
inputArquivo.addEventListener("change", () => {
  const file = inputArquivo.files[0];
  if (file) labelArquivo.textContent = `${file.name} (${formatarTamanho(file.size)})`;
});
dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault(); dropzone.classList.remove("dragover");
  if (e.dataTransfer.files.length > 0) {
    inputArquivo.files = e.dataTransfer.files;
    labelArquivo.textContent = `${e.dataTransfer.files[0].name} (${formatarTamanho(e.dataTransfer.files[0].size)})`;
  }
});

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

inputBusca.addEventListener("input", renderizarGaleria);
filtroTipo.addEventListener("change", renderizarGaleria);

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
chatSubUniversal.addEventListener("click", () => {
  chatSubAba = "universal";
  chatSubUniversal.classList.add("active");
  chatSubDm.classList.remove("active");
  chatRoomUniversal.hidden = false;
  chatRoomDm.hidden = true;
});

chatSubDm.addEventListener("click", () => {
  chatSubAba = "dm";
  chatSubDm.classList.add("active");
  chatSubUniversal.classList.remove("active");
  chatRoomUniversal.hidden = true;
  chatRoomDm.hidden = false;
  carregarDmResumo();
});

// Chat Universal
async function carregarMensagensChat() {
  const { data, error } = await db
    .from(CHAT_TABLE)
    .select("id, author, content, created_at, edited, reactions, reply_to_id, reply_to_author, reply_to_content, attachment_url, attachment_name, attachment_mime")
    .order("created_at", { ascending: true });

  if (error) {
    chatMessages.innerHTML = `<p class="empty">Erro ao carregar mensagens. Verifique se a tabela <strong>${CHAT_TABLE}</strong> existe no Supabase (e se rodou o SQL v11).</p>`;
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

    // Coluna do avatar (só mostra foto na 1ª mensagem do bloco do autor)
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

    // Nome + Hor
