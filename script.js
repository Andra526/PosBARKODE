// DATABASE
let PRODUCTS = [
    { id: "1001", name: "Kopi Gula Aren", price: 22000, icon: "☕", stock: 15, sold: 0 },
    { id: "1002", name: "Croissant Almond", price: 28000, icon: "🥐", stock: 10, sold: 0 },
    { id: "1003", name: "Iced Matcha", price: 25000, icon: "🍵", stock: 12, sold: 0 },
    { id: "1004", name: "Red Velvet", price: 35000, icon: "🍰", stock: 8, sold: 0 },
    { id: "1005", name: "Thai Tea", price: 15000, icon: "🥤", stock: 20, sold: 0 },
    { id: "1006", name: "French Fries", price: 18000, icon: "🍟", stock: 15, sold: 0 },
    { id: "1007", name: "Beef Burger", price: 45000, icon: "🍔", stock: 10, sold: 0 },
    { id: "1008", name: "Nasi Goreng", price: 32000, icon: "🍛", stock: 12, sold: 0 }
];

let cart = [];
let historyData = [];
let selectedPayment = 'CASH';
let isScanLocked = false;

// SCANNER VARIABLES
let html5QrCode;
let currentFacingMode = "environment"; // Default kamera belakang

async function startScanner() {
    if (html5QrCode) {
        await html5QrCode.stop();
    }
    
    html5QrCode = new Html5Qrcode("reader");
    const config = { fps: 20, qrbox: { width: 200, height: 200 } };
    
    html5QrCode.start(
        { facingMode: currentFacingMode }, 
        config, 
        (decodedText) => {
            addToCart(decodedText);
        }
    ).catch(err => {
        console.error("Gagal start scanner:", err);
    });
}

async function switchCamera() {
    currentFacingMode = currentFacingMode === "environment" ? "user" : "environment";
    const status = document.getElementById('scan-status');
    status.innerText = "SWITCHING...";
    await startScanner();
    status.innerText = "READY";
}

function initCatalog() {
    const grid = document.getElementById('product-grid');
    grid.innerHTML = '';
    PRODUCTS.forEach(p => {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${p.id}`;
        const qrUrlLarge = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${p.id}`;
        const isOut = p.stock <= 0;
        grid.innerHTML += `
            <div class="product-card bg-white p-3 md:p-4 rounded-2xl md:rounded-3xl flex flex-col items-center text-center relative ${isOut ? 'opacity-40' : ''}">
                <div class="text-2xl md:text-3xl mb-2">${p.icon}</div>
                <h4 class="font-black text-slate-800 text-[9px] md:text-[10px] truncate w-full uppercase">${p.name}</h4>
                <p class="text-indigo-600 font-black text-[10px] md:text-xs mb-3">Rp ${p.price.toLocaleString()}</p>
                
                <div class="relative bg-slate-50 p-2 rounded-xl border border-slate-100 mb-3 w-full group overflow-hidden">
                    <img src="${qrUrl}" class="w-full aspect-square rounded-lg transition-all group-hover:blur-[2px] cursor-pointer" onclick="addToCart('${p.id}')">
                    <div onclick="showLargeModal('${qrUrlLarge}', '${p.name}', '', 'Scan Kode Produk')" class="absolute inset-0 bg-indigo-600/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-zoom-in">
                        <i class="fas fa-expand text-indigo-600 text-lg"></i>
                    </div>
                    <p class="text-[8px] mt-1 font-mono text-slate-400">#${p.id}</p>
                </div>

                <div class="w-full flex justify-between items-center bg-slate-100 p-2 rounded-lg md:rounded-xl">
                    <span class="text-[7px] md:text-[8px] font-black text-slate-400 uppercase">STK: ${p.stock}</span>
                    <button onclick="restock('${p.id}')" class="text-indigo-600 text-xs md:text-base"><i class="fas fa-plus-circle"></i></button>
                </div>
            </div>
        `;
    });
}

function addToCart(id) {
    if (isScanLocked) return;
    const p = PRODUCTS.find(x => x.id === id.toString());
    if (p && p.stock > 0) {
        isScanLocked = true;
        const reader = document.getElementById('reader');
        const status = document.getElementById('scan-status');
        reader.classList.add('scan-success');
        status.innerText = "SCANNED!";
        status.classList.replace('bg-green-100', 'bg-blue-600');
        status.classList.replace('text-green-600', 'text-white');

        const exist = cart.find(i => i.id === p.id);
        if (exist) {
            if (exist.qty < p.stock) exist.qty++;
        } else {
            cart.push({ ...p, qty: 1 });
        }
        
        renderCart();
        playBeep();

        setTimeout(() => {
            isScanLocked = false;
            reader.classList.remove('scan-success');
            status.innerText = "READY";
            status.classList.replace('bg-blue-600', 'bg-green-100');
            status.classList.replace('text-white', 'text-green-600');
        }, 1200);
    }
}

function renderCart() {
    const list = document.getElementById('cart-list');
    list.innerHTML = '';
    let total = 0;
    
    if (cart.length === 0) {
        list.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-slate-300 opacity-40 italic"><i class="fas fa-shopping-basket text-4xl mb-2"></i><p class="text-xs font-bold uppercase tracking-widest">Kosong</p></div>`;
    } else {
        cart.forEach((item, idx) => {
            total += (item.price * item.qty);
            list.innerHTML += `
                <div class="bg-white p-3 rounded-xl md:rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                    <div class="flex items-center gap-3 overflow-hidden">
                        <span class="text-xl flex-shrink-0">${item.icon}</span>
                        <div class="truncate">
                            <h5 class="font-black text-slate-800 text-[9px] md:text-[10px] leading-none mb-1 uppercase truncate">${item.name}</h5>
                            <p class="text-[9px] font-bold text-indigo-500">Rp ${item.price.toLocaleString()}</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-2 flex-shrink-0 ml-2">
                        <button onclick="changeQty(${idx}, -1)" class="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-[10px] font-black">-</button>
                        <span class="text-[10px] font-black w-4 text-center">${item.qty}</span>
                        <button onclick="changeQty(${idx}, 1)" class="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-[10px] font-black">+</button>
                    </div>
                </div>
            `;
        });
    }
    
    const totalWithTax = total * 1.1;
    document.getElementById('total-price').innerText = `Rp ${Math.floor(totalWithTax).toLocaleString()}`;
    updatePaymentInstruction(Math.floor(totalWithTax));
}

function changeQty(idx, d) {
    const item = cart[idx];
    item.qty += d;
    if (item.qty < 1) cart.splice(idx, 1);
    renderCart();
}

function setPayment(m) {
    selectedPayment = m;
    document.querySelectorAll('.pay-method').forEach(b => {
        b.classList.remove('border-indigo-600', 'bg-indigo-50', 'text-indigo-600');
        b.classList.add('border-transparent', 'bg-slate-100', 'text-slate-400');
    });
    document.getElementById('pay-'+m).classList.add('border-indigo-600', 'bg-indigo-50', 'text-indigo-600');
    renderCart();
}

function updatePaymentInstruction(total) {
    const instr = document.getElementById('payment-instruction');
    if (total <= 0) { instr.classList.add('hidden'); return; }
    instr.classList.remove('hidden');
    
    if (selectedPayment === 'QRIS') {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=QRIS-PAY-${total}`;
        instr.innerHTML = `
            <div class="flex items-center gap-3 cursor-pointer group" onclick="showLargeModal('${qrUrl}', 'Bayar QRIS', 'Rp ${total.toLocaleString()}', 'Scan All E-Wallet')">
                <div class="relative flex-shrink-0">
                    <img src="${qrUrl}" class="w-10 h-10 md:w-12 md:h-12 bg-white p-1 rounded-lg transition-all group-hover:scale-105">
                </div>
                <div class="overflow-hidden">
                    <p class="text-[8px] md:text-[9px] font-black opacity-60 uppercase mb-0.5 truncate">Tunjukkan QRIS Ke Pembeli</p>
                    <p class="text-[10px] md:text-xs font-black uppercase flex items-center gap-1 hover:text-indigo-300">Klik Perbesar <i class="fas fa-expand"></i></p>
                </div>
            </div>
        `;
    } else if (selectedPayment === 'TF') {
        instr.innerHTML = `
            <div class="flex items-center gap-3 px-1">
                <i class="fas fa-university text-lg md:text-xl"></i>
                <div>
                    <p class="text-[8px] md:text-[9px] font-black opacity-60 uppercase mb-0.5">Bank Transfer Mandiri</p>
                    <p class="text-[10px] md:text-xs font-black tracking-widest">123-00-456-7890</p>
                </div>
            </div>
        `;
    } else {
        instr.classList.add('hidden');
    }
}

function showLargeModal(url, title, price, desc) {
    const modal = document.getElementById('qris-modal');
    document.getElementById('modal-title').innerText = title;
    document.getElementById('qris-large-img').src = url;
    document.getElementById('qris-large-price').innerText = price;
    document.getElementById('modal-desc').innerText = desc;
    modal.classList.remove('hidden');
}

function closeLargeModal() {
    document.getElementById('qris-modal').classList.add('hidden');
}

function clearCart() {
    cart = [];
    renderCart();
}

function processPayment() {
    if (cart.length === 0) return alert("Pilih produk dulu!");
    const total = cart.reduce((s, i) => s + (i.price * i.qty), 0) * 1.1;
    
    cart.forEach(item => {
        const target = PRODUCTS.find(p => p.id === item.id);
        target.stock -= item.qty;
        target.sold += item.qty;
    });

    const trx = {
        id: 'TRX-' + Date.now().toString().slice(-6),
        time: new Date().toLocaleTimeString(),
        items: [...cart],
        total: total,
        method: selectedPayment
    };
    
    historyData.unshift(trx);
    document.getElementById('receipt-items').innerHTML = trx.items.map(i => `<div>${i.name} x${i.qty} - ${(i.price*i.qty).toLocaleString()}</div>`).join('');
    document.getElementById('receipt-summary').innerHTML = `<div>TOTAL: Rp ${Math.floor(total).toLocaleString()}</div><div>Metode: ${selectedPayment}</div>`;

    alert(`✅ Transaksi Berhasil!\nMetode: ${selectedPayment}`);
    closeLargeModal();
    cart = [];
    renderCart();
    initCatalog();
    window.print();
}

function updateDashboard() {
    let cash = 0, digital = 0, total = 0;
    historyData.forEach(t => {
        total += t.total;
        if (t.method === 'CASH') cash += t.total;
        else digital += t.total;
    });

    document.getElementById('stat-cash').innerText = `Rp ${Math.floor(cash).toLocaleString()}`;
    document.getElementById('stat-digital').innerText = `Rp ${Math.floor(digital).toLocaleString()}`;
    document.getElementById('stat-total').innerText = `Rp ${Math.floor(total).toLocaleString()}`;

    const chart = document.getElementById('bar-chart');
    chart.innerHTML = '';
    const sorted = [...PRODUCTS].sort((a,b) => b.sold - a.sold).slice(0, 5);
    const maxVal = Math.max(...sorted.map(s => s.sold)) || 1;

    sorted.forEach(p => {
        const h = (p.sold / maxVal) * 100;
        chart.innerHTML += `
            <div class="flex flex-col items-center flex-1">
                <div class="bar w-full" data-label="${p.sold}" style="height: ${h}px"></div>
                <span class="text-[8px] font-black text-slate-400 mt-2 truncate w-full text-center">${p.name.split(' ')[0]}</span>
            </div>
        `;
    });
}

function toggleHistory() {
    const m = document.getElementById('history-modal');
    m.classList.toggle('hidden');
    if(!m.classList.contains('hidden')) {
        updateDashboard();
        document.getElementById('history-content').innerHTML = historyData.map(t => `
            <div class="bg-slate-50 p-4 rounded-2xl md:rounded-3xl border border-slate-200">
                <div class="flex justify-between items-center mb-1">
                    <span class="text-[9px] font-black text-indigo-500 uppercase">${t.id}</span>
                    <span class="text-[9px] font-bold text-slate-400">${t.time}</span>
                </div>
                <p class="text-[10px] font-black text-slate-700 truncate mb-2">${t.items.map(i => i.name).join(', ')}</p>
                <div class="flex justify-between items-center">
                    <span class="text-[8px] bg-white px-2 py-0.5 rounded-full font-black text-slate-400 border">${t.method}</span>
                    <span class="font-black text-slate-800 text-xs">Rp ${Math.floor(t.total).toLocaleString()}</span>
                </div>
            </div>
        `).join('') || '<p class="text-center col-span-2 py-10 text-slate-300 italic text-xs">Belum ada data</p>';
    }
}

function restock(id) {
    const p = PRODUCTS.find(x => x.id === id);
    const val = prompt(`Tambah stok untuk ${p.name}?`, "10");
    if (val && !isNaN(val)) {
        p.stock += parseInt(val);
        initCatalog();
    }
}

function playBeep() {
    try {
        const c = new (window.AudioContext || window.webkitAudioContext)();
        const o = c.createOscillator();
        const g = c.createGain();
        o.connect(g); g.connect(c.destination);
        o.frequency.value = 880; g.gain.value = 0.05;
        o.start(); o.stop(c.currentTime + 0.1);
    } catch(e){}
}

// INPUT MANUAL
document.getElementById('manual-input').addEventListener('keypress', (e) => {
    if(e.key === 'Enter') { addToCart(e.target.value); e.target.value = ''; }
});

// CLOCK
setInterval(() => { 
    document.getElementById('clock').innerText = new Date().toLocaleTimeString('id-ID'); 
}, 1000);

// INITIALIZE
initCatalog();
startScanner();