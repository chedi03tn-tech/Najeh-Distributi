import { Store } from './store.js';

// Init Store
Store.init();

// --- DOM Elements ---
const views = document.querySelectorAll('.view');
const navLinks = document.querySelectorAll('.nav-links li');
const pinInput = document.getElementById('pin-input');

// --- Auth Logic ---
const PIN_ADMIN = '1234';
const PIN_DRIVER = '5678';
let currentUser = null;

// Keypad
document.querySelectorAll('.key').forEach(btn => {
    btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'clear') {
            pinInput.value = '';
        } else if (action === 'enter') {
            checkPin();
        } else {
            if (pinInput.value.length < 4) {
                pinInput.value += btn.textContent;
            }
        }
        updatePinDots();
        checkPin();
    });
});

function updatePinDots() {
    const dots = document.querySelectorAll('.dot');
    const len = pinInput.value.length;
    dots.forEach((d, i) => {
        if (i < len) d.classList.add('filled');
        else d.classList.remove('filled');
    });
}

function checkPin() {
    if (pinInput.value.length === 4) {
        const pin = pinInput.value;
        if (pin === PIN_ADMIN) {
            login('Admin');
        } else if (pin === PIN_DRIVER) {
            login('Driver');
        } else {
            document.querySelector('.input-group').animate([
                { transform: 'translateX(0)' },
                { transform: 'translateX(-10px)' },
                { transform: 'translateX(10px)' },
                { transform: 'translateX(0)' }
            ], { duration: 300 });
            pinInput.value = '';
            updatePinDots();
        }
    }
}

function login(role) {
    currentUser = role;
    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('main-layout').classList.remove('hidden');
    document.getElementById('date-display').textContent = new Date().toLocaleDateString('fr-FR');
    updateDashboard();
}

document.getElementById('logout-btn').addEventListener('click', () => {
    window.location.reload();
});

// --- Navigation ---
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        const target = link.dataset.target;
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        views.forEach(v => v.classList.add('hidden'));
        views.forEach(v => v.classList.remove('active'));
        const targetView = document.getElementById(`${target}-view`);
        if (targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('active');
        }
        if (target === 'dashboard') updateDashboard();
        if (target === 'sales') renderSalesTable();
        if (target === 'clients') renderClientsTable();
        if (target === 'drivers') renderDriversTable();
    });
});

// --- Dashboard Logic ---
function updateDashboard() {
    const stats = Store.getStats();
    animateValue('stat-today-sales', stats.todaySales, true);
    animateValue('stat-month-sales', stats.monthSales, true);
    animateValue('stat-profit', stats.totalProfit, true);
    animateValue('stat-debt', stats.totalDebt, true);
}

function animateValue(id, value, isCurrency) {
    const el = document.getElementById(id);
    const start = 0;
    const end = value;
    const duration = 1000;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const currentVal = Math.floor(progress * (end - start) + start);
        el.textContent = isCurrency ? `${currentVal.toFixed(2)} DT` : currentVal;
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            el.textContent = isCurrency ? `${Number(value).toFixed(2)} DT` : value;
        }
    };
    window.requestAnimationFrame(step);
}

// 3D Tilt Effect
document.querySelectorAll('.stat-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const xPct = x / rect.width;
        const yPct = y / rect.height;
        const xRot = (0.5 - yPct) * 20;
        const yRot = (xPct - 0.5) * 20;
        card.style.transform = `perspective(1000px) rotateX(${xRot}deg) rotateY(${yRot}deg)`;
    });
    card.addEventListener('mouseleave', () => {
        card.style.transform = `perspective(1000px) rotateX(0) rotateY(0)`;
    });
});

// --- Modals & CRUD ---
const modalOverlay = document.getElementById('modal-overlay');
const modalContainer = document.getElementById('modal-container');

function openModal(content) {
    modalContainer.innerHTML = content;
    modalOverlay.classList.remove('hidden');
    document.getElementById('btn-cancel').addEventListener('click', () => {
        modalOverlay.classList.add('hidden');
    });
}

// Add Sale
document.getElementById('btn-add-sale').addEventListener('click', () => {
    const html = `
        <h2>Nouvelle Vente</h2>
        <form id="form-sale">
            <div class="form-group">
                <label>Date</label>
                <input type="date" id="sale-date" required value="${new Date().toISOString().split('T')[0]}">
            </div>
            <div class="form-group">
                <label>Client</label>
                <input type="text" id="sale-client" placeholder="Taper le nom du client" required>
            </div>
            <div class="form-group">
                <label>Chauffeur</label>
                <input type="text" id="sale-driver" placeholder="Taper le nom du chauffeur" required>
            </div>
            <div class="form-group">
                <label>Montant Total (DT)</label>
                <input type="number" id="sale-amount" step="0.01" required>
            </div>
            <div class="form-group">
                <label>Montant au Comptant (DT)</label>
                <input type="number" id="sale-cash-amount" step="0.01" value="0" min="0">
                <small style="opacity:0.7;">Le reste sera enregistré en crédit</small>
            </div>
            <div class="form-group">
                <label>Dépenses (DT)</label>
                <input type="number" id="sale-expenses" step="0.01" value="0">
            </div>
            <div style="display:flex; gap:10px; margin-top:20px;">
                <button type="submit" class="btn-primary" style="flex:1">Enregistrer</button>
                <button type="button" id="btn-cancel" class="btn-primary" style="flex:1; background:#444;">Annuler</button>
            </div>
        </form>
    `;
    openModal(html);
    document.getElementById('form-sale').addEventListener('submit', (e) => {
        e.preventDefault();
        const clientName = document.getElementById('sale-client').value.trim();
        const driverName = document.getElementById('sale-driver').value.trim();
        const totalAmount = Number(document.getElementById('sale-amount').value);
        const cashAmount = Number(document.getElementById('sale-cash-amount').value);
        const debtAmount = totalAmount - cashAmount;

        if (cashAmount < 0 || cashAmount > totalAmount) {
            alert('Le montant au comptant doit être entre 0 et le montant total');
            return;
        }

        let clientId = null;
        let driverId = null;
        const existingClient = Store.getClients().find(c => c.name.toLowerCase() === clientName.toLowerCase());
        if (existingClient) {
            clientId = existingClient.id;
        } else {
            const newClient = { name: clientName, phone: '', debt: 0 };
            Store.addClient(newClient);
            clientId = Store.getClients().find(c => c.name === clientName).id;
        }

        const existingDriver = Store.getDrivers().find(d => d.name.toLowerCase() === driverName.toLowerCase());
        if (existingDriver) {
            driverId = existingDriver.id;
        } else {
            const newDriver = { name: driverName, phone: '', score: 0 };
            Store.addDriver(newDriver);
            driverId = Store.getDrivers().find(d => d.name === driverName).id;
        }

        const sale = {
            date: document.getElementById('sale-date').value,
            clientId: clientId,
            driverId: driverId,
            amount: totalAmount,
            cashAmount: cashAmount,
            debtAmount: debtAmount,
            expenses: Number(document.getElementById('sale-expenses').value),
            type: debtAmount > 0 ? 'mixed' : 'cash'
        };

        Store.addSale(sale);
        modalOverlay.classList.add('hidden');
        renderSalesTable();
        updateDashboard();
    });
});

// Render Sales
function renderSalesTable() {
    const sales = Store.getSales();
    const clients = Store.getClients();
    const tbody = document.querySelector('#sales-table tbody');
    tbody.innerHTML = '';

    sales.forEach(s => {
        const client = clients.find(c => c.id === s.clientId) || { name: 'Inconnu' };
        const tr = document.createElement('tr');
        
        let statusText = 'Payé';
        let statusClass = 'cash';
        if (s.type === 'mixed') {
            statusText = `Mixte (${s.cashAmount.toFixed(2)} + ${s.debtAmount.toFixed(2)} DT)`;
            statusClass = 'mixed';
        } else if (s.debtAmount && s.debtAmount > 0) {
            statusText = `Crédit (${s.debtAmount.toFixed(2)} DT)`;
            statusClass = 'debt';
        }
        
        tr.innerHTML = `
            <td>#${s.id.toString().slice(-4)}</td>
            <td>${s.date}</td>
            <td>${client.name}</td>
            <td>${s.driverId ? 'S-' + s.driverId.toString().slice(-3) : '--'}</td>
            <td>${s.amount.toFixed(2)} DT</td>
            <td style="color:#4cc9f0">${s.profit.toFixed(2)} DT</td>
            <td><span class="status-chip ${statusClass}">${statusText}</span></td>
            <td><button class="btn-icon btn-delete-sale" data-id="${s.id}"><i class="fa-solid fa-trash"></i></button></td>
        `;
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-delete-sale').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const saleId = btn.dataset.id;
            if (confirm('Êtes-vous sûr de vouloir supprimer cette vente ?')) {
                Store.deleteSale(saleId);
                renderSalesTable();
                updateDashboard();
            }
        });
    });
}

// Add Client
document.getElementById('btn-add-client').addEventListener('click', () => {
    const html = `
        <h2>Nouveau Client</h2>
        <form id="form-client">
            <div class="form-group">
                <label>Nom</label>
                <input type="text" id="client-name" required placeholder="Nom du client">
            </div>
            <div class="form-group">
                <label>Téléphone</label>
                <input type="text" id="client-phone" required placeholder="Numéro de téléphone">
            </div>
            <div style="display:flex; gap:10px; margin-top:20px;">
                <button type="submit" class="btn-primary" style="flex:1">Enregistrer</button>
                <button type="button" id="btn-cancel" class="btn-primary" style="flex:1; background:#444;">Annuler</button>
            </div>
        </form>
    `;
    openModal(html);
    document.getElementById('form-client').addEventListener('submit', (e) => {
        e.preventDefault();
        Store.addClient({
            name: document.getElementById('client-name').value,
            phone: document.getElementById('client-phone').value
        });
        modalOverlay.classList.add('hidden');
        renderClientsTable();
    });
});

function renderClientsTable() {
    const clients = Store.getClients();
    const tbody = document.querySelector('#clients-table tbody');
    tbody.innerHTML = clients.map(c => `
        <tr>
            <td>${c.name}</td>
            <td>${c.phone}</td>
            <td style="color:#f72585">${(c.debt || 0).toFixed(2)} DT</td>
            <td>
                <button class="btn-icon delete-client-btn" data-id="${c.id}" title="Supprimer">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');

    document.querySelectorAll('.delete-client-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            if (confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) {
                Store.deleteClient(id);
                renderClientsTable();
                updateDashboard();
            }
        });
    });
}

// Add Driver
document.getElementById('btn-add-driver').addEventListener('click', () => {
    const html = `
        <h2>Nouveau Chauffeur</h2>
        <form id="form-driver">
            <div class="form-group">
                <label>Nom</label>
                <input type="text" id="driver-name" required placeholder="Nom du chauffeur">
            </div>
            <div class="form-group">
                <label>Téléphone</label>
                <input type="text" id="driver-phone" required placeholder="Numéro de téléphone">
            </div>
            <div style="display:flex; gap:10px; margin-top:20px;">
                <button type="submit" class="btn-primary" style="flex:1">Enregistrer</button>
                <button type="button" id="btn-cancel" class="btn-primary" style="flex:1; background:#444;">Annuler</button>
            </div>
        </form>
    `;
    openModal(html);
    document.getElementById('form-driver').addEventListener('submit', (e) => {
        e.preventDefault();
        Store.addDriver({
            name: document.getElementById('driver-name').value,
            phone: document.getElementById('driver-phone').value
        });
        modalOverlay.classList.add('hidden');
        renderDriversTable();
    });
});

function renderDriversTable() {
    const drivers = Store.getDrivers();
    const tbody = document.querySelector('#drivers-table tbody');
    if (tbody) {
        tbody.innerHTML = drivers.map(d => `
            <tr>
                <td>${d.name}</td>
                <td>${d.phone}</td>
                <td>${d.score || 0}</td>
            </tr>
        `).join('');
    }
}

// Export & Reset
const btnExport = document.getElementById('btn-export-csv');
if (btnExport) {
    btnExport.addEventListener('click', () => {
        const sales = Store.getSales();
        const clients = Store.getClients();
        let csv = 'ID,Date,Client,Montant,Profit,Type\n';
        sales.forEach(s => {
            const client = clients.find(c => c.id === s.clientId) || { name: 'Inconnu' };
            csv += `${s.id},${s.date},${client.name},${s.amount},${s.profit},${s.type}\n`;
        });
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `rapport_ventes_${Date.now()}.csv`;
        link.click();
    });
}

const btnReset = document.getElementById('btn-reset-data');
if (btnReset) {
    btnReset.addEventListener('click', () => {
        if (confirm('Êtes-vous sûr de vouloir supprimer TOUTES les données ? Cette action est irréversible.')) {
            localStorage.clear();
            location.reload();
        }
    });
}