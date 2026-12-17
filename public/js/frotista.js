/* ---------------------------------------------------------
   Cadastro de frotista — Rede Lucena (www.inovai.com.br/frotistas)
   Mesmo caminho dos outros formulários do site: valida no navegador e envia
   ao Web3Forms, que entrega por e-mail. Nada é gravado: não há banco aqui.
   --------------------------------------------------------- */
(function () {
  'use strict';

  var form = document.getElementById('formFrotista');
  if (!form) return;

  var btn = document.getElementById('btnFrotista');
  var aviso = document.getElementById('formFrotistaAviso');
  var ok = document.getElementById('formFrotistaOk');
  var textoBotao = btn.textContent;

  /* ---------- máscaras ---------- */
  function mascaraTelefone(valor) {
    var d = valor.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    var corpo = d.slice(2);
    var corte = d.length > 10 ? 5 : 4;
    if (corpo.length <= corte) return '(' + d.slice(0, 2) + ') ' + corpo;
    return '(' + d.slice(0, 2) + ') ' + corpo.slice(0, corte) + '-' + corpo.slice(corte);
  }

  function mascaraCnpj(valor) {
    var d = valor.replace(/\D/g, '').slice(0, 14);
    return d
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }

  function aplicar(id, mascara) {
    var campo = document.getElementById(id);
    campo.addEventListener('input', function () {
      var fim = campo.selectionStart === campo.value.length;
      campo.value = mascara(campo.value);
      if (fim) campo.setSelectionRange(campo.value.length, campo.value.length);
    });
  }
  aplicar('whatsapp', mascaraTelefone);
  aplicar('telefone', mascaraTelefone);
  aplicar('cnpj', mascaraCnpj);

  /* CNPJ com dígitos verificadores — pega erro de digitação antes do envio */
  function cnpjValido(valor) {
    var d = valor.replace(/\D/g, '');
    if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
    function dv(n) {
      var soma = 0, peso = n - 7;
      for (var i = 0; i < n; i++) {
        soma += +d[i] * peso--;
        if (peso < 2) peso = 9;
      }
      var r = soma % 11;
      return r < 2 ? 0 : 11 - r;
    }
    return dv(12) === +d[12] && dv(13) === +d[13];
  }

  /* ---------- erros ---------- */
  function rotuloDe(campo) {
    var lab = form.querySelector('label[for="' + campo.id + '"]');
    return lab ? lab.textContent.replace('*', '').trim() : campo.name;
  }

  function mostrarErro(campo, texto) {
    var alvo = form.querySelector('[data-erro-de="' + campo.name + '"]');
    campo.setAttribute('aria-invalid', 'true');
    if (alvo) { alvo.textContent = texto; alvo.hidden = false; }
    var caixa = campo.closest('.field');
    if (caixa) {
      caixa.classList.remove('field--erro');
      void caixa.offsetWidth;
      caixa.classList.add('field--erro');
    }
  }

  function limparResumo() {
    var caixa = form.querySelector('.form__resumo');
    if (caixa) caixa.remove();
  }

  function limparErro(campo) {
    var alvo = form.querySelector('[data-erro-de="' + campo.name + '"]');
    campo.removeAttribute('aria-invalid');
    if (alvo) alvo.hidden = true;
    var caixa = campo.closest('.field');
    if (caixa) caixa.classList.remove('field--erro');
    if (!form.querySelectorAll('[aria-invalid="true"]').length) limparResumo();
  }

  function mostrarResumo(erros) {
    limparResumo();
    var caixa = document.createElement('div');
    caixa.className = 'form__resumo';
    caixa.setAttribute('role', 'alert');
    var titulo = document.createElement('strong');
    titulo.textContent = erros.length === 1
      ? 'Falta corrigir 1 campo:'
      : 'Faltam corrigir ' + erros.length + ' campos:';
    caixa.appendChild(titulo);
    var lista = document.createElement('ul');
    erros.forEach(function (campo) {
      var item = document.createElement('li');
      var link = document.createElement('button');
      link.type = 'button';
      link.textContent = rotuloDe(campo);
      link.addEventListener('click', function () {
        campo.focus({ preventScroll: true });
        campo.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      item.appendChild(link);
      lista.appendChild(item);
    });
    caixa.appendChild(lista);
    form.insertBefore(caixa, form.firstChild);
  }

  form.addEventListener('input', function (e) {
    if (e.target.name) limparErro(e.target);
  });

  function validar() {
    var erros = [];
    function exigir(nome, texto) {
      var campo = form.elements[nome];
      if (!campo.value.trim()) { mostrarErro(campo, texto); erros.push(campo); return false; }
      return true;
    }
    function telefoneOk(campo) {
      var n = campo.value.replace(/\D/g, '').length;
      if (n < 10 || n > 11) { mostrarErro(campo, 'Número incompleto — use DDD + número.'); erros.push(campo); }
    }

    var cnpj = form.elements.cnpj;
    if (exigir('cnpj', 'Informe o CNPJ.') && !cnpjValido(cnpj.value)) {
      mostrarErro(cnpj, 'CNPJ não confere — verifique os números.');
      erros.push(cnpj);
    }
    exigir('razao_social', 'Informe a razão social.');
    exigir('frota', 'Conte quais e quantos veículos a frota tem.');
    exigir('consumo', 'Informe o consumo mensal e o combustível.');
    exigir('contato', 'Informe o nome da pessoa de contato.');
    if (exigir('whatsapp', 'Informe o WhatsApp com DDD.')) telefoneOk(form.elements.whatsapp);

    /* Telefone e e-mail não são obrigatórios: só conferidos se vierem preenchidos */
    if (form.elements.telefone.value.trim()) telefoneOk(form.elements.telefone);
    var email = form.elements.email;
    if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      mostrarErro(email, 'E-mail parece incompleto.');
      erros.push(email);
    }

    return erros;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    aviso.hidden = true;

    var erros = validar();
    if (erros.length) {
      mostrarResumo(erros);
      erros[0].focus({ preventScroll: true });
      erros[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    limparResumo();

    var dados = new FormData(form);

    btn.disabled = true;
    btn.textContent = 'Enviando…';

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: dados
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (corpo) {
          if (!r.ok || corpo.success === false) throw new Error('falhou');
        });
      })
      .then(function () {
        form.hidden = true;
        ok.hidden = false;
        ok.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function () {
        aviso.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.';
        aviso.hidden = false;
        btn.disabled = false;
        btn.textContent = textoBotao;
      });
  });
})();
