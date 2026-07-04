/* ============================================================
   MediCare Pharmacy Management System
   Single-file app — data persisted via localStorage
   ============================================================ */

const LS = {
  meds:'pharmacy_medicines', sales:'pharmacy_sales', customers:'pharmacy_customers',
  suppliers:'pharmacy_suppliers', purchases:'pharmacy_purchases', users:'pharmacy_users',
  session:'pharmacy_session'
};

function load(key, fallback){ try{ const v = localStorage.getItem(key); return v? JSON.parse(v): fallback; }catch(e){ return fallback; } }
function save(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function fmtMoney(n){ return 'Rs ' + (Math.round(n*100)/100).toLocaleString('en-PK'); }
function todayStr(){ return new Date().toISOString().slice(0,10); }
function toast(msg){
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(window._toastTimer); window._toastTimer = setTimeout(()=>t.classList.remove('show'), 2200);
}

/* ---------- SEED DATA ---------- */
function seedIfEmpty(){
  if(!localStorage.getItem(LS.users)){
    save(LS.users, [
      {username:'admin', password:'admin123', role:'admin'},
      {username:'staff', password:'staff123', role:'staff'}
    ]);
  }
  if(!localStorage.getItem(LS.meds)){
    const t = new Date();
    const inDays = d=>{ const x=new Date(t); x.setDate(x.getDate()+d); return x.toISOString().slice(0,10); };
    save(LS.meds, [
      {id:uid(), name:'Panadol 500mg', company:'GSK', category:'Tablet', batch:'PN-2201', purchasePrice:2.5, salePrice:4, quantity:120, expiryDate:inDays(400)},
      {id:uid(), name:'Augmentin 625mg', company:'GSK', category:'Antibiotic', batch:'AG-3391', purchasePrice:45, salePrice:65, quantity:8, expiryDate:inDays(20)},
      {id:uid(), name:'Brufen Syrup', company:'Abbott', category:'Syrup', batch:'BS-1187', purchasePrice:60, salePrice:95, quantity:0, expiryDate:inDays(200)},
      {id:uid(), name:'Disprin', company:'Reckitt', category:'Tablet', batch:'DS-7712', purchasePrice:1.2, salePrice:2.5, quantity:300, expiryDate:inDays(-10)},
      {id:uid(), name:'Amoxil 250mg', company:'GSK', category:'Antibiotic', batch:'AX-4432', purchasePrice:8, salePrice:14, quantity:45, expiryDate:inDays(15)}
    ]);
  }
  if(!localStorage.getItem(LS.customers)) save(LS.customers, [{id:uid(), name:'Ali Raza', phone:'0300-1234567'}]);
  if(!localStorage.getItem(LS.suppliers)) save(LS.suppliers, [{id:uid(), name:'Zafar Medical Distributors', phone:'0321-9988776', address:'I.I. Chundrigar Road, Karachi'}]);
  if(!localStorage.getItem(LS.sales)) save(LS.sales, []);
  if(!localStorage.getItem(LS.purchases)) save(LS.purchases, []);
}
seedIfEmpty();

/* ---------- STATE ---------- */
let cart = []; // {medId, name, price, qty}
let loginRole = 'admin';
let currentUser = null;

/* ---------- LOGIN ---------- */
function setLoginRole(r){
  loginRole = r;
  document.getElementById('roleAdminBtn').classList.toggle('active', r==='admin');
  document.getElementById('roleStaffBtn').classList.toggle('active', r==='staff');
}
function doLogin(){
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value;
  const users = load(LS.users, []);
  const found = users.find(x=>x.username===u && x.password===p && x.role===loginRole);
  if(!found){
    document.getElementById('loginError').textContent = 'Ghalat username/password ya role. Dubara koshish karein.';
    return;
  }
  currentUser = found;
  save(LS.session, found);
  enterApp();
}
function doLogout(){
  localStorage.removeItem(LS.session);
  currentUser = null;
  document.getElementById('app').style.display='none';
  document.getElementById('loginScreen').style.display='flex';
  document.getElementById('loginUser').value=''; document.getElementById('loginPass').value='';
  document.getElementById('loginError').textContent='';
}
function enterApp(){
  document.getElementById('loginScreen').style.display='none';
  document.getElementById('app').style.display='block';
  document.getElementById('topUserName').textContent = currentUser.username.charAt(0).toUpperCase()+currentUser.username.slice(1);
  document.getElementById('topUserRole').textContent = currentUser.role==='admin' ? 'Administrator' : 'Staff';
  document.getElementById('topUserAvatar').textContent = currentUser.username.charAt(0).toUpperCase();
  document.querySelectorAll('.admin-only').forEach(el=> el.style.display = currentUser.role==='admin' ? 'flex' : 'none');
  refreshAll();
}
(function autoLogin(){
  const sess = load(LS.session, null);
  if(sess){ currentUser = sess; enterApp(); }
})();

/* ---------- NAVIGATION ---------- */
function goPage(page){
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active', n.dataset.page===page));
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-'+page).classList.add('active');
  const titles = {dashboard:'Dashboard', medicines:'Medicine Management', billing:'Sales / Billing', purchase:'Purchase Management',
    suppliers:'Supplier Management', customers:'Customer Management', stock:'Stock Management', expiry:'Expiry Management',
    reports:'Reports', users:'User Accounts'};
  document.getElementById('pageTitle').textContent = titles[page] || page;
  document.getElementById('sidebar').classList.remove('open');
  if(page==='dashboard') renderDashboard();
  if(page==='medicines') renderMedicines();
  if(page==='billing') renderBilling();
  if(page==='purchase') renderPurchase();
  if(page==='suppliers') renderSuppliers();
  if(page==='customers') renderCustomers();
  if(page==='stock') renderStock();
  if(page==='expiry') renderExpiry();
  if(page==='reports') renderReports();
  if(page==='users') renderUsers();
}

function refreshAll(){ goPage('dashboard'); }

/* ---------- MODAL HELPERS ---------- */
/* ---------- CLASSIC MENU BAR ---------- */
function toggleMenu(evt, name){
  evt.stopPropagation();
  const item = evt.currentTarget;
  const wasOpen = item.classList.contains('open');
  document.querySelectorAll('.menubar-item').forEach(m=>m.classList.remove('open'));
  if(!wasOpen) item.classList.add('open');
}
document.addEventListener('click', ()=> document.querySelectorAll('.menubar-item').forEach(m=>m.classList.remove('open')));

function globalQuickSearch(q){
  q = q.trim();
  if(!q) return;
  goPage('medicines');
  setTimeout(()=>{
    const box = document.getElementById('medSearch');
    if(box){ box.value = q; renderMedicines(); }
  }, 0);
}

function openModal(id){ document.getElementById(id).classList.add('active'); }
function closeModal(id){ document.getElementById(id).classList.remove('active'); }

/* ================= MEDICINES ================= */
function getMeds(){ return load(LS.meds, []); }
function setMeds(v){ save(LS.meds, v); }

function medStatus(m){
  const today = new Date(); today.setHours(0,0,0,0);
  const exp = new Date(m.expiryDate);
  const diffDays = Math.floor((exp-today)/86400000);
  if(diffDays < 0) return {label:'Expired', cls:'badge-red'};
  if(m.quantity === 0) return {label:'Out of Stock', cls:'badge-red'};
  if(m.quantity <= 10) return {label:'Low Stock', cls:'badge-amber'};
  if(diffDays <= 30) return {label:'Expiring Soon', cls:'badge-amber'};
  return {label:'OK', cls:'badge-green'};
}

function switchMedTab(tab){
  document.querySelectorAll('.modal-tab-btn').forEach(b=>b.classList.toggle('active', b.dataset.tab===tab));
  document.querySelectorAll('.modal-tab-panel').forEach(p=>p.classList.toggle('active', p.dataset.panel===tab));
}
function updateMarginPreview(){
  const pp = parseFloat(document.getElementById('medPurchasePrice').value)||0;
  const sp = parseFloat(document.getElementById('medSalePrice').value)||0;
  const el = document.getElementById('medMarginPreview');
  if(!el) return;
  if(pp||sp){ const margin = sp-pp; const pct = pp? ((margin/pp)*100).toFixed(1) : '0'; el.value = fmtMoney(margin) + ' per unit  (' + pct + '% margin)'; }
  else el.value = '';
}
function openMedModal(id){
  switchMedTab('general');
  document.getElementById('medModalTitle').textContent = id ? 'Edit Medicine — Drug Record' : 'Add Medicine — Drug Record';
  document.getElementById('medId').value = id || '';
  if(id){
    const m = getMeds().find(x=>x.id===id);
    document.getElementById('medName').value = m.name;
    document.getElementById('medCompany').value = m.company;
    document.getElementById('medCategory').value = m.category;
    document.getElementById('medBatch').value = m.batch;
    document.getElementById('medQty').value = m.quantity;
    document.getElementById('medPurchasePrice').value = m.purchasePrice;
    document.getElementById('medSalePrice').value = m.salePrice;
    document.getElementById('medExpiry').value = m.expiryDate;
  } else {
    ['medName','medCompany','medCategory','medBatch','medQty','medPurchasePrice','medSalePrice','medExpiry'].forEach(f=>document.getElementById(f).value='');
  }
  updateMarginPreview();
  openModal('medModalBg');
}
function saveMedicine(){
  const name = document.getElementById('medName').value.trim();
  const company = document.getElementById('medCompany').value.trim();
  const category = document.getElementById('medCategory').value.trim();
  const batch = document.getElementById('medBatch').value.trim();
  const qty = parseFloat(document.getElementById('medQty').value) || 0;
  const pp = parseFloat(document.getElementById('medPurchasePrice').value) || 0;
  const sp = parseFloat(document.getElementById('medSalePrice').value) || 0;
  const exp = document.getElementById('medExpiry').value;
  if(!name || !exp){ toast('Medicine Name aur Expiry Date zaroori hain'); return; }
  const id = document.getElementById('medId').value;
  let meds = getMeds();
  if(id){
    meds = meds.map(m=> m.id===id ? {...m, name, company, category, batch, quantity:qty, purchasePrice:pp, salePrice:sp, expiryDate:exp} : m);
    toast('Medicine update ho gayi ✔');
  } else {
    meds.push({id:uid(), name, company, category, batch, quantity:qty, purchasePrice:pp, salePrice:sp, expiryDate:exp});
    toast('Medicine add ho gayi ✔');
  }
  setMeds(meds);
  closeModal('medModalBg');
  renderMedicines();
}
function deleteMedicine(id){
  if(!confirm('Ye medicine delete karni hai?')) return;
  setMeds(getMeds().filter(m=>m.id!==id));
  toast('Medicine delete ho gayi');
  renderMedicines();
}
function renderMedicines(){
  const q = (document.getElementById('medSearch')?.value || '').toLowerCase();
  const meds = getMeds().filter(m => !q || m.name.toLowerCase().includes(q) || m.company.toLowerCase().includes(q) || (m.category||'').toLowerCase().includes(q));
  const body = document.getElementById('medicinesBody');
  if(!meds.length){ body.innerHTML = `<tr><td colspan="10"><div class="empty-state"><div class="em">💊</div>Koi medicine nahi mili</div></td></tr>`; return; }
  body.innerHTML = meds.map(m=>{
    const st = medStatus(m);
    return `<tr>
      <td><b>${m.name}</b></td><td>${m.company||'-'}</td><td>${m.category||'-'}</td><td>${m.batch||'-'}</td>
      <td>${fmtMoney(m.purchasePrice)}</td><td>${fmtMoney(m.salePrice)}</td><td>${m.quantity}</td>
      <td>${m.expiryDate}</td><td><span class="badge ${st.cls}">${st.label}</span></td>
      <td>
        <button class="btn-sm btn-edit" onclick="openMedModal('${m.id}')">Edit</button>
        <button class="btn-sm btn-del" onclick="deleteMedicine('${m.id}')">Delete</button>
      </td>
    </tr>`;
  }).join('');
}

/* ================= SUPPLIERS ================= */
function getSuppliers(){ return load(LS.suppliers, []); }
function setSuppliers(v){ save(LS.suppliers, v); }
function openSupModal(id){
  document.getElementById('supModalTitle').textContent = id ? 'Edit Supplier' : 'Add Supplier';
  document.getElementById('supId').value = id || '';
  if(id){
    const s = getSuppliers().find(x=>x.id===id);
    document.getElementById('supName').value = s.name;
    document.getElementById('supPhone').value = s.phone;
    document.getElementById('supAddress').value = s.address;
  } else {
    document.getElementById('supName').value=''; document.getElementById('supPhone').value=''; document.getElementById('supAddress').value='';
  }
  openModal('supModalBg');
}
function saveSupplier(){
  const name = document.getElementById('supName').value.trim();
  const phone = document.getElementById('supPhone').value.trim();
  const address = document.getElementById('supAddress').value.trim();
  if(!name){ toast('Supplier Name zaroori hai'); return; }
  const id = document.getElementById('supId').value;
  let list = getSuppliers();
  if(id){ list = list.map(s=> s.id===id ? {...s, name, phone, address} : s); toast('Supplier update ho gaya ✔'); }
  else { list.push({id:uid(), name, phone, address}); toast('Supplier add ho gaya ✔'); }
  setSuppliers(list);
  closeModal('supModalBg');
  renderSuppliers();
}
function deleteSupplier(id){
  if(!confirm('Ye supplier delete karna hai?')) return;
  setSuppliers(getSuppliers().filter(s=>s.id!==id));
  renderSuppliers(); toast('Supplier delete ho gaya');
}
function renderSuppliers(){
  const list = getSuppliers();
  const body = document.getElementById('suppliersBody');
  if(!list.length){ body.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="em">🚚</div>Koi supplier nahi</div></td></tr>`; return; }
  body.innerHTML = list.map(s=>`<tr>
    <td><b>${s.name}</b></td><td>${s.phone||'-'}</td><td>${s.address||'-'}</td>
    <td><button class="btn-sm btn-edit" onclick="openSupModal('${s.id}')">Edit</button>
        <button class="btn-sm btn-del" onclick="deleteSupplier('${s.id}')">Delete</button></td>
  </tr>`).join('');
}

/* ================= CUSTOMERS ================= */
function getCustomers(){ return load(LS.customers, []); }
function setCustomers(v){ save(LS.customers, v); }
function openCustModal(id){
  document.getElementById('custModalTitle').textContent = id ? 'Edit Customer' : 'Add Customer';
  document.getElementById('custId').value = id || '';
  if(id){
    const c = getCustomers().find(x=>x.id===id);
    document.getElementById('custName').value = c.name;
    document.getElementById('custPhone').value = c.phone;
  } else { document.getElementById('custName').value=''; document.getElementById('custPhone').value=''; }
  openModal('custModalBg');
}
function saveCustomer(){
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  if(!name){ toast('Customer Name zaroori hai'); return; }
  const id = document.getElementById('custId').value;
  let list = getCustomers();
  if(id){ list = list.map(c=> c.id===id ? {...c, name, phone} : c); toast('Customer update ho gaya ✔'); }
  else { list.push({id:uid(), name, phone}); toast('Customer add ho gaya ✔'); }
  setCustomers(list);
  closeModal('custModalBg');
  renderCustomers();
}
function deleteCustomer(id){
  if(!confirm('Ye customer delete karna hai?')) return;
  setCustomers(getCustomers().filter(c=>c.id!==id));
  renderCustomers(); toast('Customer delete ho gaya');
}
function renderCustomers(){
  const list = getCustomers();
  const sales = load(LS.sales, []);
  const body = document.getElementById('customersBody');
  if(!list.length){ body.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="em">👤</div>Koi customer nahi</div></td></tr>`; return; }
  body.innerHTML = list.map(c=>{
    const cSales = sales.filter(s=>s.customerId===c.id);
    const spent = cSales.reduce((a,s)=>a+s.total,0);
    return `<tr>
      <td><b>${c.name}</b></td><td>${c.phone||'-'}</td><td>${cSales.length}</td><td>${fmtMoney(spent)}</td>
      <td><button class="btn-sm btn-edit" onclick="openCustModal('${c.id}')">Edit</button>
          <button class="btn-sm btn-del" onclick="deleteCustomer('${c.id}')">Delete</button></td>
    </tr>`;
  }).join('');
}

/* ================= BILLING ================= */
function renderBilling(){
  cart = [];
  document.getElementById('billSearch').value='';
  document.getElementById('billSearchResults').innerHTML='';
  document.getElementById('billDiscount').value = 0;
  const custSel = document.getElementById('billCustomer');
  custSel.innerHTML = '<option value="">Walk-in Customer</option>' + getCustomers().map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  renderCart();
}
function renderBillSearch(){
  const q = document.getElementById('billSearch').value.toLowerCase().trim();
  const box = document.getElementById('billSearchResults');
  if(!q){ box.innerHTML=''; return; }
  const meds = getMeds().filter(m=> m.name.toLowerCase().includes(q) && m.quantity>0);
  if(!meds.length){ box.innerHTML = '<div>Koi stock available medicine nahi mili</div>'; return; }
  box.innerHTML = meds.map(m=>`<div onclick="addToCart('${m.id}')"><span>${m.name} <small style="color:#94a3b8">(${m.company})</small></span><span>${fmtMoney(m.salePrice)} · Stock:${m.quantity}</span></div>`).join('');
}
function addToCart(medId){
  const m = getMeds().find(x=>x.id===medId);
  if(!m || m.quantity<=0){ toast('Stock available nahi hai'); return; }
  const existing = cart.find(c=>c.medId===medId);
  if(existing){
    if(existing.qty + 1 > m.quantity){ toast('Stock se zyada quantity add nahi ho sakti'); return; }
    existing.qty += 1;
  } else {
    cart.push({medId:m.id, name:m.name, price:m.salePrice, qty:1, maxQty:m.quantity});
  }
  document.getElementById('billSearch').value='';
  document.getElementById('billSearchResults').innerHTML='';
  renderCart();
}
function updateCartQty(medId, val){
  const m = getMeds().find(x=>x.id===medId);
  let qty = parseInt(val)||1;
  if(qty < 1) qty = 1;
  if(m && qty > m.quantity){ qty = m.quantity; toast('Max stock: '+m.quantity); }
  const item = cart.find(c=>c.medId===medId);
  if(item) item.qty = qty;
  renderCart();
}
function removeFromCart(medId){ cart = cart.filter(c=>c.medId!==medId); renderCart(); }
function clearCart(){ cart=[]; renderCart(); }
function renderCart(){
  const body = document.getElementById('cartBody');
  document.getElementById('cartEmpty').style.display = cart.length ? 'none' : 'block';
  body.innerHTML = cart.map(c=>`<tr>
    <td>${c.name}</td><td>${fmtMoney(c.price)}</td>
    <td><input class="qty-input" type="number" min="1" value="${c.qty}" onchange="updateCartQty('${c.medId}', this.value)"></td>
    <td>${fmtMoney(c.price*c.qty)}</td>
    <td><button class="btn-sm btn-del" onclick="removeFromCart('${c.medId}')">✕</button></td>
  </tr>`).join('');
  renderBillSummary();
}
function renderBillSummary(){
  const subtotal = cart.reduce((a,c)=>a+c.price*c.qty,0);
  const discPct = Math.min(100, Math.max(0, parseFloat(document.getElementById('billDiscount').value)||0));
  const discAmt = subtotal * discPct/100;
  const total = subtotal - discAmt;
  document.getElementById('billSubtotal').textContent = fmtMoney(subtotal);
  document.getElementById('billDiscountAmt').textContent = fmtMoney(discAmt);
  document.getElementById('billTotal').textContent = fmtMoney(total);
}
function saveSale(){
  if(!cart.length){ toast('Cart khali hai'); return; }
  const subtotal = cart.reduce((a,c)=>a+c.price*c.qty,0);
  const discPct = Math.min(100, Math.max(0, parseFloat(document.getElementById('billDiscount').value)||0));
  const discAmt = subtotal*discPct/100;
  const total = subtotal - discAmt;
  const customerId = document.getElementById('billCustomer').value || null;

  let meds = getMeds();
  for(const item of cart){
    const m = meds.find(x=>x.id===item.medId);
    if(!m || m.quantity < item.qty){ toast('Stock kam hai: '+item.name); return; }
  }
  meds = meds.map(m=>{
    const item = cart.find(c=>c.medId===m.id);
    return item ? {...m, quantity: m.quantity - item.qty} : m;
  });
  setMeds(meds);

  const sale = {
    id: 'INV-'+Date.now().toString().slice(-8), date: new Date().toISOString(),
    items: cart.map(c=>({medId:c.medId, name:c.name, qty:c.qty, price:c.price, total:c.price*c.qty})),
    subtotal, discountPct:discPct, discountAmt:discAmt, total, customerId
  };
  const sales = load(LS.sales, []);
  sales.push(sale);
  save(LS.sales, sales);

  const cust = customerId ? getCustomers().find(c=>c.id===customerId) : null;
  const invContent = `
    <div><b>Invoice#:</b> ${sale.id}</div>
    <div><b>Date:</b> ${new Date(sale.date).toLocaleString()}</div>
    <div><b>Customer:</b> ${cust ? cust.name : 'Walk-in Customer'}</div>
    <hr style="margin:10px 0;">
    ${sale.items.map(i=>`<div style="display:flex;justify-content:space-between;"><span>${i.name} x${i.qty}</span><span>${fmtMoney(i.total)}</span></div>`).join('')}
    <hr style="margin:10px 0;">
    <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${fmtMoney(subtotal)}</span></div>
    <div style="display:flex;justify-content:space-between;"><span>Discount (${discPct}%)</span><span>-${fmtMoney(discAmt)}</span></div>
    <div style="display:flex;justify-content:space-between;font-weight:700;font-size:16px;"><span>Total</span><span>${fmtMoney(total)}</span></div>
  `;
  document.getElementById('invoiceContent').innerHTML = invContent;
  openModal('invoiceModalBg');

  cart = [];
  renderCart();
  toast('Bill save ho gaya ✔ Stock update ho gaya');
}

/* ================= PURCHASE ================= */
function renderPurchase(){
  const supSel = document.getElementById('purSupplier');
  const medSel = document.getElementById('purMedicine');
  supSel.innerHTML = getSuppliers().map(s=>`<option value="${s.id}">${s.name}</option>`).join('') || '<option value="">Pehle supplier add karein</option>';
  medSel.innerHTML = getMeds().map(m=>`<option value="${m.id}">${m.name} (${m.company})</option>`).join('') || '<option value="">Pehle medicine add karein</option>';
  fillPurPrice();
  renderPurchaseHistory();
}
function fillPurPrice(){
  const m = getMeds().find(x=>x.id===document.getElementById('purMedicine').value);
  document.getElementById('purPrice').value = m ? m.purchasePrice : '';
}
function addPurchase(){
  const supplierId = document.getElementById('purSupplier').value;
  const medId = document.getElementById('purMedicine').value;
  const qty = parseInt(document.getElementById('purQty').value) || 0;
  const price = parseFloat(document.getElementById('purPrice').value) || 0;
  if(!supplierId || !medId || qty<=0){ toast('Supplier, Medicine aur valid Quantity select karein'); return; }
  let meds = getMeds();
  meds = meds.map(m=> m.id===medId ? {...m, quantity: m.quantity+qty, purchasePrice: price} : m);
  setMeds(meds);
  const purchases = load(LS.purchases, []);
  purchases.push({id:uid(), date:new Date().toISOString(), supplierId, medId, qty, purchasePrice:price});
  save(LS.purchases, purchases);
  toast('Stock add ho gaya ✔');
  renderPurchase();
}
function renderPurchaseHistory(){
  const purchases = load(LS.purchases, []).slice().reverse();
  const meds = getMeds(); const sups = getSuppliers();
  const body = document.getElementById('purchaseBody');
  if(!purchases.length){ body.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="em">🛒</div>Koi purchase history nahi</div></td></tr>`; return; }
  body.innerHTML = purchases.map(p=>{
    const m = meds.find(x=>x.id===p.medId); const s = sups.find(x=>x.id===p.supplierId);
    return `<tr><td>${new Date(p.date).toLocaleDateString()}</td><td>${m?m.name:'—'}</td><td>${s?s.name:'—'}</td><td>${p.qty}</td><td>${fmtMoney(p.purchasePrice)}</td><td>${fmtMoney(p.qty*p.purchasePrice)}</td></tr>`;
  }).join('');
}

/* ================= STOCK ================= */
let stockTab = 'all';
function setStockTab(t){ stockTab=t; ['all','low','out'].forEach(x=>document.getElementById('stockTab-'+x).classList.toggle('active', x===t)); renderStock(); }
function renderStock(){
  let meds = getMeds();
  if(stockTab==='low') meds = meds.filter(m=>m.quantity>0 && m.quantity<=10);
  if(stockTab==='out') meds = meds.filter(m=>m.quantity===0);
  const body = document.getElementById('stockBody');
  if(!meds.length){ body.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="em">📦</div>Koi record nahi</div></td></tr>`; return; }
  body.innerHTML = meds.map(m=>{
    const st = medStatus(m);
    return `<tr><td><b>${m.name}</b></td><td>${m.company||'-'}</td><td>${m.category||'-'}</td><td>${m.quantity}</td><td><span class="badge ${st.cls}">${st.label}</span></td></tr>`;
  }).join('');
}

/* ================= EXPIRY ================= */
let expiryTab = 'soon';
function setExpiryTab(t){ expiryTab=t; ['soon','expired'].forEach(x=>document.getElementById('expTab-'+x).classList.toggle('active', x===t)); renderExpiry(); }
function renderExpiry(){
  const today = new Date(); today.setHours(0,0,0,0);
  let meds = getMeds().map(m=>{
    const exp = new Date(m.expiryDate);
    const diffDays = Math.floor((exp-today)/86400000);
    return {...m, diffDays};
  });
  if(expiryTab==='soon') meds = meds.filter(m=>m.diffDays>=0 && m.diffDays<=30).sort((a,b)=>a.diffDays-b.diffDays);
  else meds = meds.filter(m=>m.diffDays<0).sort((a,b)=>a.diffDays-b.diffDays);
  const body = document.getElementById('expiryBody');
  if(!meds.length){ body.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="em">⏳</div>Koi record nahi</div></td></tr>`; return; }
  body.innerHTML = meds.map(m=>{
    const label = m.diffDays<0 ? `Expired ${Math.abs(m.diffDays)}d ago` : `${m.diffDays}d left`;
    const cls = m.diffDays<0 ? 'badge-red' : 'badge-amber';
    return `<tr><td><b>${m.name}</b></td><td>${m.company||'-'}</td><td>${m.batch||'-'}</td><td>${m.quantity}</td><td>${m.expiryDate}</td><td><span class="badge ${cls}">${label}</span></td></tr>`;
  }).join('');
}

/* ================= USERS ================= */
function openUserModal(){ document.getElementById('newUserName').value=''; document.getElementById('newUserPass').value=''; document.getElementById('newUserRole').value='staff'; openModal('userModalBg'); }
function saveUser(){
  const username = document.getElementById('newUserName').value.trim();
  const password = document.getElementById('newUserPass').value;
  const role = document.getElementById('newUserRole').value;
  if(!username || !password){ toast('Username aur Password zaroori hain'); return; }
  let users = load(LS.users, []);
  if(users.find(u=>u.username===username)){ toast('Ye username pehle se mojood hai'); return; }
  users.push({username, password, role});
  save(LS.users, users);
  toast('User add ho gaya ✔');
  closeModal('userModalBg');
  renderUsers();
}
function deleteUserAcc(username){
  if(username===currentUser.username){ toast('Apna khud ka account delete nahi kar sakte'); return; }
  if(!confirm('Ye user delete karna hai?')) return;
  save(LS.users, load(LS.users,[]).filter(u=>u.username!==username));
  renderUsers(); toast('User delete ho gaya');
}
function renderUsers(){
  const users = load(LS.users, []);
  document.getElementById('usersBody').innerHTML = users.map(u=>`<tr>
    <td><b>${u.username}</b></td><td><span class="badge ${u.role==='admin'?'badge-green':'badge-gray'}">${u.role}</span></td>
    <td><button class="btn-sm btn-del" onclick="deleteUserAcc('${u.username}')">Delete</button></td>
  </tr>`).join('');
}

/* ================= DASHBOARD ================= */
let weekChartInstance = null;
function renderDashboard(){
  const meds = getMeds();
  const sales = load(LS.sales, []);
  const customers = getCustomers();
  const today = new Date(); today.setHours(0,0,0,0);

  document.getElementById('statTotalMedicines').textContent = meds.length;
  document.getElementById('statTotalSales').textContent = fmtMoney(sales.reduce((a,s)=>a+s.total,0));
  document.getElementById('statTotalCustomers').textContent = customers.length;
  document.getElementById('statLowStock').textContent = meds.filter(m=>m.quantity>0 && m.quantity<=10).length;
  document.getElementById('statExpired').textContent = meds.filter(m=> new Date(m.expiryDate) < today).length;

  const todaySales = sales.filter(s=> s.date.slice(0,10) === todayStr());
  document.getElementById('statTodaySales').textContent = fmtMoney(todaySales.reduce((a,s)=>a+s.total,0));

  // alerts
  const lowStock = meds.filter(m=>m.quantity>0 && m.quantity<=10);
  const outStock = meds.filter(m=>m.quantity===0);
  const expiringSoon = meds.filter(m=>{ const d=Math.floor((new Date(m.expiryDate)-today)/86400000); return d>=0 && d<=30; });
  const expired = meds.filter(m=> new Date(m.expiryDate) < today);
  let alertsHtml = '';
  if(expired.length) alertsHtml += `<div style="padding:9px 0;border-bottom:1px solid #f1f5f9;">⛔ <b>${expired.length}</b> medicines expired ho chuki hain</div>`;
  if(outStock.length) alertsHtml += `<div style="padding:9px 0;border-bottom:1px solid #f1f5f9;">🚫 <b>${outStock.length}</b> medicines out of stock hain</div>`;
  if(lowStock.length) alertsHtml += `<div style="padding:9px 0;border-bottom:1px solid #f1f5f9;">📉 <b>${lowStock.length}</b> medicines low stock mein hain</div>`;
  if(expiringSoon.length) alertsHtml += `<div style="padding:9px 0;">⏳ <b>${expiringSoon.length}</b> medicines 30 din mein expire hongi</div>`;
  if(!alertsHtml) alertsHtml = '<div class="empty-state"><div class="em">✅</div>Sab kuch theek hai, koi alert nahi</div>';
  document.getElementById('dashAlerts').innerHTML = alertsHtml;

  // recent sales
  const recent = sales.slice().reverse().slice(0,6);
  const custMap = {}; customers.forEach(c=>custMap[c.id]=c.name);
  document.getElementById('recentSalesBody').innerHTML = recent.length ? recent.map(s=>`<tr>
    <td>${s.id}</td><td>${new Date(s.date).toLocaleString()}</td><td>${s.customerId?(custMap[s.customerId]||'—'):'Walk-in'}</td>
    <td>${s.items.length} item(s)</td><td>${fmtMoney(s.total)}</td>
  </tr>`).join('') : `<tr><td colspan="5"><div class="empty-state"><div class="em">🧾</div>Abhi tak koi sale nahi hui</div></td></tr>`;

  // week chart
  const labels = []; const data = [];
  for(let i=6;i>=0;i--){
    const d = new Date(); d.setDate(d.getDate()-i);
    const key = d.toISOString().slice(0,10);
    labels.push(d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'}));
    data.push(sales.filter(s=>s.date.slice(0,10)===key).reduce((a,s)=>a+s.total,0));
  }
  const ctx = document.getElementById('weekChart').getContext('2d');
  if(weekChartInstance) weekChartInstance.destroy();
  weekChartInstance = new Chart(ctx, {
    type:'bar',
    data:{ labels, datasets:[{ label:'Sales', data, backgroundColor:'#0d9488', borderRadius:6 }] },
    options:{ plugins:{legend:{display:false}}, scales:{ y:{ beginAtZero:true } } }
  });
}

/* ================= REPORTS ================= */
let monthChartInstance = null;
function setReportTab(t){
  ['daily','monthly','profit','stock'].forEach(x=>{
    document.getElementById('repTab-'+x).classList.toggle('active', x===t);
    document.getElementById('report-'+x).style.display = x===t ? 'block':'none';
  });
  if(t==='daily') renderDailyReport();
  if(t==='monthly') renderMonthlyReport();
  if(t==='profit') renderProfitReport();
  if(t==='stock') renderStockReport();
}
function renderReports(){
  document.getElementById('dailyDate').value = todayStr();
  document.getElementById('dailyDate').onchange = renderDailyReport;
  const mp = document.getElementById('monthPick');
  mp.value = new Date().toISOString().slice(0,7);
  mp.onchange = renderMonthlyReport;
  setReportTab('daily');
}
function renderDailyReport(){
  const date = document.getElementById('dailyDate').value || todayStr();
  const sales = load(LS.sales, []).filter(s=>s.date.slice(0,10)===date);
  const customers = getCustomers(); const custMap={}; customers.forEach(c=>custMap[c.id]=c.name);
  document.getElementById('dailyBills').textContent = sales.length;
  document.getElementById('dailyTotal').textContent = fmtMoney(sales.reduce((a,s)=>a+s.total,0));
  document.getElementById('dailyBody').innerHTML = sales.length ? sales.map(s=>`<tr>
    <td>${s.id}</td><td>${new Date(s.date).toLocaleTimeString()}</td><td>${s.customerId?(custMap[s.customerId]||'—'):'Walk-in'}</td>
    <td>${s.items.length}</td><td>${fmtMoney(s.total)}</td></tr>`).join('') : `<tr><td colspan="5"><div class="empty-state"><div class="em">📅</div>Is din koi sale nahi hui</div></td></tr>`;
}
function renderMonthlyReport(){
  const ym = document.getElementById('monthPick').value || new Date().toISOString().slice(0,7);
  const [year, month] = ym.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const sales = load(LS.sales, []).filter(s=>s.date.slice(0,7)===ym);
  const labels = []; const data = [];
  for(let d=1; d<=daysInMonth; d++){
    const key = `${ym}-${String(d).padStart(2,'0')}`;
    labels.push(d);
    data.push(sales.filter(s=>s.date.slice(0,10)===key).reduce((a,s)=>a+s.total,0));
  }
  const ctx = document.getElementById('monthChart').getContext('2d');
  if(monthChartInstance) monthChartInstance.destroy();
  monthChartInstance = new Chart(ctx, {
    type:'line',
    data:{ labels, datasets:[{ label:'Daily Sales', data, borderColor:'#0d9488', backgroundColor:'rgba(13,148,136,.15)', fill:true, tension:.3 }] },
    options:{ plugins:{legend:{display:false}}, scales:{ y:{ beginAtZero:true } } }
  });
}
function renderProfitReport(){
  const sales = load(LS.sales, []);
  const meds = getMeds();
  const medMap = {}; meds.forEach(m=>medMap[m.id]=m);
  const agg = {};
  let revenue=0, cost=0;
  sales.forEach(s=>{
    s.items.forEach(it=>{
      if(!agg[it.medId]) agg[it.medId] = {name:it.name, qty:0, revenue:0, cost:0};
      agg[it.medId].qty += it.qty;
      agg[it.medId].revenue += it.total;
      const purchasePrice = medMap[it.medId] ? medMap[it.medId].purchasePrice : 0;
      agg[it.medId].cost += purchasePrice*it.qty;
    });
  });
  Object.values(agg).forEach(a=>{ revenue+=a.revenue; cost+=a.cost; });
  document.getElementById('profitRevenue').textContent = fmtMoney(revenue);
  document.getElementById('profitCost').textContent = fmtMoney(cost);
  document.getElementById('profitNet').textContent = fmtMoney(revenue-cost);
  const rows = Object.values(agg).sort((a,b)=>(b.revenue-b.cost)-(a.revenue-a.cost));
  document.getElementById('profitBody').innerHTML = rows.length ? rows.map(a=>`<tr>
    <td>${a.name}</td><td>${a.qty}</td><td>${fmtMoney(a.revenue)}</td><td>${fmtMoney(a.cost)}</td><td>${fmtMoney(a.revenue-a.cost)}</td>
  </tr>`).join('') : `<tr><td colspan="5"><div class="empty-state"><div class="em">📈</div>Abhi koi sales data nahi</div></td></tr>`;
}
function renderStockReport(){
  const meds = getMeds();
  let totalPurchase=0, totalSale=0;
  meds.forEach(m=>{ totalPurchase += m.purchasePrice*m.quantity; totalSale += m.salePrice*m.quantity; });
  document.getElementById('stockValuePurchase').textContent = fmtMoney(totalPurchase);
  document.getElementById('stockValueSale').textContent = fmtMoney(totalSale);
  document.getElementById('stockReportBody').innerHTML = meds.length ? meds.map(m=>`<tr>
    <td>${m.name}</td><td>${m.quantity}</td><td>${fmtMoney(m.purchasePrice*m.quantity)}</td><td>${fmtMoney(m.salePrice*m.quantity)}</td>
  </tr>`).join('') : `<tr><td colspan="4"><div class="empty-state"><div class="em">📦</div>Koi medicine nahi</div></td></tr>`;
}