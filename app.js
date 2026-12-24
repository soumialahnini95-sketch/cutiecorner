const centimes = product => product.price * 100;
const dh = amount => new Intl.NumberFormat('fr-MA', { maximumFractionDigits: 2 }).format(amount / 100) + ' DH';

const grid = document.querySelector('#grid');
const filterBar = document.querySelector('#filters');
const dialog = document.querySelector('#detail');
let category = 'Tout';
const categories = ['Tout', 'Manteaux', 'Ensembles', 'Robes', 'Pulls'];
for (const label of categories) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => { category = label; render(); });
  filterBar.append(button);
}
function render() {
  for (const button of filterBar.children) button.setAttribute('aria-pressed', String(button.textContent === category));
  const shown = products.filter(p => category === 'Tout' || p.category === category);
  document.querySelector('#count').textContent = shown.length ? `${shown.length} pièce${shown.length === 1 ? '' : 's'}` : 'Aucune pièce pour ces filtres.';
  grid.replaceChildren(...shown.map(p => {
    const card = document.createElement('button');
    card.className = 'card';
    card.type = 'button';
    card.innerHTML = '<img loading="lazy" alt=""><h3></h3><p class="price"></p>';
    card.querySelector('img').src = p.photos[0].src;
    card.querySelector('h3').textContent = p.name;
    card.querySelector('.price').textContent = dh(centimes(p));
    card.addEventListener('click', () => showProduct(p));
    return card;
  }));
}
function showProduct(p) {
  const content = document.querySelector('#detail-body');
  content.innerHTML = '<div class="detail"><div><img><div class="controls"><button type="button" data-step="-1">Précédente</button><span aria-live="polite"></span><button type="button" data-step="1">Suivante</button></div><label>Photos par couleur<select></select></label></div><div><h2 id="product-name"></h2><p class="price"></p><p lang="ar" dir="rtl"></p><dl><dt>Couleurs indiquées</dt><dd></dd><dt>Tailles indiquées</dt><dd></dd></dl><p class="note">Disponibilité à confirmer.</p></div></div>';
  content.querySelector('h2').textContent = p.name;
  content.querySelector('.price').textContent = dh(centimes(p));
  content.querySelector('[lang=ar]').textContent = p.desc;
  const [colors, sizes] = content.querySelectorAll('dd');
  colors.textContent = p.colors;
  sizes.textContent = p.sizes;
  const image = content.querySelector('img');
  const select = content.querySelector('select');
  select.add(new Option('Toutes les photos', ''));
  for (const color of new Set(p.photos.map(photo => photo.color))) {
    if (color && color !== 'À confirmer' && color !== 'Multicolore') select.add(new Option(color, color));
  }
  if (select.options.length < 2) select.parentElement.hidden = true;
  let photos = p.photos;
  let index = 0;
  function refresh() {
    const current = photos[index];
    image.src = current.src;
    image.alt = p.name + ', photo ' + (index + 1);
    content.querySelector('.controls span').textContent = (index + 1) + ' / ' + photos.length;
    for (const button of content.querySelectorAll('[data-step]')) button.disabled = photos.length < 2;
  }
  select.addEventListener('change', () => {
    photos = select.value ? p.photos.filter(photo => photo.color === select.value) : p.photos;
    index = 0;
    refresh();
  });
  for (const button of content.querySelectorAll('[data-step]')) button.addEventListener('click', () => {
    index = (index + Number(button.dataset.step) + photos.length) % photos.length;
    refresh();
  });
  mountPurchase(content, p);
  refresh();
  dialog.showModal();
}
document.querySelector('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
render();
