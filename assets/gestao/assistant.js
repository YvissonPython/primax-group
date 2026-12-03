const fieldLabels = {
  title: 'Atividade', area: 'Frente', owner: 'Responsável', priority: 'Prioridade',
  status: 'Status', start_date: 'Início', due_date: 'Prazo', notes: 'Observações',
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, onClick, className) {
  const node = element('button', text, className);
  node.type = 'button';
  node.onclick = onClick;
  return node;
}

function fieldValue(field, value) {
  if (['start_date', 'due_date'].includes(field)) return value ? value.split('-').reverse().join('/') : 'A definir';
  return value || 'Em branco';
}

function messageText(message) {
  return element('div', message, 'assistant-message-text');
}

export function mountAssistant({ root, ask, review }) {
  if (!document.querySelector('link[data-assistant-style]')) {
    const style = element('link');
    style.rel = 'stylesheet';
    style.href = '/assets/gestao/assistant.css';
    style.dataset.assistantStyle = '';
    document.head.append(style);
  }

  const timeFormat = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Maceio',
  });
  const heading = element('div', null, 'assistant-heading');
  const title = element('div');
  title.append(element('span', 'Assistente estratégico', 'eyebrow'), element('h1', 'Primax Growth IA'));
  const clear = button('Nova conversa', () => startOver());
  heading.append(title, clear);

  const panel = element('section', null, 'panel assistant-panel');
  const context = element('p', 'Consulta o cronograma atualizado. Alterações são revisadas por você.', 'muted assistant-context');
  const log = element('div', null, 'assistant-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', 'Conversa com o assistente');
  log.setAttribute('aria-live', 'polite');
  const prompts = element('div', null, 'assistant-prompts');
  const quickPrompts = [
    ['Pendências atuais', 'Quais são as pendências atuais e as próximas ações?'],
    ['Plano da semana', 'Organize um plano de ação para esta semana, por prioridade e responsável confirmado.'],
    ['Licitações', 'Quais atividades de licitações precisam de atenção?'],
  ];
  for (const [label, prompt] of quickPrompts) prompts.append(button(label, () => send(prompt)));

  const form = element('form', null, 'assistant-form');
  const input = element('textarea');
  input.setAttribute('aria-label', 'Mensagem para o assistente');
  input.placeholder = 'Peça uma análise, um plano ou uma atualização de tarefa…';
  input.rows = 2;
  input.maxLength = 5000;
  const sendButton = element('button', 'Enviar', 'primary');
  sendButton.type = 'submit';
  const attachmentBar = element('div',null,'assistant-attachments');
  const fileInput = element('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/pdf,image/jpeg,image/png,image/webp';
  fileInput.multiple = true;
  fileInput.hidden = true;
  fileInput.setAttribute('aria-label','Selecionar documentos ou imagens');
  const attach = button('📎 Anexar PDF ou imagem',()=>fileInput.click());
  const fileList = element('div',null,'assistant-file-list');
  const hint = element('small','Até 3 arquivos · 2,5 MB no total · enviados à IA para análise','muted');
  let selected = [];
  function renderFiles(){
    fileList.replaceChildren();
    for (const file of selected){
      const chip=element('div',null,'assistant-file-chip');
      const remove=button('Remover',()=>{selected=selected.filter(f=>f!==file);renderFiles();});
      remove.disabled=!!controller;
      chip.append(element('span',file.name),remove);
      fileList.append(chip);
    }
  }
  fileInput.onchange=()=>{
    const next=[...selected,...fileInput.files];
    fileInput.value='';
    if(next.length>3 || next.some(f=>!['application/pdf','image/jpeg','image/png','image/webp'].includes(f.type)||!f.size||f.name.length>200) || next.reduce((n,f)=>n+f.size,0)>2621440){
      feedback.textContent='Selecione até 3 PDFs ou imagens válidas, total máximo de 2,5 MB.';
      return;
    }
    selected=next;
    feedback.textContent='';
    renderFiles();
  };
  function encodeFile(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve({name:file.name,type:file.type,data:String(reader.result).split(',')[1]});
      reader.onerror=()=>reject(Error('Não foi possível ler o arquivo.'));
      reader.readAsDataURL(file);
    });
  }
  attachmentBar.append(attach,fileInput,hint,fileList);
  form.append(attachmentBar,input,sendButton);
  const feedback = element('p', null, 'assistant-feedback muted');
  feedback.setAttribute('role', 'status');
  panel.append(context, log, prompts, form, feedback);
  root.replaceChildren(heading, panel);

  const history = [];
  let controller;
  let destroyed = false;

  function welcome() {
    const item = element('div', null, 'assistant-message assistant-ai');
    item.append(element('strong', 'Primax Growth'), messageText('Olá! Como posso ajudar na gestão de hoje? Posso consultar as atividades, organizar prioridades ou preparar uma atualização para você revisar.'));
    log.replaceChildren(item);
  }
  welcome();

  function scrollToLatest() {
    log.scrollTop = log.scrollHeight;
  }

  function showMessage(role, text) {
    const item = element('article', null, 'assistant-message ' + (role === 'user' ? 'assistant-user' : 'assistant-ai'));
    item.append(element('strong', role === 'user' ? 'Você' : 'Primax Growth'), messageText(text));
    log.append(item);
    scrollToLatest();
    return item;
  }

  function renderSuggestion(action) {
    const card = element('div', null, 'assistant-suggestion');
    const kind = action.operation === 'create' ? 'Nova atividade' : 'Alterar atividade';
    const list = element('dl');
    for (const [field, value] of Object.entries(action.changes || {})) {
      if (!fieldLabels[field]) continue;
      list.append(element('dt', fieldLabels[field]), element('dd', fieldValue(field, value)));
    }
    const result = element('p', null, 'muted');
    result.setAttribute('role', 'status');
    let saved = false;
    const revise = button('Revisar atividade', async () => {
      if (saved) return;
      revise.disabled = true;
      result.textContent = 'Consultando atividade…';
      try {
        const opened = await review(action, () => {
          saved = true;
          result.textContent = 'Atividade salva no cronograma.';
          revise.disabled = true;
          revise.textContent = 'Salva';
        });
        if (opened && !saved) result.textContent = 'Revise os dados no editor e confirme o salvamento.';
      } catch (error) { result.textContent = error.message; }
      finally { revise.disabled = saved; }
    });
    card.append(element('small', kind, 'muted'), element('strong', action.label), list, revise, result);
    return card;
  }

  function busy(active) {
    sendButton.disabled = active;
    attach.disabled = active;
    fileInput.disabled = active;
    renderFiles();
    sendButton.textContent = active ? 'Consultando…' : 'Enviar';
    for (const prompt of prompts.querySelectorAll('button')) prompt.disabled = active;
    form.setAttribute('aria-busy', String(active));
  }

  async function send(raw) {
    const files = [...selected];
    const content = raw.trim() || (files.length ? 'Analise os anexos e prepare um resumo executivo.' : '');
    if (!content || controller || destroyed) return;
    const request = new AbortController();
    controller = request;
    input.value = '';
    const displayContent = content + (files.length ? '\nAnexos: ' + files.map(f=>f.name).join(', ') : '');
    showMessage('user', displayContent);
    feedback.textContent = 'Consultando cronograma e assistente…';
    busy(true);

    try {
      const message = { role: 'user', content };
      const attachments = await Promise.all(files.map(encodeFile));
      if (controller !== request || destroyed) return;
      const data = await ask([...history, message].slice(-12), request.signal, attachments);
      if (controller !== request || destroyed) return;
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw Error('A IA não retornou uma resposta válida.');
      history.push({role:'user',content:(displayContent + (files.length?' (O conteúdo integral dos arquivos não permanece no histórico; reenvie se necessário.)':'')).slice(0,5000)}, { role: 'assistant', content: data.reply });
      selected=[];
      renderFiles();
      if (history.length > 12) history.splice(0, history.length - 12);
      const row = showMessage('assistant', data.reply);
      if (Array.isArray(data.actions)) for (const action of data.actions) row.append(renderSuggestion(action));
      if (data.consultedAt) {
        row.append(element('p', (data.partial ? 'Base parcial' : 'Cronograma consultado') + ' · ' +
          data.taskCount + ' atividades · ' + timeFormat.format(new Date(data.consultedAt)), 'assistant-source muted'));
      }
      feedback.textContent = '';
      scrollToLatest();
    } catch (error) {
      if (controller === request && !request.signal.aborted && !destroyed) {
        feedback.textContent = error.message;
        if (!input.value) input.value = content;
      }
    } finally {
      if (controller === request) {
        controller = null;
        busy(false);
      }
    }
  }

  function startOver() {
    controller?.abort();
    controller = null;
    history.length = 0;
    selected=[];
    renderFiles();
    input.value = '';
    feedback.textContent = '';
    busy(false);
    welcome();
  }

  form.onsubmit = event => {
    event.preventDefault();
    send(input.value);
  };
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send(input.value);
    }
  });

  return {
    destroy() {
      destroyed = true;
      controller?.abort();
      history.length = 0;
      root.replaceChildren();
    },
  };
}
