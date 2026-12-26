const STORAGE_KEY = 'devisrelance.workspace.v1';

const clientForm = document.querySelector('#client-form');
const quoteForm = document.querySelector('#quote-form');
const clientList = document.querySelector('#client-list');
const quoteList = document.querySelector('#quote-list');
const quoteClient = document.querySelector('#quote-client');
const reminderHistory = document.querySelector('#reminder-history');
const composeReminder = document.querySelector('#compose-reminder');
const reminderComposer = document.querySelector('#reminder-composer');
const selectedRecipients = document.querySelector('#selected-recipients');
const reminderSubject = document.querySelector('#reminder-subject');
const reminderBody = document.querySelector('#reminder-body');
const selectionHelp = document.querySelector('#selection-help');
const workspaceStatus = document.querySelector('#workspace-status');

let selectedQuoteIds = new Set();
let activeReminderQuoteIds = [];

const loadState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.clients) && Array.isArray(saved.quotes) && Array.isArray(saved.reminders)) {
      return saved;
    }
  } catch {
  }
  return { clients: [], quotes: [], reminders: [] };
};

let state = {clients:[],quotes:[],reminders:[]};
let cloud=null, userId=null, pending=Promise.resolve();
const cloudStatus = msg => {document.querySelector('#cloud-status').textContent=msg;};

const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const saveState = () => {
  if (!cloud || !userId) return false;
  const id=userId, data=JSON.parse(JSON.stringify(state));
  pending=pending.then(async()=>{
    const {error}=await cloud.from('workspaces').upsert({user_id:id,data,updated_at:new Date().toISOString()});
    if(error) throw error;
    cloudStatus('Données synchronisées.');
  }).catch(e=>cloudStatus('Échec de sauvegarde : '+e.message));
  return true;
};
const setStatus = (message) => {
  workspaceStatus.textContent = message;
};

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;'
}[character]));

const formatDate = (value) => new Date(value).toLocaleString('fr-FR');

const formatAmount = (value) => new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR'
}).format(Number(value) || 0);

const getClient = (id) => state.clients.find((client) => client.id === id);
const getQuote = (id) => state.quotes.find((quote) => quote.id === id);

const clientLabel = (client) => client?.company ? `${client.name} (${client.company})` : client?.name || 'Client supprimé';

const getQuoteStatus = (quoteId) => {
  const reminders = state.reminders.filter((reminder) => reminder.quoteIds.includes(quoteId));
  if (reminders.some((reminder) => reminder.status === 'sent')) {
    return { label: 'Relancé', className: 'badge-active' };
  }
  if (reminders.some((reminder) => reminder.status === 'prepared')) {
    return { label: 'À confirmer', className: 'badge-waiting' };
  }
  return { label: 'En attente', className: 'badge-waiting' };
};

const renderStats = () => {
  document.querySelector('#stat-clients').textContent = state.clients.length;
  document.querySelector('#stat-quotes').textContent = state.quotes.filter((quote) => getQuoteStatus(quote.id).label !== 'Relancé').length;
  document.querySelector('#stat-reminders').textContent = state.reminders.filter((reminder) => reminder.status === 'sent').length;
};

const renderClients = () => {
  document.querySelector('#client-count').textContent = state.clients.length;
  if (!state.clients.length) {
    clientList.innerHTML = '<p class="empty-state">Aucun client pour le moment. Ajoute ton premier client avec le formulaire.</p>';
    return;
  }
  clientList.innerHTML = state.clients.map((client) => `
    <article class="workspace-item">
      <div class="item-main">
        <strong>${escapeHtml(client.name)}</strong>
        <small>${escapeHtml(client.company || client.email)}</small>
        <small>${escapeHtml(client.email)}</small>
      </div>
      <div class="item-actions">
        <button class="button button-secondary button-small" type="button" data-action="add-quote" data-id="${escapeHtml(client.id)}">Devis</button>
        <button class="icon-button" type="button" data-action="delete-client" data-id="${escapeHtml(client.id)}" aria-label="Supprimer ${escapeHtml(client.name)}">×</button>
      </div>
    </article>
  `).join('');
};

const renderQuoteOptions = () => {
  const currentValue = quoteClient.value;
  quoteClient.innerHTML = '<option value="">Sélectionne un client</option>' + state.clients.map((client) => `
    <option value="${escapeHtml(client.id)}">${escapeHtml(clientLabel(client))}</option>
  `).join('');
  if (state.clients.some((client) => client.id === currentValue)) {
    quoteClient.value = currentValue;
  }
};

const renderQuotes = () => {
  document.querySelector('#quote-count').textContent = state.quotes.length;
  if (!state.quotes.length) {
    quoteList.innerHTML = '<p class="empty-state">Aucun devis pour le moment. Ajoute un client puis crée ton premier devis.</p>';
    return;
  }
  quoteList.innerHTML = state.quotes.map((quote) => {
    const client = getClient(quote.clientId);
    const status = getQuoteStatus(quote.id);
    const checked = selectedQuoteIds.has(quote.id) ? 'checked' : '';
    return `
      <article class="workspace-item quote-item">
        <label class="quote-select">
          <input type="checkbox" data-action="select-quote" data-id="${escapeHtml(quote.id)}" ${checked} aria-label="Sélectionner le devis ${escapeHtml(quote.number)}">
        </label>
        <div class="item-main">
          <strong>${escapeHtml(quote.number)}</strong>
          <small>${escapeHtml(clientLabel(client))} · ${escapeHtml(formatAmount(quote.amount))}</small>
        </div>
        <span class="badge ${status.className}">${status.label}</span>
        <div class="item-actions">
          <button class="icon-button" type="button" data-action="delete-quote" data-id="${escapeHtml(quote.id)}" aria-label="Supprimer le devis ${escapeHtml(quote.number)}">×</button>
        </div>
      </article>
    `;
  }).join('');
};

const renderReminderHistory = () => {
  if (!state.reminders.length) {
    reminderHistory.innerHTML = '<p class="empty-state">Aucune relance pour le moment. Sélectionne un ou plusieurs devis pour en préparer une.</p>';
    return;
  }
  reminderHistory.innerHTML = state.reminders.map((reminder) => {
    const client = getClient(reminder.clientId);
    const quotes = reminder.quoteIds.map(getQuote).filter(Boolean);
    const quoteNumbers = quotes.map((quote) => quote.number).join(', ');
    const sent = reminder.status === 'sent';
    return `
      <article class="workspace-item reminder-item">
        <div class="item-main">
          <strong>${escapeHtml(clientLabel(client))}</strong>
          <small>${escapeHtml(quoteNumbers)} · ${escapeHtml(formatDate(reminder.createdAt))}</small>
          <small>${escapeHtml(reminder.subject)}</small>
        </div>
        <span class="badge ${sent ? 'badge-active' : 'badge-waiting'}">${sent ? 'Envoyée' : 'À confirmer'}</span>
        ${sent ? '' : `<button class="button button-secondary button-small" type="button" data-action="mark-sent" data-id="${escapeHtml(reminder.id)}">Marquer envoyée</button>`}
      </article>
    `;
  }).join('');
};

const updateComposeButton = () => {
  const count = selectedQuoteIds.size;
  composeReminder.disabled = count === 0;
  composeReminder.textContent = count ? `Préparer la relance (${count})` : 'Préparer la relance';
  selectionHelp.textContent = count ? `${count} devis sélectionné${count > 1 ? 's' : ''}.` : 'Coche les devis à relancer.';
};

const render = () => {
  selectedQuoteIds = new Set([...selectedQuoteIds].filter((id) => state.quotes.some((quote) => quote.id === id)));
  renderStats();
  renderClients();
  renderQuoteOptions();
  renderQuotes();
  renderReminderHistory();
  updateComposeButton();
};

clientForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.querySelector('#client-name').value.trim();
  const company = document.querySelector('#client-company').value.trim();
  const email = document.querySelector('#client-email').value.trim();
  if (!name || !email) {
    setStatus('Le nom et l’e-mail sont obligatoires.');
    return;
  }
  if (state.clients.some((client) => client.email.toLowerCase() === email.toLowerCase())) {
    setStatus('Un client avec cet e-mail existe déjà.');
    return;
  }
  state.clients.push({ id: uid(), name, company, email, createdAt: new Date().toISOString() });
  saveState();
  clientForm.reset();
  render();
  setStatus('Client ajouté.');
});

quoteForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const clientId = quoteClient.value;
  const amount = Number(document.querySelector('#quote-amount').value);
  if (!getClient(clientId)) {
    setStatus('Sélectionne d’abord un client.');
    return;
  }
  if (!Number.isFinite(amount) || amount < 0) {
    setStatus('Saisis un montant valide.');
    return;
  }
  const number = `DR-${String(Date.now()).slice(-8)}`;
  state.quotes.push({ id: uid(), number, clientId, amount, createdAt: new Date().toISOString() });
  saveState();
  quoteForm.reset();
  render();
  setStatus('Devis créé.');
});

clientList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }
  const { action, id } = button.dataset;
  if (action === 'add-quote') {
    quoteClient.value = id;
    document.querySelector('#quote-amount').focus();
    quoteForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (action === 'delete-client') {
    const client = getClient(id);
    if (!client || !window.confirm(`Supprimer ${client.name}, ses devis et ses relances ?`)) {
      return;
    }
    const quoteIds = state.quotes.filter((quote) => quote.clientId === id).map((quote) => quote.id);
    state.clients = state.clients.filter((item) => item.id !== id);
    state.quotes = state.quotes.filter((quote) => quote.clientId !== id);
    state.reminders = state.reminders.filter((reminder) => reminder.clientId !== id);
    selectedQuoteIds = new Set([...selectedQuoteIds].filter((quoteId) => !quoteIds.includes(quoteId)));
    saveState();
    render();
    setStatus('Client supprimé.');
  }
});

quoteList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action="delete-quote"]');
  if (!button) {
    return;
  }
  const { id } = button.dataset;
  if (!window.confirm('Supprimer ce devis ?')) {
    return;
  }
  state.quotes = state.quotes.filter((quote) => quote.id !== id);
  state.reminders = state.reminders.map((reminder) => ({
    ...reminder,
    quoteIds: reminder.quoteIds.filter((quoteId) => quoteId !== id)
  })).filter((reminder) => reminder.quoteIds.length);
  selectedQuoteIds.delete(id);
  saveState();
  render();
  setStatus('Devis supprimé.');
});

quoteList.addEventListener('change', (event) => {
  const checkbox = event.target.closest('input[data-action="select-quote"]');
  if (!checkbox) {
    return;
  }
  if (checkbox.checked) {
    selectedQuoteIds.add(checkbox.dataset.id);
  } else {
    selectedQuoteIds.delete(checkbox.dataset.id);
  }
  reminderComposer.hidden = true;
  activeReminderQuoteIds = [];
  updateComposeButton();
});

composeReminder.addEventListener('click', () => {
  activeReminderQuoteIds = state.quotes.filter((quote) => selectedQuoteIds.has(quote.id)).map((quote) => quote.id);
  if (!activeReminderQuoteIds.length) {
    return;
  }
  const quotes = activeReminderQuoteIds.map(getQuote).filter(Boolean);
  const clients = [...new Set(quotes.map((quote) => quote.clientId))].map(getClient).filter(Boolean);
  const numbers = quotes.map((quote) => quote.number).join(', ');
  const total = quotes.reduce((sum, quote) => sum + Number(quote.amount), 0);
  selectedRecipients.textContent = `Destinataires : ${clients.map((client) => `${clientLabel(client)} <${client.email}>`).join(', ')}`;
  reminderSubject.value = `Relance pour votre devis ${numbers}`;
  reminderBody.value = `Bonjour,\n\nJe me permets de revenir vers vous concernant votre devis ${numbers} d’un montant de ${formatAmount(total)}.\n\nPouvez-vous me confirmer votre accord ou me dire si vous avez des questions ?\n\nBien cordialement,`;
  reminderComposer.hidden = false;
  reminderComposer.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

document.querySelector('#open-email').addEventListener('click', () => {
  if (!activeReminderQuoteIds.length) {
    return;
  }
  const quotes = activeReminderQuoteIds.map(getQuote).filter(Boolean);
  const clientIds = [...new Set(quotes.map((quote) => quote.clientId))];
  const subject = reminderSubject.value.trim() || 'Relance de votre devis';
  const body = reminderBody.value.trim();
  const createdAt = new Date().toISOString();
  clientIds.forEach((clientId) => {
    const quoteIds = quotes.filter((quote) => quote.clientId === clientId).map((quote) => quote.id);
    state.reminders.push({ id: uid(), clientId, quoteIds, subject, body, createdAt, status: 'prepared' });
  });
  const recipients = clientIds.map((clientId) => getClient(clientId)?.email).filter(Boolean).join(',');
  saveState();
  reminderComposer.hidden = true;
  selectedQuoteIds.clear();
  activeReminderQuoteIds = [];
  render();
  setStatus('Application e-mail ouverte. Confirme l’envoi dans l’historique.');
  if (recipients) {
    window.location.href = `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
});

document.querySelector('#copy-reminder').addEventListener('click', async () => {
  const text = `Objet : ${reminderSubject.value}\n\n${reminderBody.value}`;
  try {
    await navigator.clipboard.writeText(text);
    setStatus('Message copié.');
  } catch {
    setStatus('La copie automatique est indisponible. Sélectionne le message pour le copier.');
  }
});

reminderHistory.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action="mark-sent"]');
  if (!button) {
    return;
  }
  const reminder = state.reminders.find((item) => item.id === button.dataset.id);
  if (!reminder) {
    return;
  }
  reminder.status = 'sent';
  reminder.sentAt = new Date().toISOString();
  saveState();
  render();
  setStatus('Relance marquée comme envoyée.');
});

document.querySelector('#year').textContent = new Date().getFullYear();
render();

const initCloud = async () => {
 const form=document.querySelector('#auth-form'), logout=document.querySelector('#logout'), workspace=document.querySelector('#cloud-workspace');
 if(!globalThis.supabase){cloudStatus('Service indisponible.');return;}
 cloud=globalThis.supabase.createClient('https://qbcivobvekcccjcmhdso.supabase.co','sb_publishable_BR4_JBjG42i6tWHuO65NKA___TysnVb');
 const open=async session=>{
  workspace.hidden=true; form.hidden=!!session; logout.hidden=!session;
  if(!session){userId=null;state={clients:[],quotes:[],reminders:[]};selectedQuoteIds.clear();render();return;}
  cloudStatus('Chargement…');
  const id=session.user.id;
  const {data,error}=await cloud.from('workspaces').select('data').eq('user_id',id).maybeSingle();
  if(error){cloudStatus('Chargement impossible : '+error.message);return;}
  userId=id;
  if(data){
    if(!data.data || !['clients','quotes','reminders'].every(k=>Array.isArray(data.data[k]))){cloudStatus('Données non reconnues.');return;}
    state=data.data;
  } else {
    state={clients:[],quotes:[],reminders:[]};
    const local=loadState();
    if(local.clients.length && confirm('Importer les données locales dans ce compte ?')){state=local;saveState();}
  }
  selectedQuoteIds.clear();activeReminderQuoteIds=[];document.querySelector('#reminder-composer').hidden=true;
  render();workspace.hidden=false;cloudStatus('Connecté : '+session.user.email);
 };
 let busy=false;
 const auth=async signup=>{
  if(busy)return;busy=true;
  try{
   const email=document.querySelector('#auth-email').value.trim(),password=document.querySelector('#auth-password').value;
   if(!email||password.length<6){cloudStatus('Renseigne ton e-mail et un mot de passe de 6 caractères minimum.');return;}
   const {data,error}=signup?await cloud.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}):await cloud.auth.signInWithPassword({email,password});
   if(error)throw error;
   if(data.session){form.reset();await open(data.session);}
   else cloudStatus('Vérifie ton e-mail pour confirmer ton compte.');
  }catch(e){cloudStatus(e.message);}finally{busy=false;}
 };
 form.addEventListener('submit',e=>{e.preventDefault();auth(false);});
 document.querySelector('#signup').addEventListener('click',()=>auth(true));
 logout.addEventListener('click',async()=>{await pending;const {error}=await cloud.auth.signOut();if(error){cloudStatus(error.message);return;}await open(null);cloudStatus('Déconnecté.');});
 const {data,error}=await cloud.auth.getSession();if(error){cloudStatus(error.message);return;}await open(data.session);
};
initCloud().catch(e=>cloudStatus(e.message));
