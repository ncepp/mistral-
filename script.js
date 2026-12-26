const STORAGE_KEY = 'devisrelance.workspace.v1';

const startSection = document.querySelector('#start');
const workspaceSection = document.querySelector('#workspace');
const magicLinkForm = document.querySelector('#magic-link-form');
const authEmail = document.querySelector('#auth-email');
const authStatus = document.querySelector('#auth-status');
const localWorkspaceButton = document.querySelector('#local-workspace');
const logoutButton = document.querySelector('#logout-button');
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

const supabaseConfig = window.SUPABASE_CONFIG || {};
let supabase = null;

if (supabaseConfig.url && supabaseConfig.anonKey && window.supabase) {
  try {
    supabase = window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  } catch {
    supabase = null;
  }
}

let currentUser = null;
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

let state = loadState();

const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const isRemote = () => Boolean(supabase && currentUser);

const saveState = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    setStatus('Impossible de sauvegarder les données sur cet appareil.');
    return false;
  }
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

const mapClient = (row) => ({
  id: row.id,
  name: row.name,
  company: row.company || '',
  email: row.email,
  createdAt: row.created_at
});

const mapQuote = (row) => ({
  id: row.id,
  number: row.number,
  clientId: row.client_id,
  amount: Number(row.amount),
  createdAt: row.created_at
});

const mapReminder = (row) => ({
  id: row.id,
  clientId: row.client_id,
  quoteIds: row.quote_ids || [],
  subject: row.subject,
  body: row.body,
  status: row.status,
  createdAt: row.created_at,
  sentAt: row.sent_at
});

const loadSupabaseData = async () => {
  if (!isRemote()) {
    return;
  }
  const [clientsResult, quotesResult, remindersResult] = await Promise.all([
    supabase.from('clients').select('*').eq('user_id', currentUser.id).order('created_at'),
    supabase.from('quotes').select('*').eq('user_id', currentUser.id).order('created_at'),
    supabase.from('reminders').select('*').eq('user_id', currentUser.id).order('created_at')
  ]);
  const error = clientsResult.error || quotesResult.error || remindersResult.error;
  if (error) {
    setStatus(error.message);
    return;
  }
  state = {
    clients: (clientsResult.data || []).map(mapClient),
    quotes: (quotesResult.data || []).map(mapQuote),
    reminders: (remindersResult.data || []).map(mapReminder)
  };
  render();
};

const showLanding = () => {
  document.body.classList.remove('focus-mode');
  startSection.hidden = true;
  workspaceSection.hidden = true;
  logoutButton.hidden = true;
  document.querySelectorAll('.js-start').forEach((element) => { element.hidden = false; });
};

const showAuth = () => {
  if (currentUser) {
    showWorkspace();
    return;
  }
  document.body.classList.add('focus-mode');
  workspaceSection.hidden = true;
  startSection.hidden = false;
  logoutButton.hidden = true;
  document.querySelectorAll('.js-start').forEach((element) => { element.hidden = true; });
  if (!supabase) {
    magicLinkForm.hidden = true;
    localWorkspaceButton.hidden = false;
    authStatus.textContent = 'La connexion Supabase n’est pas configurée. Tu peux utiliser le workspace local.';
  } else {
    magicLinkForm.hidden = false;
    localWorkspaceButton.hidden = true;
    authStatus.textContent = '';
  }
  startSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const showWorkspace = async () => {
  document.body.classList.add('focus-mode');
  startSection.hidden = true;
  workspaceSection.hidden = false;
  document.querySelectorAll('.js-start').forEach((element) => { element.hidden = true; });
  logoutButton.hidden = false;
  logoutButton.textContent = currentUser ? 'Déconnexion' : 'Retour à l’accueil';
  if (isRemote()) {
    await loadSupabaseData();
  } else {
    state = loadState();
    render();
  }
  workspaceSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

document.querySelectorAll('.js-start').forEach((element) => {
  element.addEventListener('click', (event) => {
    event.preventDefault();
    if (currentUser) {
      showWorkspace();
    } else {
      showAuth();
    }
  });
});

logoutButton.addEventListener('click', async () => {
  if (isRemote()) {
    await supabase.auth.signOut();
  } else {
    state = loadState();
    showLanding();
  }
});

localWorkspaceButton.addEventListener('click', () => {
  showWorkspace();
});

magicLinkForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!supabase) {
    return;
  }
  const email = authEmail.value.trim();
  const submitButton = document.querySelector('#magic-link-submit');
  submitButton.disabled = true;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: window.location.href.split('#')[0],
      shouldCreateUser: true
    }
  });
  submitButton.disabled = false;
  if (error) {
    authStatus.textContent = error.message;
    return;
  }
  authStatus.textContent = 'Vérifie ta boîte mail et clique sur le lien de connexion.';
  magicLinkForm.reset();
});

clientForm.addEventListener('submit', async (event) => {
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
  if (isRemote()) {
    const { error } = await supabase.from('clients').insert({ user_id: currentUser.id, name, company, email });
    if (error) {
      setStatus(error.message);
      return;
    }
    clientForm.reset();
    await loadSupabaseData();
    setStatus('Client ajouté.');
    return;
  }
  state.clients.push({ id: uid(), name, company, email, createdAt: new Date().toISOString() });
  saveState();
  clientForm.reset();
  render();
  setStatus('Client ajouté.');
});

quoteForm.addEventListener('submit', async (event) => {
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
  if (isRemote()) {
    const { error } = await supabase.from('quotes').insert({ user_id: currentUser.id, client_id: clientId, number, amount });
    if (error) {
      setStatus(error.message);
      return;
    }
    quoteForm.reset();
    await loadSupabaseData();
    setStatus('Devis créé.');
    return;
  }
  state.quotes.push({ id: uid(), number, clientId, amount, createdAt: new Date().toISOString() });
  saveState();
  quoteForm.reset();
  render();
  setStatus('Devis créé.');
});

clientList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }
  const { action, id } = button.dataset;
  if (action === 'add-quote') {
    quoteClient.value = id;
    document.querySelector('#quote-amount').focus();
    quoteForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (action === 'delete-client') {
    const client = getClient(id);
    if (!client || !window.confirm(`Supprimer ${client.name}, ses devis et ses relances ?`)) {
      return;
    }
    if (isRemote()) {
      const { error } = await supabase.from('clients').delete().eq('id', id).eq('user_id', currentUser.id);
      if (error) {
        setStatus(error.message);
        return;
      }
      await loadSupabaseData();
    } else {
      const quoteIds = state.quotes.filter((quote) => quote.clientId === id).map((quote) => quote.id);
      state.clients = state.clients.filter((item) => item.id !== id);
      state.quotes = state.quotes.filter((quote) => quote.clientId !== id);
      state.reminders = state.reminders.filter((reminder) => reminder.clientId !== id);
      selectedQuoteIds = new Set([...selectedQuoteIds].filter((quoteId) => !quoteIds.includes(quoteId)));
      saveState();
      render();
    }
    setStatus('Client supprimé.');
  }
});

quoteList.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action="delete-quote"]');
  if (!button) {
    return;
  }
  const { id } = button.dataset;
  if (!window.confirm('Supprimer ce devis ?')) {
    return;
  }
  if (isRemote()) {
    const { error } = await supabase.from('quotes').delete().eq('id', id).eq('user_id', currentUser.id);
    if (error) {
      setStatus(error.message);
      return;
    }
    const { data: reminders, error: remindersError } = await supabase.from('reminders').select('id, quote_ids').eq('user_id', currentUser.id).contains('quote_ids', [id]);
    if (remindersError) {
      setStatus(remindersError.message);
      return;
    }
    for (const reminder of reminders || []) {
      const quoteIds = reminder.quote_ids.filter((quoteId) => quoteId !== id);
      if (quoteIds.length) {
        await supabase.from('reminders').update({ quote_ids: quoteIds }).eq('id', reminder.id);
      } else {
        await supabase.from('reminders').delete().eq('id', reminder.id);
      }
    }
    await loadSupabaseData();
  } else {
    state.quotes = state.quotes.filter((quote) => quote.id !== id);
    state.reminders = state.reminders.map((reminder) => ({
      ...reminder,
      quoteIds: reminder.quoteIds.filter((quoteId) => quoteId !== id)
    })).filter((reminder) => reminder.quoteIds.length);
    selectedQuoteIds.delete(id);
    saveState();
    render();
  }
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

document.querySelector('#open-email').addEventListener('click', async () => {
  if (!activeReminderQuoteIds.length) {
    return;
  }
  const quotes = activeReminderQuoteIds.map(getQuote).filter(Boolean);
  const clientIds = [...new Set(quotes.map((quote) => quote.clientId))];
  const subject = reminderSubject.value.trim() || 'Relance de votre devis';
  const body = reminderBody.value.trim();
  const createdAt = new Date().toISOString();
  const recipients = clientIds.map((clientId) => getClient(clientId)?.email).filter(Boolean).join(',');
  if (isRemote()) {
    for (const clientId of clientIds) {
      const quoteIds = quotes.filter((quote) => quote.clientId === clientId).map((quote) => quote.id);
      const { error } = await supabase.from('reminders').insert({
        user_id: currentUser.id,
        client_id: clientId,
        quote_ids: quoteIds,
        subject,
        body,
        status: 'prepared'
      });
      if (error) {
        setStatus(error.message);
        return;
      }
    }
    await loadSupabaseData();
  } else {
    clientIds.forEach((clientId) => {
      const quoteIds = quotes.filter((quote) => quote.clientId === clientId).map((quote) => quote.id);
      state.reminders.push({ id: uid(), clientId, quoteIds, subject, body, createdAt, status: 'prepared' });
    });
    saveState();
  }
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

reminderHistory.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action="mark-sent"]');
  if (!button) {
    return;
  }
  const reminder = state.reminders.find((item) => item.id === button.dataset.id);
  if (!reminder) {
    return;
  }
  if (isRemote()) {
    const { error } = await supabase.from('reminders').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', reminder.id).eq('user_id', currentUser.id);
    if (error) {
      setStatus(error.message);
      return;
    }
    await loadSupabaseData();
  } else {
    reminder.status = 'sent';
    reminder.sentAt = new Date().toISOString();
    saveState();
    render();
  }
  setStatus('Relance marquée comme envoyée.');
});

const initializeAuth = async () => {
  if (!supabase) {
    showLanding();
    return;
  }
  const { data } = await supabase.auth.getSession();
  currentUser = data.session?.user || null;
  if (currentUser) {
    await showWorkspace();
  } else {
    showLanding();
  }
  supabase.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    if (event === 'SIGNED_IN' && currentUser) {
      showWorkspace();
    }
    if (event === 'SIGNED_OUT') {
      state = loadState();
      showLanding();
    }
  });
};

document.querySelector('#year').textContent = new Date().getFullYear();
render();
initializeAuth();
