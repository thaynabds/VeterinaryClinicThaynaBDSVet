(() => {
  'use strict';
  const CHAVE = 'vetclinic-demo-v1';
  const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  let db = carregar();

  function carregar() {
    try { const d = JSON.parse(localStorage.getItem(CHAVE)); if (d) return d; } catch (e) { /* vazio */ }
    return { tutores: [], animais: [], setores: [], produtos: [], seq: 0 };
  }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) { /* sem persistência */ } }
  const proximoId = () => ++db.seq;
  const obrig = (v, msg) => { const t = String(v || '').trim(); if (!t) throw new Error(msg); return t; };

  const acoes = {
    tutor(d) {
      const t = { id: proximoId(), nomeCompleto: obrig(d.nomeCompleto, 'Nome do tutor é obrigatório.'), documento: obrig(d.documento, 'Documento do tutor é obrigatório.'), contatos: [] };
      if (db.tutores.some((x) => x.documento === t.documento)) throw new Error('Já existe tutor com esse documento.');
      if (String(d.contato || '').trim()) t.contatos.push(String(d.contato).trim());
      db.tutores.push(t);
      return 'Tutor cadastrado.';
    },
    animal(d) {
      const a = { id: proximoId(), nome: obrig(d.nome, 'Nome do animal é obrigatório.'), especie: obrig(d.especie, 'Espécie do animal é obrigatória.'), documentoTutor: obrig(d.documentoTutor, 'Documento do tutor é obrigatório.'), raca: String(d.raca || '').trim(), idade: String(d.idade || '').trim(), alergias: String(d.alergias || '').trim() };
      if (!db.tutores.some((t) => t.documento === a.documentoTutor)) throw new Error('Não existe tutor com esse documento. Cadastre o tutor antes do animal.');
      db.animais.push(a);
      return 'Animal cadastrado.';
    },
    setor(d) {
      const nome = obrig(d.nome, 'Nome do setor é obrigatório.');
      if (db.setores.some((s) => s.nome === nome)) throw new Error('Já existe setor com esse nome.');
      db.setores.push({ id: proximoId(), nome });
      return 'Setor cadastrado.';
    },
    produto(d) {
      const nome = obrig(d.nome, 'Nome do produto é obrigatório.');
      const valor = Number(String(d.valor || '').replace(',', '.'));
      const quantidade = parseInt(d.quantidade, 10);
      if (!(valor >= 0) || !/^\d+([.,]\d{1,2})?$/.test(String(d.valor || '').trim())) throw new Error('Valor não pode ser negativo e deve ter até duas casas decimais.');
      if (!(quantidade >= 0)) throw new Error('Quantidade não pode ser negativa.');
      const setor = obrig(d.setor, 'Setor do produto é obrigatório.');
      if (!db.setores.some((s) => s.nome === setor)) throw new Error('Setor não cadastrado.');
      db.produtos.push({ id: proximoId(), nome, valor, quantidade, setor });
      return 'Produto cadastrado.';
    },
  };

  const excluir = {
    tutor(id) {
      const t = db.tutores.find((x) => x.id === id);
      if (db.animais.some((a) => a.documentoTutor === t.documento)) throw new Error('Não é possível apagar o tutor enquanto houver animal na ficha.');
      db.tutores = db.tutores.filter((x) => x.id !== id);
    },
    animal(id) { db.animais = db.animais.filter((a) => a.id !== id); },
    setor(id) {
      const s = db.setores.find((x) => x.id === id);
      if (db.produtos.some((p) => p.setor === s.nome)) throw new Error('Não é possível apagar o setor enquanto houver produto nele.');
      db.setores = db.setores.filter((x) => x.id !== id);
    },
    produto(id) { db.produtos = db.produtos.filter((p) => p.id !== id); },
  };

  function msg(nome, texto, tipo) { const el = document.querySelector('[data-msg="' + nome + '"]'); el.textContent = texto; el.className = 'demo-msg ' + (tipo || ''); }
  function item(texto, aoExcluir) {
    const li = document.createElement('li');
    const span = document.createElement('span'); span.textContent = texto;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Excluir';
    b.addEventListener('click', aoExcluir);
    li.append(span, b); return li;
  }
  function opcoes(select, lista, vazio) {
    select.replaceChildren();
    if (!lista.length) { const o = document.createElement('option'); o.value = ''; o.textContent = vazio; select.append(o); return; }
    for (const [v, r] of lista) { const o = document.createElement('option'); o.value = v; o.textContent = r; select.append(o); }
  }

  function desenhar() {
    const lista = (id, itens, fmt, tipo, nome) => {
      const ul = document.getElementById(id); ul.replaceChildren();
      itens.forEach((x) => ul.append(item(fmt(x), () => {
        try { excluir[tipo](x.id); salvar(); desenhar(); msg(nome, 'Registro excluído.', 'ok'); } catch (e) { msg(nome, e.message, 'erro'); }
      })));
    };
    lista('lista-tutores', db.tutores, (t) => t.nomeCompleto + ' · ' + t.documento + ' · ' + (t.contatos[0] || 'sem contato') + ' · ' + db.animais.filter((a) => a.documentoTutor === t.documento).length + ' animal(is)', 'tutor', 'tutor');
    lista('lista-animais', db.animais, (a) => a.nome + ' · ' + a.especie + (a.raca ? ' · ' + a.raca : '') + ' · tutor ' + ((db.tutores.find((t) => t.documento === a.documentoTutor) || {}).nomeCompleto || a.documentoTutor) + (a.alergias ? ' · alergias: ' + a.alergias : ''), 'animal', 'animal');
    lista('lista-setores', db.setores, (s) => s.nome + ' · ' + db.produtos.filter((p) => p.setor === s.nome).length + ' produto(s)', 'setor', 'setor');
    lista('lista-produtos', db.produtos, (p) => p.nome + ' · ' + reais.format(p.valor) + ' · ' + p.quantidade + ' em estoque · ' + p.setor, 'produto', 'produto');
    opcoes(document.querySelector('#form-animal select[name=documentoTutor]'), db.tutores.map((t) => [t.documento, t.nomeCompleto]), 'Cadastre um tutor antes');
    opcoes(document.querySelector('#form-produto select[name=setor]'), db.setores.map((s) => [s.nome, s.nome]), 'Cadastre um setor antes');
  }

  function enviar(id, nome) {
    document.getElementById(id).addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const r = acoes[nome](Object.fromEntries(new FormData(e.target).entries()));
        salvar(); e.target.reset(); msg(nome, r, 'ok'); desenhar();
      } catch (erro) { msg(nome, erro.message, 'erro'); }
    });
  }
  enviar('form-tutor', 'tutor'); enviar('form-animal', 'animal'); enviar('form-setor', 'setor'); enviar('form-produto', 'produto');

  document.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-aba]').forEach((x) => { x.className = 'botao secundario'; });
    b.className = 'botao';
    document.querySelectorAll('.aba').forEach((s) => { s.hidden = s.id !== 'aba-' + b.dataset.aba; });
  }));
  document.getElementById('zerar').addEventListener('click', () => {
    if (!confirm('Apagar todos os cadastros desta demonstração neste navegador?')) return;
    db = { tutores: [], animais: [], setores: [], produtos: [], seq: 0 }; salvar(); desenhar();
  });
  desenhar();
})();
