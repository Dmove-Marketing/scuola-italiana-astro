// Envio dos formulários do site (newsletter, contato, inscrição em curso).
// O destino de cada formulário vem de config.json > forms[<data-site-form>].webhooks[0].
// Sem webhook configurado, o formulário NÃO simula sucesso: avisa que ainda não está conectado.
import config from '../../config.json';

type FormsConfig = Record<string, { webhooks?: string[]; redirect_on_success?: string }>;
const forms = config.forms as FormsConfig;

function setStatus(form: HTMLFormElement, msg: string, kind: 'ok' | 'error') {
  let el = form.querySelector<HTMLElement>('.form-status');
  if (!el) {
    el = document.createElement('p');
    el.className = 'form-status';
    el.setAttribute('role', 'status');
    form.appendChild(el);
  }
  el.textContent = msg;
  el.dataset.kind = kind;
}

document.querySelectorAll<HTMLFormElement>('form[data-site-form]').forEach((form) => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) return form.reportValidity();
    // honeypot
    if ((form.querySelector<HTMLInputElement>('input[name="website"]')?.value || '').length) return;

    const id = form.dataset.siteForm || '';
    const endpoint = forms[id]?.webhooks?.[0];
    if (!endpoint) {
      setStatus(form, 'Este formulário ainda não está conectado a um destino. Fale conosco por e-mail ou WhatsApp.', 'error');
      console.warn(`[site-forms] "${id}" sem webhook em config.json > forms.${id}.webhooks`);
      return;
    }

    const data: Record<string, string | boolean> = {};
    new FormData(form).forEach((v, k) => {
      if (k !== 'website') data[k] = typeof v === 'string' ? v : v.name;
    });
    form.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((c) => (data[c.name] = c.checked));
    data.form_id = id;
    data.landing_page = location.href;

    const btn = form.querySelector<HTMLButtonElement>('button[type=submit], input[type=submit]');
    btn?.setAttribute('disabled', '');
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      const redirect = forms[id]?.redirect_on_success;
      if (redirect) location.href = redirect;
      else setStatus(form, 'Obrigado! Recebemos seus dados e entraremos em contato.', 'ok');
    } catch {
      setStatus(form, 'Não foi possível enviar agora. Tente novamente em instantes.', 'error');
    } finally {
      btn?.removeAttribute('disabled');
    }
  });
});
