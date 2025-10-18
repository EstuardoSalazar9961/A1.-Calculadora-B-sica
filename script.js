(function () {
  'use strict';

  const display = document.getElementById('display');
  const keys = document.getElementById('keys');

  // Estado de la calculadora
  let first = null;        // Primer operando
  let operator = null;     // Operador actual ('+', '-', '*', '/')
  let awaitingSecond = false; // Si estamos esperando el segundo operando

  // Utilidades
  const isFiniteNumber = (n) => typeof n === 'number' && Number.isFinite(n);
  const toNumber = (str) => {
    // Solo permitir números de punto flotante válidos
    // str puede ser "-" temporalmente mientras se escribe
    if (str === '' || str === '-') return NaN;
    // Reemplazar comas por punto para usuarios que usan coma decimal
    const normalized = str.replace(',', '.');
    // Validar patrón numérico: opcional signo, dígitos, opcional punto y dígitos
    const valid = /^-?\d*(?:\.\d+)?$/.test(normalized);
    if (!valid) return NaN;
    const n = Number(normalized);
    return Number.isNaN(n) ? NaN : n;
  };

  const formatNumber = (n) => {
    if (!isFiniteNumber(n)) return 'Error';
    // Limitar a 12 dígitos significativos para evitar overflow visual
    const str = Math.abs(n) >= 1e12 || (Math.abs(n) > 0 && Math.abs(n) < 1e-6)
      ? n.toExponential(8)
      : n.toString();
    // Recortar si excede 16 caracteres
    return str.length > 16 ? n.toPrecision(12) : str;
  };

  const setDisplay = (text) => {
    display.value = text;
  };

  const clearAll = () => {
    first = null;
    operator = null;
    awaitingSecond = false;
    setDisplay('0');
  };

  const compute = (a, op, b) => {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/':
        if (b === 0) throw new Error('División por cero');
        return a / b;
      default: return b;
    }
  };

  // Manejo de clicks en los botones
  keys.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    // Bloquear selección/entrada inválida por teclado en botones
    e.preventDefault();

    if (btn.dataset.digit !== undefined) {
      onDigit(btn.dataset.digit);
      return;
    }

    const action = btn.dataset.action;
    if (!action) return;

    switch (action) {
      case 'decimal':
        onDecimal();
        break;
      case 'clear':
        clearAll();
        break;
      case 'add':
        onOperator('+');
        break;
      case 'subtract':
        onOperator('-');
        break;
      case 'multiply':
        onOperator('*');
        break;
      case 'divide':
        onOperator('/');
        break;
      case 'equals':
        onEquals();
        break;
      default:
        break;
    }
  });

  // Permitir teclado numérico físico de forma segura
  document.addEventListener('keydown', (e) => {
    const { key } = e;
    if (/^[0-9]$/.test(key)) {
      e.preventDefault();
      onDigit(key);
    } else if (key === '.' || key === ',') {
      e.preventDefault();
      onDecimal();
    } else if (key === '+' || key === '-' || key === '*' || key === '/') {
      e.preventDefault();
      onOperator(key);
    } else if (key === 'Enter' || key === '=') {
      e.preventDefault();
      onEquals();
    } else if (key === 'Escape' || key.toLowerCase() === 'c') {
      e.preventDefault();
      clearAll();
    }
  });

  function onDigit(d) {
    // Evitar overflow de longitud
    if (!awaitingSecond && display.value.replace('-', '').length >= 16) return;
    if (awaitingSecond) {
      setDisplay(d);
      awaitingSecond = false;
      return;
    }
    if (display.value === '0') {
      setDisplay(d);
    } else {
      setDisplay(display.value + d);
    }
  }

  function onDecimal() {
    if (awaitingSecond) {
      setDisplay('0.');
      awaitingSecond = false;
      return;
    }
    if (!display.value.includes('.')) {
      setDisplay(display.value + '.');
    }
  }

  function onOperator(op) {
    const current = toNumber(display.value);
    if (Number.isNaN(current)) {
      // Si hay entrada inválida, no continuar
      return;
    }

    if (first === null) {
      first = current;
      operator = op;
      awaitingSecond = true;
      return;
    }

    if (!awaitingSecond) {
      try {
        const result = compute(first, operator, current);
        first = result;
        setDisplay(formatNumber(result));
      } catch (err) {
        setDisplay('Error');
        first = null;
        operator = null;
        awaitingSecond = false;
        return;
      }
    }

    operator = op;
    awaitingSecond = true;
  }

  function onEquals() {
    const current = toNumber(display.value);
    if (Number.isNaN(current) || operator === null || first === null) return;

    try {
      const result = compute(first, operator, current);
      setDisplay(formatNumber(result));
      first = result;
      operator = null;
      awaitingSecond = true; // Permitir encadenar cálculo con nuevo número
    } catch (err) {
      setDisplay('Error');
      first = null;
      operator = null;
      awaitingSecond = false;
    }
  }

  // Estilos solicitados por el usuario: teclas de operación amarillo pastel, pantalla blanca/negra con botón con color opuesto.
  const calcContainer = document.querySelector('.calculator');
  const opKeyNodes = () => Array.from(document.querySelectorAll('.key-op'));
  let isLightTheme = false; // ahora controlamos el tema de toda la calculadora
  const contrastBtn = document.createElement('button');

  function styleOpKeysPastelYellow() {
    opKeyNodes().forEach(k => {
      k.style.backgroundColor = '#fef08a';   // Amarillo pastel
      k.style.borderColor = '#facc15';
      k.style.color = '#111827';
    });
  }

  function setCalcTheme(light) {
    isLightTheme = !!light;

    // Pantalla SIEMPRE blanca
    display.style.backgroundColor = '#ffffff';
    display.style.color = '#111827';
    display.style.border = '1px solid #cbd5e1';

    const allKeys = Array.from(document.querySelectorAll('.key'));
    const notThemed = new Set(['key-op', 'key-func', 'key-equals']);

    if (isLightTheme) {
      // Contenedor claro
      calcContainer.style.background = 'linear-gradient(180deg, #ffffff 0%, #f9fafb 100%)';
      calcContainer.style.borderColor = '#e5e7eb';

      // Teclas numéricas/decimales en claro
      allKeys.forEach(k => {
        const classes = new Set(k.className.split(/\s+/));
        const isExcluded = Array.from(notThemed).some(c => classes.has(c));
        if (!isExcluded) {
          k.style.backgroundColor = '#e5e7eb';
          k.style.borderColor = '#cbd5e1';
          k.style.color = '#111827';
        }
      });

      // Botón contraste: opuesto al fondo
      contrastBtn.style.backgroundColor = '#111827';
      contrastBtn.style.color = '#e5e7eb';
      contrastBtn.textContent = '☾';
      contrastBtn.setAttribute('aria-label', 'Cambiar a tema oscuro');
    } else {
      // Contenedor oscuro (restaurar estilos por defecto CSS)
      calcContainer.style.background = 'linear-gradient(180deg, #0b1222 0%, #111827 100%)';
      calcContainer.style.borderColor = '#1f2937';

      // Limpiar estilos inline para que apliquen los de CSS base oscuro
      allKeys.forEach(k => {
        const classes = new Set(k.className.split(/\s+/));
        const isExcluded = Array.from(notThemed).some(c => classes.has(c));
        if (!isExcluded) {
          k.style.backgroundColor = '';
          k.style.borderColor = '';
          k.style.color = '';
        }
      });

      // Botón contraste: opuesto al fondo
      contrastBtn.style.backgroundColor = '#ffffff';
      contrastBtn.style.color = '#111827';
      contrastBtn.textContent = '☀';
      contrastBtn.setAttribute('aria-label', 'Cambiar a tema claro');
    }
  }

  function buildContrastButton() {
    contrastBtn.type = 'button';
    contrastBtn.id = 'toggle-contrast';
    contrastBtn.style.position = 'absolute';
    contrastBtn.style.right = '12px';
    contrastBtn.style.bottom = '12px';
    contrastBtn.style.width = '42px';
    contrastBtn.style.height = '42px';
    contrastBtn.style.borderRadius = '50%';
    contrastBtn.style.border = '1px solid #2b3544';
    contrastBtn.style.display = 'grid';
    contrastBtn.style.placeItems = 'center';
    contrastBtn.style.fontSize = '18px';
    contrastBtn.style.cursor = 'pointer';
    contrastBtn.style.boxShadow = '0 6px 14px rgba(0,0,0,.35)';
    calcContainer.style.position = 'relative';
    contrastBtn.addEventListener('click', () => setCalcTheme(!isLightTheme));
    if (!calcContainer.contains(contrastBtn)) calcContainer.appendChild(contrastBtn);
  }

  function applyUserStyles() {
    styleOpKeysPastelYellow();
    buildContrastButton();
    setCalcTheme(false); // Tema oscuro por defecto; pantalla siempre blanca
  }

  // Evitar entrada directa no numérica (aunque es readonly, reforzamos por seguridad)
  display.addEventListener('beforeinput', (e) => e.preventDefault());

  // Inicialización
  clearAll();
  applyUserStyles();
})();
