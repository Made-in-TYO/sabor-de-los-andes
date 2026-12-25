/* Sabor de los Andes · demostración. Sin dependencias y sin envíos a ningún servidor. */
(function () {
  'use strict';

  /* ===== Configuración: precios en céntimos de sol ===== */
  var PRECIOS = { lanzamiento: 990, regular: 1290, pack2: 2490, pack4: 4790 };
  var MAXIMO = 20; // cajas por sabor
  var SABORES = {
    rocoto: { nombre: 'Rocoto, Pimiento y Huacatay', foto: 'img/caja-rocoto.webp', w: 758, h: 1122 },
    aji: { nombre: 'Ají, Perejil y Culantro', foto: 'img/caja-aji.webp', w: 749, h: 1098 }
  };
  var CLAVE = 'sabor-de-los-andes-carrito';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ids = Object.keys(SABORES);
  var calma = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ===== Cuentas ===== */
  function soles(c) { return 'S/\u00a0' + (c / 100).toFixed(2).replace('.', ','); }
  function suma(q) { return ids.reduce(function (t, k) { return t + q[k]; }, 0); }
  function cajas(n) { return n === 1 ? '1 caja' : n + ' cajas'; }

  // 1 caja: precio de lanzamiento. Desde 2: packs de 4, packs de 2 y la suelta a precio regular.
  function calcular(n) {
    var lineas = [], total = 0;
    function linea(cant, texto, precio) {
      if (!cant) return;
      lineas.push({ texto: (cant > 1 ? cant + ' × ' : '') + texto, monto: cant * precio });
      total += cant * precio;
    }
    if (n === 1) linea(1, '1 caja, precio de lanzamiento', PRECIOS.lanzamiento);
    if (n > 1) {
      linea(Math.floor(n / 4), 'Pack de 4', PRECIOS.pack4);
      linea(Math.floor(n % 4 / 2), 'Pack de 2', PRECIOS.pack2);
      linea(n % 2, '1 caja, precio regular', PRECIOS.regular);
    }
    return { lineas: lineas, total: total, ahorro: n > 1 ? n * PRECIOS.regular - total : 0 };
  }

  function desglose(n) {
    return calcular(n).lineas.map(function (l) {
      return '<li><span>' + l.texto + '</span><span>' + soles(l.monto) + '</span></li>';
    }).join('');
  }
  function textoAhorro(n) {
    var a = calcular(n).ahorro;
    return a > 0 ? 'Ahorras ' + soles(a) + ' frente al precio regular.' : '';
  }

  /* ===== Estado ===== */
  var arma = { rocoto: 1, aji: 0 };
  var tocado = false;
  var carrito = leer();

  function leer() {
    var q = { rocoto: 0, aji: 0 };
    try {
      var g = JSON.parse(localStorage.getItem(CLAVE)) || {};
      ids.forEach(function (k) {
        var v = parseInt(g[k], 10);
        if (v > 0) q[k] = Math.min(v, MAXIMO);
      });
    } catch (e) { /* sin almacenamiento: el carrito vive solo en esta visita */ }
    return q;
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(carrito)); } catch (e) { /* idem */ }
  }

  function fila(k, n, zona) {
    var s = SABORES[k];
    return '<div class="fila">' +
      '<img src="' + s.foto + '" alt="" width="' + s.w + '" height="' + s.h + '">' +
      '<div><b>' + s.nombre + '</b>' +
      (zona === 'carrito' && n > 0 ? '<button type="button" class="quitar" data-quitar="' + k + '">Quitar<span class="oculto"> ' + s.nombre + '</span></button>' : '') +
      '</div>' +
      '<div class="conteo" role="group" aria-label="Cajas de ' + s.nombre + '">' +
      '<button type="button" data-paso="-1" data-k="' + k + '" aria-label="Quitar una caja de ' + s.nombre + '"' + (n <= 0 ? ' disabled' : '') + '>−</button>' +
      '<output>' + n + '</output>' +
      '<button type="button" data-paso="1" data-k="' + k + '" aria-label="Sumar una caja de ' + s.nombre + '"' + (n >= MAXIMO ? ' disabled' : '') + '>+</button>' +
      '</div></div>';
  }

  // Repinta sin perder el foco del teclado
  function pintar(zona, html) {
    var a = document.activeElement, sel = null;
    if (a && zona.contains(a)) {
      if (a.dataset.k) sel = ['[data-k="' + a.dataset.k + '"][data-paso="' + a.dataset.paso + '"]', '[data-k="' + a.dataset.k + '"]:not(:disabled)'];
      else sel = [];
    }
    zona.innerHTML = html;
    if (sel) {
      var b = null;
      sel.some(function (s) { var x = $(s, zona); if (x && !x.disabled) b = x; return b; });
      b = b || $('button:not(:disabled), a', zona);
      if (b) b.focus({ preventScroll: true });
    }
  }

  /* ===== Armar el pedido ===== */
  var form = $('[data-arma]'), filas = $('[data-filas]'), avisoArma = $('[data-arma-aviso]');

  function pintarArma() {
    var n = suma(arma);
    pintar(filas, ids.map(function (k) { return fila(k, arma[k], 'arma'); }).join(''));
    $('[data-desglose]').innerHTML = desglose(n);
    $('[data-total]').textContent = soles(calcular(n).total);
    $('[data-ahorro]').textContent = n ? textoAhorro(n) : 'Elige al menos una caja.';
    $('[data-anadir]').disabled = !n;
    $$('[data-rapido]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.rapido === n)); });
    $$('[data-elegir]').forEach(function (b) {
      var si = tocado && arma[b.dataset.elegir] > 0;
      b.setAttribute('aria-pressed', String(si));
      $('[data-txt]', b).textContent = si ? 'Sabor elegido' : 'Elegir este sabor';
      var m = b.closest('.mitad');
      m.classList.toggle('elegida', si);
      $('.seguir', m).hidden = !si;
    });
  }

  $$('[data-elegir]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.elegir;
      if (!tocado) { ids.forEach(function (o) { arma[o] = 0; }); tocado = true; }
      arma[k] = arma[k] > 0 ? 0 : 1;
      avisoArma.textContent = '';
      pintarArma();
    });
  });

  $$('[data-rapido]').forEach(function (b) {
    b.addEventListener('click', function () {
      var n = +b.dataset.rapido, con = ids.filter(function (k) { return arma[k] > 0; });
      // un solo sabor elegido: todo el pack de ese sabor; dos sabores: mitad y mitad
      if (!con.length) con = ['rocoto'];
      if (n === 1) con = con.slice(0, 1);
      ids.forEach(function (k) { arma[k] = con.indexOf(k) < 0 ? 0 : n / con.length; });
      tocado = true;
      avisoArma.textContent = '';
      pintarArma();
    });
  });

  filas.addEventListener('click', function (e) {
    var b = e.target.closest('[data-paso]');
    if (!b) return;
    var k = b.dataset.k;
    arma[k] = Math.max(0, Math.min(MAXIMO, arma[k] + (+b.dataset.paso)));
    tocado = true;
    avisoArma.textContent = '';
    pintarArma();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = suma(arma), tope = false;
    if (!n) return;
    ids.forEach(function (k) {
      if (carrito[k] + arma[k] > MAXIMO) tope = true;
      carrito[k] = Math.min(MAXIMO, carrito[k] + arma[k]);
    });
    guardar();
    pintarCarrito(true);
    avisoArma.textContent = tope
      ? 'El carrito acepta hasta ' + MAXIMO + ' cajas de cada sabor.'
      : (n === 1 ? 'Listo, tu caja está en el carrito.' : 'Listo, tus ' + n + ' cajas están en el carrito.');
    abrir(cajon);
  });

  /* ===== Carrito: misma vista en la sección y en el panel lateral ===== */
  var vistas = $$('[data-carrito-vista]');
  var ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H11l-5 4v-4H4z"/><path d="M8 8.5h8M8 12h5"/></svg>';

  function pintarCarrito(salto) {
    var n = suma(carrito), c = calcular(n);
    var html = (n ? '' : '<div class="vacio"><strong>Tu carrito está vacío.</strong><p>Suma una caja aquí mismo o <span class="junto"><a href="#arma" data-ir>arma un pack</a>.</span></p></div>') +
      ids.map(function (k) { return fila(k, carrito[k], 'carrito'); }).join('') +
      '<div class="cuentas"><ul>' + desglose(n) + '</ul>' +
      '<p class="total"><span>Total' + (n ? ', ' + cajas(n) : '') + '</span><output>' + soles(c.total) + '</output></p>' +
      '<p class="ahorro">' + textoAhorro(n) + '</p></div>' +
      '<div class="acciones"><button type="button" class="boton boton-verde" data-pedir>' + ICONO + 'Pedir por WhatsApp</button>' +
      (n ? '<button type="button" class="boton boton-linea" data-vaciar>Vaciar carrito</button>' : '') + '</div>' +
      '<p class="aviso-carrito" role="status"></p>' +
      '<p class="demo-nota">Pedido de demostración: no hay pago ni envío real.</p>';
    vistas.forEach(function (v) { pintar(v, html); });
    var cuenta = $('[data-cuenta]');
    cuenta.textContent = n;
    $('[data-cuenta-voz]').textContent = n ? ', ' + cajas(n) : ', vacío';
    if (salto) { cuenta.classList.remove('salta'); void cuenta.offsetWidth; cuenta.classList.add('salta'); }
  }

  vistas.forEach(function (v) {
    v.addEventListener('click', function (e) {
      var b = e.target.closest('button, a');
      if (!b) return;
      if (b.dataset.paso) carrito[b.dataset.k] = Math.max(0, Math.min(MAXIMO, carrito[b.dataset.k] + (+b.dataset.paso)));
      else if (b.dataset.quitar) carrito[b.dataset.quitar] = 0;
      else if (b.hasAttribute('data-vaciar')) ids.forEach(function (k) { carrito[k] = 0; });
      else if (b.hasAttribute('data-pedir')) {
        if (suma(carrito)) abrirChat();
        else $('.aviso-carrito', v).textContent = 'Primero suma al menos una caja.';
        return;
      }
      else if (b.hasAttribute('data-ir')) { cajon.close(); return; }
      else return;
      guardar();
      pintarCarrito(true);
    });
  });

  /* ===== Diálogos ===== */
  var cajon = $('#carrito'), chat = $('#chat');

  function abrir(d) {
    if (d.open) return;
    d.showModal();
    var raiz = document.documentElement;
    if (raiz.style.overflow !== 'hidden') {
      // el ancho de la barra de desplazamiento se compensa para que la página no salte
      document.body.style.paddingRight = window.innerWidth - raiz.clientWidth + 'px';
      raiz.style.overflow = 'hidden';
    }
    var t = $('h2', d);
    if (t) t.focus({ preventScroll: true });
  }
  [cajon, chat].forEach(function (d) {
    d.addEventListener('close', function () {
      if (cajon.open || chat.open) return;
      document.documentElement.style.overflow = '';
      document.body.style.paddingRight = '';
    });
    d.addEventListener('click', function (e) { // clic fuera del panel
      if (e.target !== d) return;
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
    $$('[data-cerrar]', d).forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
  });
  $('[data-abrir-carrito]').addEventListener('click', function () { cerrarMenu(); abrir(cajon); });

  /* ===== Simulación del pedido por WhatsApp ===== */
  var hilo = $('[data-hilo]'), botones = $('[data-chat-botones]'), espera;

  function mensaje() {
    var n = suma(carrito), c = calcular(n);
    return 'Hola, quiero pedir Sabor de los Andes:\n' +
      ids.filter(function (k) { return carrito[k] > 0; }).map(function (k) { return '• ' + cajas(carrito[k]) + ' de ' + SABORES[k].nombre; }).join('\n') +
      '\nTotal: ' + soles(c.total);
  }
  function globo(texto, clase) {
    var d = document.createElement('div');
    d.className = 'globo ' + clase;
    d.textContent = texto;
    hilo.appendChild(d);
    hilo.scrollTop = hilo.scrollHeight;
    return d;
  }
  function boton(texto, clase, hacer) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'boton ' + clase;
    b.textContent = texto;
    b.addEventListener('click', function () { hacer(b); });
    botones.appendChild(b);
    return b;
  }
  function copiar(b, texto) {
    function fin(ok) { b.textContent = ok ? 'Copiado' : 'No se pudo copiar'; setTimeout(function () { b.textContent = 'Copiar mensaje'; }, 1800); }
    function viejo() {
      var t = document.createElement('textarea'), ok = false;
      t.value = texto; t.style.cssText = 'position:fixed;opacity:0';
      chat.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove(); b.focus(); fin(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(function () { fin(true); }, viejo);
    else viejo();
  }
  function abrirChat() {
    var texto = mensaje();
    clearTimeout(espera);
    hilo.textContent = '';
    botones.textContent = '';
    var g = globo(texto, 'globo-yo pendiente');
    var enviar = boton('Enviar en la demo', 'boton-verde', function () {
      enviar.remove();
      g.classList.remove('pendiente');
      espera = setTimeout(function () {
        globo('¡Gracias! En la tienda real aquí coordinaríamos la entrega en Lima y el pago. Como esto es una demostración, el pedido termina aquí y no llega a nadie.', 'globo-ellos');
      }, calma.matches ? 0 : 700);
      var otra = boton('Empezar de nuevo', 'boton-navy', function () {
        ids.forEach(function (k) { carrito[k] = 0; });
        guardar(); pintarCarrito(); chat.close();
        if (cajon.open) cajon.close();
      });
      otra.focus();
    });
    boton('Copiar mensaje', 'boton-linea', function (b) { copiar(b, texto); });
    abrir(chat);
  }

  /* ===== Menú ===== */
  var menu = $('#menu'), hamb = $('.abrir-menu');
  function cerrarMenu() { menu.classList.remove('abierto'); hamb.setAttribute('aria-expanded', 'false'); }
  hamb.addEventListener('click', function () {
    var si = menu.classList.toggle('abierto');
    hamb.setAttribute('aria-expanded', String(si));
  });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) cerrarMenu(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) { cerrarMenu(); hamb.focus(); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.cabecera')) cerrarMenu(); });

  var enlaces = $$('a', menu);
  if ('IntersectionObserver' in window) {
    var ojo = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        if (!x.isIntersecting) return;
        enlaces.forEach(function (a) {
          if (a.getAttribute('href') === '#' + x.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section[id]').forEach(function (s) { ojo.observe(s); });
  }

  /* ===== Qué trae: la caja se abre al llegar y la lista señala cada pieza ===== */
  var abierta = $('[data-abierta]');
  if ('IntersectionObserver' in window && !calma.matches) {
    var ver = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { abierta.classList.add('vista'); ver.disconnect(); }
    }, { threshold: 0.45 });
    ver.observe(abierta);
  } else abierta.classList.add('vista');
  $$('[data-para]').forEach(function (li) {
    li.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      abierta.setAttribute('data-foco', '');
      $$('[data-pieza]', abierta).forEach(function (i) { i.classList.toggle('foco', i.dataset.pieza === li.dataset.para); });
    });
    li.addEventListener('pointerleave', function () { abierta.removeAttribute('data-foco'); });
  });

  /* ===== Reloj de 3 minutos, con cifras en punto de tejido ===== */
  var CIFRAS = {
    0: '01110 11011 11011 11011 11011 11011 01110', 1: '00110 01110 00110 00110 00110 00110 01111',
    2: '01110 11011 00011 00110 01100 11000 11111', 3: '01110 11011 00011 00110 00011 11011 01110',
    4: '11011 11011 11011 11111 00011 00011 00011', 5: '11111 11000 11110 00011 00011 11011 01110',
    6: '01110 11000 11000 11110 11011 11011 01110', 7: '11111 00011 00110 00110 01100 01100 01100',
    8: '01110 11011 11011 01110 11011 11011 01110', 9: '01110 11011 11011 01111 00011 00011 01110',
    ':': '0 0 1 0 1 0 0'
  };
  var reloj = $('[data-reloj]'), bIni = $('[data-reloj-iniciar]'), bCero = $('[data-reloj-cero]'), avisoReloj = $('[data-reloj-aviso]');
  var quedan = 180, fin = 0, tic = null;

  function pintarReloj() {
    var t = Math.floor(quedan / 60) + ':' + ('0' + quedan % 60).slice(-2), x = 0, r = '';
    t.split('').forEach(function (c) {
      var f = CIFRAS[c].split(' ');
      f.forEach(function (linea, j) {
        linea.split('').forEach(function (p, i) { if (p === '1') r += '<rect x="' + (x + i) * 10 + '" y="' + j * 10 + '" width="9" height="9"/>'; });
      });
      x += f[0].length + 1;
    });
    reloj.innerHTML = '<svg viewBox="0 0 ' + (x - 1) * 10 + ' 70" aria-hidden="true">' + r + '</svg>';
    reloj.setAttribute('aria-label', 'Quedan ' + Math.floor(quedan / 60) + ' minutos y ' + quedan % 60 + ' segundos');
  }
  function parar() { clearInterval(tic); tic = null; }
  function paso() {
    quedan = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    pintarReloj();
    if (!quedan) {
      parar();
      bIni.textContent = 'Iniciar otra vez';
      avisoReloj.textContent = '¡Listo! Abre los sobres, sirve y añade tu salsa.';
    }
  }
  bIni.addEventListener('click', function () {
    if (tic) { parar(); bIni.textContent = 'Seguir'; avisoReloj.textContent = 'En pausa.'; return; }
    if (!quedan) quedan = 180;
    fin = Date.now() + quedan * 1000;
    tic = setInterval(paso, 250);
    paso();
    bIni.textContent = 'Pausar';
    bCero.hidden = false;
    avisoReloj.textContent = 'Los sobres están en el agua.';
  });
  bCero.addEventListener('click', function () {
    parar(); quedan = 180; pintarReloj();
    bIni.textContent = 'Iniciar el reloj'; avisoReloj.textContent = ''; bCero.hidden = true; bIni.focus();
  });

  /* ===== Portada: rayos bordados y granos sueltos ===== */
  var rayos = '';
  for (var i = 0; i < 48; i++) {
    var a = i * Math.PI / 24, r1 = 330, r2 = i % 2 ? 440 : 500;
    rayos += '<line x1="' + (500 + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (500 + r1 * Math.sin(a)).toFixed(1) +
      '" x2="' + (500 + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (500 + r2 * Math.sin(a)).toFixed(1) + '" stroke-dasharray="16 9"/>';
  }
  $('[data-rayos]').innerHTML = rayos;
  // [x, y, tamaño, giro] en unidades de la portada
  var GRANOS = [[33, 30.6, 1.7, 20], [36.4, 34.6, 1.3, 130], [32.4, 38.8, 1.2, 70], [37, 28.8, 1.1, 200], [79, 25.5, 1.6, 40], [85.6, 21.6, 1.2, 150],
    [82.4, 12.4, 1.5, 260], [88.4, 29.4, 1.1, 10], [33, 3.6, 1.4, 95], [38.6, 1.8, 1, 320], [45, 4.2, 1.2, 180], [90.4, 15.6, 1, 60]];
  $('[data-granos]').innerHTML = GRANOS.map(function (g, n) {
    return '<img src="img/grano-' + (n % 8 + 1) + '.webp" alt="" width="96" height="96" style="--x:' + g[0] + ';--y:' + g[1] + ';--t:' + g[2] + ';--g:' + g[3] + 'deg;--n:' + n + '">';
  }).join('');

  pintarArma();
  pintarCarrito();
  pintarReloj();
})();
