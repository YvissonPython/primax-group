const calendarScope = 'https://www.googleapis.com/auth/calendar.events.owned';
const calendarTimeZone = 'America/Maceio';
const eventsUrl = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

function eventDates(dueDate, time) {
  const start = dueDate + 'T' + time + ':00';
  const end = new Date(Date.parse(start + 'Z') + 30 * 60_000).toISOString().slice(0, 19);
  return { start, end };
}

function eventTitle(task) {
  return 'Primax Growth · ' + task.title;
}

function eventTemplate(task, time) {
  const { start, end } = eventDates(task.due_date, time);
  const compact = date => date.replace(/[-:]/g, '');
  const url = new URL('https://calendar.google.com/calendar/render');
  url.search = new URLSearchParams({
    action: 'TEMPLATE',
    text: eventTitle(task),
    dates: compact(start) + '/' + compact(end),
    ctz: calendarTimeZone,
  });
  return url.href;
}

async function eventId(taskId) {
  const source = new TextEncoder().encode('primax-growth:calendar-event:' + taskId);
  const hash = await crypto.subtle.digest('SHA-256', source);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

function googleClientLibrary() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve(window.google.accounts.oauth2);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => {
      const library = window.google?.accounts?.oauth2;
      if (library) resolve(library);
      else reject(new Error('Google Identity Services indisponível.'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('Google Identity Services indisponível.'));
    };
    document.head.append(script);
  });
}

async function saveGoogleEvent(task, time, reminder, accessToken) {
  const id = await eventId(task.id);
  const dates = eventDates(task.due_date, time);
  const data = {
    summary: eventTitle(task),
    start: { dateTime: dates.start, timeZone: calendarTimeZone },
    end: { dateTime: dates.end, timeZone: calendarTimeZone },
    transparency: 'transparent',
    reminders: reminder === 'default'
      ? { useDefault: true }
      : {
          useDefault: false,
          overrides: reminder.split(',').map(value => ({ method: 'popup', minutes: Number(value) })),
        },
  };

  function request(url, method, body) {
    return fetch(url + '?sendUpdates=none', {
      method,
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  let response = await request(eventsUrl + '/' + id, 'PATCH', data);
  if (response.status === 404) {
    response = await request(eventsUrl, 'POST', { id, ...data });
    if (response.status === 409) response = await request(eventsUrl + '/' + id, 'PATCH', data);
  }
  if (!response.ok) return { status: response.status };

  const event = await response.json();
  const link = event.htmlLink ? new URL(event.htmlLink) : null;
  return {
    status: response.status,
    href: link?.origin === 'https://calendar.google.com' || link?.origin === 'https://www.google.com'
      ? link.href
      : '',
  };
}

export function setupTaskCalendar($, { isSignedIn }) {
  const form = $('taskForm');
  const hint = $('calendarHint');
  const status = $('calendarStatus');
  const time = $('calendarTime');
  const reminder = $('calendarReminder');
  const template = $('calendarTemplate');
  const connect = $('calendarConnect');
  const save = $('calendarSave');
  const disconnectButton = $('calendarDisconnect');
  const eventLink = $('calendarEvent');

  let task = null;
  let clientId = null;
  let library = null;
  let connection = null;
  let expiryTimer;
  let pending = false;
  let authorizing = false;
  let session = 0;
  let preparePromise;

  function render() {
    const saved = Boolean(task?.due_date);
    const edited = saved && (
      form.elements.title.value.trim() !== task.title || form.elements.due_date.value !== task.due_date
    );
    const ready = saved && !edited && /^\d{2}:\d{2}$/.test(time.value);
    $('calendarFields').hidden = !saved;
    $('calendarActions').hidden = !saved && !library;
    $('calendarReminderField').hidden = !connection;
    template.hidden = !ready || Boolean(connection);
    template.href = ready ? eventTemplate(task, time.value) : '#';
    connect.hidden = !library || Boolean(connection);
    connect.disabled = authorizing || pending;
    save.hidden = !connection || !saved;
    save.disabled = !ready || pending;
    disconnectButton.hidden = !connection;
    disconnectButton.disabled = pending;

    if (!saved) hint.textContent = 'Salve a atividade com um prazo para adicionar o evento à agenda.';
    else if (edited) hint.textContent = 'Salve as alterações no título ou no prazo antes de enviar o evento.';
    else if (connection) hint.textContent = 'O evento usa o horário de Aracaju e a agenda principal da conta Google autorizada.';
    else hint.textContent = 'O evento usa o horário de Aracaju. Escolha a agenda e os lembretes ao salvar no Google.';
  }

  function disconnect(message = '') {
    session += 1;
    clearTimeout(expiryTimer);
    connection = null;
    pending = false;
    authorizing = false;
    eventLink.hidden = true;
    status.textContent = message;
    render();
  }

  function prepare() {
    if (preparePromise) return preparePromise;
    preparePromise = (async () => {
      try {
        const response = await fetch('/api/gestao-calendar-config');
        if (!response.ok) return;
        const config = await response.json();
        if (!config.clientId) return;
        library = await googleClientLibrary();
        clientId = config.clientId;
        render();
      } catch {
        preparePromise = null;
      }
    })();
    return preparePromise;
  }

  connect.onclick = () => {
    if (!clientId || !library || !isSignedIn() || authorizing) return;
    const currentSession = session;
    authorizing = true;
    status.textContent = 'Selecione a conta Google para a agenda principal.';
    render();

    function finish(message) {
      if (currentSession !== session || !isSignedIn()) return;
      authorizing = false;
      status.textContent = message;
      render();
    }

    try {
      const client = library.initTokenClient({
        client_id: clientId,
        scope: calendarScope,
        include_granted_scopes: false,
        callback: response => {
          if (currentSession !== session || !isSignedIn()) return;
          const duration = Number(response.expires_in) * 1000;
          if (!response.access_token || !Number.isFinite(duration) || duration <= 0 ||
              !library.hasGrantedAllScopes(response, calendarScope)) {
            finish('A autorização do Google Calendar não foi concluída.');
            return;
          }

          connection = response.access_token;
          clearTimeout(expiryTimer);
          expiryTimer = setTimeout(() => disconnect('A sessão do Google expirou. Conecte novamente.'), duration);
          finish('Google Calendar conectado nesta sessão.');
        },
        error_callback: () => finish('A janela de autorização foi fechada ou bloqueada. Tente novamente.'),
      });
      client.requestAccessToken({ prompt: 'select_account' });
    } catch {
      finish('Não foi possível abrir a autorização do Google Calendar.');
    }
  };

  disconnectButton.onclick = () => disconnect('Google Calendar desconectado desta sessão.');

  save.onclick = async () => {
    if (save.disabled || !connection || !isSignedIn()) return;
    const currentSession = session;
    const currentTask = task;
    pending = true;
    eventLink.hidden = true;
    status.textContent = 'Enviando evento para a agenda principal…';
    render();

    try {
      const result = await saveGoogleEvent(currentTask, time.value, reminder.value, connection);
      if (currentSession !== session) return;
      if (result.status === 401) {
        disconnect('A sessão do Google expirou. Conecte novamente.');
        return;
      }
      if (currentTask !== task) return;
      if (result.status === 403) {
        status.textContent = 'O Google recusou o acesso à agenda. Confira a autorização e a configuração da API.';
      } else if (result.status >= 200 && result.status < 300) {
        status.textContent = 'Evento salvo no Google Calendar.';
        if (result.href) {
          eventLink.href = result.href;
          eventLink.hidden = false;
        }
      } else {
        status.textContent = 'Não foi possível salvar o evento. Tente novamente.';
      }
    } catch {
      if (currentSession === session && currentTask === task) {
        status.textContent = 'Não foi possível confirmar o envio. Tente novamente.';
      }
    } finally {
      if (currentSession === session) {
        pending = false;
        render();
      }
    }
  };

  for (const input of [form.elements.title, form.elements.due_date, time]) {
    input.addEventListener('input', render);
  }

  return {
    prepare,
    disconnect,
    showTask(nextTask) {
      task = nextTask;
      time.value = '09:00';
      reminder.value = '1440,60';
      status.textContent = '';
      eventLink.hidden = true;
      render();
    },
  };
}
