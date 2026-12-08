const btnModalEarnings = document.querySelector('#btnModalEarnings');

function openEditEarningModal(earning, refreshTable) {
    if (!data.earnings.includes(earning)) return;

    const fog = document.createElement('div');
    fog.className = 'modal-fog';
    fog.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
            <button type="button" class="modal-close" aria-label="Fechar">&times;</button>
            <h2>Editar Ganho</h2>
            <form id="earning-edit-form" class="earnings-form">
                <div class="form-row">
                    <label for="edit-description-earning">Descrição</label>
                    <input type="text" id="edit-description-earning" required>
                </div>
                <div class="form-row">
                    <label for="edit-category-earning">Categoria</label>
                    <select id="edit-category-earning" required>
                        <option value="">Selecione</option>
                        <option value="salario">Salário</option>
                        <option value="transporte">Vale Transporte</option>
                        <option value="outros">Outros</option>
                    </select>
                </div>
                <div class="form-row">
                    <label for="edit-amount-earning">Valor (R$)</label>
                    <input type="number" id="edit-amount-earning" step="0.01" min="0" required>
                </div>
                <div class="form-row">
                    <label for="edit-date-earning">Data</label>
                    <input type="date" id="edit-date-earning" required>
                </div>
                <div class="form-actions">
                    <button type="submit">Salvar alterações</button>
                </div>
            </form>
        </div>
    `;

    document.body.appendChild(fog);
    requestAnimationFrame(() => fog.classList.add('show'));

    const form = fog.querySelector('#earning-edit-form');
    const descriptionInput = fog.querySelector('#edit-description-earning');
    const categorySelect = fog.querySelector('#edit-category-earning');
    const amountInput = fog.querySelector('#edit-amount-earning');
    const dateInput = fog.querySelector('#edit-date-earning');
    descriptionInput.value = earning.description || '';
    categorySelect.value = earning.category || '';
    amountInput.value = earning.amount;
    const earningDate = earning.createdAt || '';
    dateInput.value = /^\d{4}-\d{2}-\d{2}/.test(earningDate)
        ? earningDate.slice(0, 10)
        : (/^\d{2}\/\d{2}\/\d{4}$/.test(earningDate)
            ? earningDate.split('/').reverse().join('-')
            : '');

    function close() {
        fog.classList.remove('show');
        fog.removeEventListener('keydown', onKey);
        setTimeout(() => fog.remove(), 240);
    }

    function onKey(event) {
        if (event.key === 'Escape') close();
    }

    fog.querySelector('.modal-close').addEventListener('click', close);
    fog.addEventListener('click', event => {
        if (event.target === fog) close();
    });
    fog.addEventListener('keydown', onKey);

    form.addEventListener('submit', event => {
        event.preventDefault();

        const description = descriptionInput.value.trim();
        const category = categorySelect.value;
        const amount = parseFloat(amountInput.value);
        const dateValue = dateInput.value;

        if (!description || !category || Number.isNaN(amount) || amount <= 0 || !dateValue) return;

        earning.description = description;
        earning.category = category;
        earning.amount = amount;
        earning.createdAt = dateValue;
        earning.month = getMonthKey(dateValue);

        saveData();
        refreshUI();
        refreshTable();
        close();
    });

    descriptionInput.focus();
}

function renderEarnings() {
    if (document.querySelector('.modal-fog')) return;

    const fog = document.createElement('div');
    fog.className = 'modal-fog';
    fog.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
            <button class="modal-close" aria-label="Fechar">&times;</button>
            <h2>Ganhos Registrados</h2>
            <div class="table-wrapper">
                <table id="earnings-table">
                    <thead>
                        <tr>
                            <th>Descrição</th>
                            <th>Categoria</th>
                            <th>Valor</th>
                            <th>Data</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
            </div>
        </div>
    `;

    document.body.appendChild(fog);
    requestAnimationFrame(() => fog.classList.add('show'));

    const tbody = fog.querySelector('tbody');

    function fillEarningsTable() {
        const earnings = data.earnings.filter(e => (e.month || getMonthKey(e.createdAt)) === selectedMonth);
        tbody.innerHTML = '';
        if (earnings.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">Nenhum ganho cadastrado neste mês.</td>
                </tr>
            `;
            return;
        }

        earnings.forEach(earning => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${earning.description}</td>
                <td>${categoryEarningLabels[earning.category] || earning.category}</td>
                <td>${formatCurrency(earning.amount)}</td>
                <td>${formatDateOnly(earning.createdAt)}</td>
                <td>
                    <div class="actions-container">
                        <button type="button" class="action-button btnEditEarning" aria-label="Editar ganho"><span class="bi bi-pencil" style="color: #ffd000;"></span></button>
                        <button type="button" class="action-button btnDeleteEarning" aria-label="Excluir ganho"><span class="bi bi-trash" style="color: red;"></span></button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);

            row.querySelector('.btnEditEarning').addEventListener('click', () => {
                openEditEarningModal(earning, fillEarningsTable);
            });
            row.querySelector('.btnDeleteEarning').addEventListener('click', () => {
                removeEarning(earning, fillEarningsTable);
            });
        });
    }

    fillEarningsTable();

    function close() {
        fog.classList.remove('show');
        fog.removeEventListener('keydown', onKey);
        setTimeout(() => fog.remove(), 240);
    }

    function onKey(event) {
        if (event.key === 'Escape') close();
    }

    fog.querySelector('.modal-close').addEventListener('click', close);
    fog.addEventListener('click', event => {
        if (event.target === fog) close();
    });
    fog.addEventListener('keydown', onKey);
    fog.querySelector('.modal-close').focus();
}

if (btnModalEarnings) {
    btnModalEarnings.addEventListener('click', renderEarnings);
}
