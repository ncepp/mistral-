const demoButton = document.querySelector('#demo-button');
const demoStatus = document.querySelector('#demo-status');
const demoReminder = document.querySelector('#demo-reminder');
const demoMessage = document.querySelector('#demo-message');
const demoYear = document.querySelector('#year');

let reminderSent = false;

const setReminderState = (sent) => {
  reminderSent = sent;
  demoReminder.classList.toggle('is-done', sent);
  demoReminder.querySelector('strong').textContent = sent ? 'Relance envoyée' : 'Relance automatique';
  demoReminder.querySelector('small').textContent = sent ? 'À l’instant' : 'Programmée dans 2 jours';
  demoStatus.textContent = sent ? 'Relancé' : 'En attente';
  demoStatus.classList.toggle('badge-waiting', !sent);
  demoStatus.classList.toggle('badge-active', sent);
  demoButton.textContent = sent ? 'Réinitialiser la démo' : 'Simuler une relance';
  demoMessage.textContent = sent
    ? 'Relance simulée avec succès. Aucune donnée n’a été envoyée.'
    : 'Démo locale : aucune donnée n’est envoyée.';
};

demoButton.addEventListener('click', () => setReminderState(!reminderSent));
demoYear.textContent = new Date().getFullYear();
