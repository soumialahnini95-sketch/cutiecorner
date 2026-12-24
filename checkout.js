const basketButton = document.querySelector('#basket');
const checkout = document.querySelector('#checkout');
const orderForm = document.querySelector('#order-form');
const orderStatus = document.querySelector('#order-status');
let cart = [];
function restoreCart(){
try {
 const saved=JSON.parse(sessionStorage.getItem('corner-cart')||'[]');
 if(Array.isArray(saved))cart=saved.filter(i=>i&&Number.isInteger(i.qty)&&i.qty>0&&i.qty<=10&&products.some(p=>p.ref===i.ref&&p.sizes.split(',').map(x=>x.trim()).includes(i.size)&&p.colors.split(',').map(x=>x.trim()).includes(i.color))).slice(0,25);
} catch {}
}
restoreCart();

let requestId = null;
let requestSignature = '';
const cityInput = orderForm.elements.city;
const deliveryQuote = document.querySelector('#delivery-quote');
const basketActions = document.querySelector('#basket-actions');
const basketNotice = document.querySelector('#basket-notice');
let checkoutStep = false;
let noticeTimer;

function showAddedNotice(product) {
  clearTimeout(noticeTimer);
  basketNotice.textContent = product.name + ' ajouté au panier.';
  basketNotice.classList.remove('visible');
  requestAnimationFrame(() => basketNotice.classList.add('visible'));
  noticeTimer = setTimeout(() => basketNotice.classList.remove('visible'), 2400);
}

function deliveryFee(city) {
  const normalized = city.trim().replace(/\s+/g, ' ').toLowerCase();
  if (normalized.length < 2) return null;
  return ['casablanca', 'casa', 'الدار البيضاء'].includes(normalized) ? 22 : 37;
}

function openBasket() {
  renderBasket();
  if (!checkout.open) checkout.showModal();
  checkout.scrollTop = 0;
}

function mountPurchase(container, product) {
  const form = document.createElement('form');
  form.className = 'purchase';
  for (const [name, label, choices] of [['color','Couleur',product.colors],['size','Taille',product.sizes]]) {
    const field = document.createElement('label');
    field.textContent = label;
    const select = document.createElement('select');
    select.required = true;
    select.name = name;
    const options = choices.split(',').map(value => value.trim()).filter(Boolean);
    for (const option of options) select.add(new Option(option));
    field.append(select);
    form.append(field);
  }
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'pill';
  submit.textContent = 'Ajouter au panier';
  const feedback = document.createElement('p');
  feedback.setAttribute('role', 'status');
  form.append(submit, feedback);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (orderForm.dataset.sending) return;
    const data = new FormData(form);
    const item = {ref:product.ref,color:data.get('color'),size:data.get('size')};
    const existing = cart.find(line => line.ref === item.ref && line.color === item.color && line.size === item.size);
    if (existing && existing.qty < 10) existing.qty++;
    else if (!existing && cart.length < 25) cart.push({...item,qty:1});
    else {
      feedback.textContent = existing ? 'La quantité maximale est de 10 pour cette variante.' : 'Le panier contient déjà 25 variantes.';
      return;
    }
    requestId = null;
    if(dialog.open)dialog.close();
    orderStatus.textContent = '';
    renderBasket();
    showAddedNotice(product);
  });
  (container.querySelector('#buy')||container.querySelector('.detail > div:last-child')).append(form);
}
function renderBasket() {
  try{sessionStorage.setItem('corner-cart',JSON.stringify(cart))}catch{}
  const summary = document.querySelector('#order-lines');
  summary.replaceChildren();
  basketButton.textContent = 'Panier (' + cart.reduce((sum, item) => sum + item.qty, 0) + ')';
  let total = 0;
  for (const item of cart) {
    const product = products.find(p => p.ref === item.ref);
    const line = document.createElement('div');
    line.className = 'basket-line';
    const label = document.createElement('span');
    label.textContent = `${product.name} · ${item.color} · ${item.size} × ${item.qty}`;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Retirer';
    remove.addEventListener('click', () => {
      if (orderForm.dataset.sending) return;
      if (--item.qty === 0) cart = cart.filter(x => x !== item);
      requestId = null;
      orderStatus.textContent = '';
      renderBasket();
    });
    const details = document.createElement('div');
    details.className = 'basket-item';
    const thumbnail = document.createElement('img');
    const photo = product.photos.find(image => image.color === item.color) ?? product.photos[0];
    thumbnail.src = photo.src;
    thumbnail.alt = '';
    thumbnail.width = 56;
    thumbnail.height = 70;
    details.append(thumbnail, label);
    line.append(details);
    if (!checkoutStep) line.append(remove);
    summary.append(line);
    total += item.qty * centimes(product);
  }
  const subtotal = document.createElement('p');
  subtotal.textContent = cart.length ? 'Sous-total des articles : ' + dh(total) : 'Votre panier est vide.';
  summary.append(subtotal);
  const fee = checkoutStep && cart.length ? deliveryFee(cityInput.value) : null;
  deliveryQuote.textContent = fee === null ? '' : `Livraison : ${fee} DH · Total à payer à la livraison : ${dh(total + fee * 100)}`;
  orderForm.hidden = !cart.length || !checkoutStep;
  basketActions.hidden = !cart.length || checkoutStep;
  document.querySelector('#checkout-title').textContent = checkoutStep && cart.length ? 'Livraison et paiement' : 'Panier';
  orderForm.querySelector('button[type=submit]').disabled = !checkoutConfig || !!orderForm.dataset.sending;
  if (!checkoutConfig && cart.length) orderStatus.textContent = 'Les commandes seront disponibles après activation.';
}
basketButton.addEventListener('click', () => {
  if (!orderForm.dataset.sending) checkoutStep = false;
  openBasket();
});
document.querySelector('#continue-shopping').addEventListener('click', () => checkout.close());
document.querySelector('#start-checkout').addEventListener('click', () => {
  checkoutStep = true;
  orderStatus.textContent = '';
  renderBasket();
  checkout.scrollTop = 0;
  orderForm.elements.name.focus();
});
document.querySelector('#back-to-basket').addEventListener('click', () => {
  if (orderForm.dataset.sending) return;
  checkoutStep = false;
  orderStatus.textContent = '';
  renderBasket();
  document.querySelector('#start-checkout').focus();
});
cityInput.addEventListener('input', renderBasket);
renderBasket();
document.querySelector('#close-checkout').addEventListener('click', () => checkout.close());
orderForm.addEventListener('input', event => {
  event.target.setCustomValidity?.('');
});

function normalizePhone(value) {
  return value.normalize('NFKC')
    .replace(/[٠-٩۰-۹]/g, digit => '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10)
    .replace(/[\s().-]/g, '');
}

function readContact() {
  const contact = Object.fromEntries(
    Array.from(new FormData(orderForm), ([name, value]) => [name, value.trim()])
  );
  contact.phone = normalizePhone(contact.phone);
  const errors = {
    name: contact.name.length >= 2 ? '' : 'Saisissez votre nom complet.',
    phone: /^\+?[0-9]{8,15}$/.test(contact.phone) ? '' : 'Saisissez un numéro de téléphone valide, avec 8 à 15 chiffres.',
    city: contact.city.length >= 2 ? '' : 'Indiquez votre ville.',
    address: contact.address.length >= 5 ? '' : 'Saisissez une adresse de livraison complète.'
  };
  for (const [name, message] of Object.entries(errors)) {
    orderForm.elements.namedItem(name).setCustomValidity(message);
  }
  return orderForm.reportValidity() ? contact : null;
}

orderForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!checkoutStep || !checkoutConfig || !cart.length || orderForm.dataset.sending) return;
  const contact = readContact();
  if (!contact) return;
  contact.expected_subtotal = cart.reduce((sum, item) => sum + item.qty * centimes(products.find(product => product.ref === item.ref)), 0) / 100;
  orderForm.dataset.sending = 'true';
  const button = orderForm.querySelector('button[type=submit]');
  button.disabled = true;
  orderStatus.textContent = 'Enregistrement de la demande…';
  const signature = JSON.stringify({contact, items:cart});
  if (signature !== requestSignature || !requestId) {
    requestId = crypto.randomUUID();
    requestSignature = signature;
  }
  try {
    const response = await fetch(checkoutConfig.url + '/rest/v1/rpc/cutielady_place_order', {
      method:'POST',
      headers:{apikey:checkoutConfig.key,'Content-Type':'application/json'},
      body:JSON.stringify({p_request:requestId,p_contact:contact,p_items:cart})
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      if (error?.message === 'Order price changed') {
        render();
        orderStatus.textContent = 'Le prix a changé. Vérifiez le nouveau total avant de confirmer.';
        return;
      }
      if (error?.message === 'Invalid contact') {
        orderStatus.textContent = 'Vérifiez votre nom, votre téléphone, votre ville et votre adresse. La commande n’a pas été enregistrée.';
        return;
      }
      if (error?.message === 'Invalid variant') {
        orderStatus.textContent = 'Une variante du panier ne peut plus être commandée. Vérifiez les tailles et couleurs sélectionnées.';
        return;
      }
      throw new Error('Order failed');
    }
    const reference = await response.json();
    if (typeof reference !== 'string') throw new Error('Missing reference');
    orderStatus.textContent = 'Demande enregistrée. Référence : ' + reference;
    cart = [];
    checkoutStep = false;
    requestId = null;
    orderForm.reset();
  } catch {
    orderStatus.textContent = 'Aucune confirmation reçue. Réessayez pour vérifier l’enregistrement.';
  } finally {
    delete orderForm.dataset.sending;
    renderBasket();
  }
});

if(itemPage)mountPurchase(itemPage,products.find(p=>p.ref===itemPage.dataset.item));
window.addEventListener('pageshow',event=>{if(event.persisted){restoreCart();renderBasket()}});
