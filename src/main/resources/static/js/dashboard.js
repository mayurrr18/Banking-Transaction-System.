// ==========================================================================
// AETHER BANK - DASHBOARD & TRANSACTIONS CONTROLLER
// ==========================================================================

window.Dashboard = {
    // Current state within Dashboard
    hiddenBalances: new Set(),
    activeTab: 'overview',
    
    init() {
        this.setupEventListeners();
        this.loadAccounts();
        this.setCurrentDate();
    },

    setCurrentDate() {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', options);
    },

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const tab = item.getAttribute('data-tab');
                this.switchTab(tab);
            });
        });

        // Modals opening/closing
        const newAccountModal = document.getElementById('new-account-modal');
        const openModalBtns = [
            document.getElementById('btn-new-account'),
            document.getElementById('btn-create-first-account')
        ];
        
        openModalBtns.forEach(btn => {
            if(btn) {
                btn.addEventListener('click', () => {
                    newAccountModal.classList.add('active');
                });
            }
        });

        const closeModal = () => {
            newAccountModal.classList.remove('active');
            document.getElementById('new-account-form').reset();
        };

        document.getElementById('close-modal-btn').addEventListener('click', closeModal);
        document.getElementById('cancel-modal-btn').addEventListener('click', closeModal);

        // Account creation submit
        document.getElementById('new-account-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const accountType = document.getElementById('new-acc-type').value;
            const initialBalance = document.getElementById('new-acc-balance').value;

            try {
                const response = await fetch('/api/accounts/create', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ accountType, initialBalance })
                });

                const data = await response.json();
                if (response.ok) {
                    showToast(`Successfully opened a new ${accountType.toLowerCase()} account!`, 'success');
                    closeModal();
                    this.loadAccounts();
                } else {
                    showToast(data.error || 'Failed to open account', 'error');
                }
            } catch (err) {
                showToast('Failed to connect to the server', 'error');
            }
        });

        // Quick action buttons
        document.getElementById('action-deposit').addEventListener('click', () => this.showActionPanel('DEPOSIT'));
        document.getElementById('action-withdraw').addEventListener('click', () => this.showActionPanel('WITHDRAW'));
        document.getElementById('action-transfer').addEventListener('click', () => this.showActionPanel('TRANSFER'));
        
        document.getElementById('close-panel-btn').addEventListener('click', () => {
            document.getElementById('quick-action-panel').classList.add('hidden');
        });

        // Quick action form submit
        document.getElementById('quick-action-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            this.handleTransactionSubmit();
        });

        // Dropdown filter changes
        document.getElementById('history-acc-filter').addEventListener('change', (e) => {
            const accNum = e.target.value;
            this.loadTransactions(accNum, 'activity-container');
        });

        document.getElementById('statement-acc-filter').addEventListener('change', (e) => {
            const accNum = e.target.value;
            this.loadTransactions(accNum, 'statement-tbody');
        });
    },

    switchTab(tab) {
        this.activeTab = tab;
        
        // Update menu items active class
        document.querySelectorAll('.menu-item').forEach(item => {
            if (item.getAttribute('data-tab') === tab) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Update tab display
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        const activeTabEl = document.getElementById(`tab-${tab}`);
        if(activeTabEl) {
            activeTabEl.classList.add('active');
        }

        // If statement tab is opened, sync filters and load data
        if (tab === 'transactions') {
            const activeAcc = document.getElementById('history-acc-filter').value;
            const stmtSelect = document.getElementById('statement-acc-filter');
            stmtSelect.value = activeAcc;
            this.loadTransactions(activeAcc, 'statement-tbody');
        } else {
            const activeAcc = document.getElementById('statement-acc-filter').value;
            document.getElementById('history-acc-filter').value = activeAcc;
            this.loadTransactions(activeAcc, 'activity-container');
        }
    },

    async loadAccounts() {
        try {
            const response = await fetch('/api/accounts/my-accounts');
            if (response.ok) {
                const accounts = await response.json();
                AppState.accounts = accounts;
                
                // Update account count badge
                document.getElementById('account-count').textContent = `${accounts.length} Account${accounts.length === 1 ? '' : 's'}`;

                this.renderAccounts(accounts);
                this.updateFormDropdowns(accounts);
            }
        } catch (err) {
            console.error('Error fetching accounts:', err);
            showToast('Failed to load accounts', 'error');
        }
    },

    renderAccounts(accounts) {
        const container = document.getElementById('accounts-container');
        const placeholder = document.getElementById('no-accounts-placeholder');

        if (accounts.length === 0) {
            placeholder.classList.remove('hidden');
            // Hide dashboard grid elements that require accounts
            document.querySelector('.dashboard-grid').style.opacity = '0.5';
            document.querySelector('.dashboard-grid').style.pointerEvents = 'none';
            return;
        }

        placeholder.classList.add('hidden');
        document.querySelector('.dashboard-grid').style.opacity = '1';
        document.querySelector('.dashboard-grid').style.pointerEvents = 'all';

        // Clear existing account card items
        const cards = container.querySelectorAll('.bank-card');
        cards.forEach(c => c.remove());

        // Render each card
        accounts.forEach(acc => {
            const isHidden = this.hiddenBalances.has(acc.accountNumber);
            const cardEl = document.createElement('div');
            cardEl.className = `bank-card ${acc.accountType.toLowerCase()}`;
            
            // Format Account Number (XXXX XXXX XX 12)
            const formattedAcc = acc.accountNumber.replace(/(\d{4})(\d{4})(\d{2})/, '$1 $2 $3');
            const displayBalance = isHidden ? '••••••' : this.formatCurrency(acc.balance);
            const eyeIcon = isHidden ? 'fa-eye' : 'fa-eye-slash';

            cardEl.innerHTML = `
                <div class="bank-card-glass"></div>
                <div class="card-top">
                    <div>
                        <div class="card-chip"></div>
                    </div>
                    <span class="card-brand">${acc.accountType}</span>
                </div>
                <div class="card-middle">
                    <div class="card-number">
                        <span>${formattedAcc}</span>
                        <button class="copy-acc-btn" onclick="window.Dashboard.copyToClipboard('${acc.accountNumber}')" title="Copy Account Number">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                    </div>
                </div>
                <div class="card-bottom">
                    <div class="card-balance-wrapper">
                        <span class="card-label">Available Balance</span>
                        <div class="card-balance">
                            <span id="balance-${acc.accountNumber}">${displayBalance}</span>
                            <button class="toggle-balance-btn" onclick="window.Dashboard.toggleBalanceVisibility('${acc.accountNumber}')">
                                <i class="fa-regular ${eyeIcon}" id="eye-${acc.accountNumber}"></i>
                            </button>
                        </div>
                    </div>
                    <span class="card-holder">${AppState.user.fullName}</span>
                </div>
            `;
            container.appendChild(cardEl);
        });
    },

    updateFormDropdowns(accounts) {
        const sourceSelect = document.getElementById('form-source-acc');
        const targetSelect = document.getElementById('form-target-acc');
        const filterHistory = document.getElementById('history-acc-filter');
        const filterStatement = document.getElementById('statement-acc-filter');

        const activeHistoryVal = filterHistory.value;
        const activeStatementVal = filterStatement.value;

        // Clear existing options
        sourceSelect.innerHTML = '';
        targetSelect.innerHTML = '';
        filterHistory.innerHTML = '<option value="">Select Account</option>';
        filterStatement.innerHTML = '<option value="">Select Account</option>';

        accounts.forEach(acc => {
            const displayName = `${acc.accountType} (••${acc.accountNumber.substring(8)}) - ${this.formatCurrency(acc.balance)}`;
            
            // Populate Action Selects
            sourceSelect.add(new Option(displayName, acc.accountNumber));
            targetSelect.add(new Option(displayName, acc.accountNumber));
            
            // Populate Filters
            filterHistory.add(new Option(`${acc.accountType} (${acc.accountNumber})`, acc.accountNumber));
            filterStatement.add(new Option(`${acc.accountType} (${acc.accountNumber})`, acc.accountNumber));
        });

        // Restore values if possible
        if (accounts.some(a => a.accountNumber === activeHistoryVal)) {
            filterHistory.value = activeHistoryVal;
            filterStatement.value = activeHistoryVal;
        } else if (accounts.length > 0) {
            // Default to first account
            filterHistory.value = accounts[0].accountNumber;
            filterStatement.value = accounts[0].accountNumber;
            this.loadTransactions(accounts[0].accountNumber, 'activity-container');
            this.loadTransactions(accounts[0].accountNumber, 'statement-tbody');
        }
    },

    toggleBalanceVisibility(accNumber) {
        const balanceEl = document.getElementById(`balance-${accNumber}`);
        const eyeEl = document.getElementById(`eye-${accNumber}`);
        const acc = AppState.accounts.find(a => a.accountNumber === accNumber);
        
        if (!acc || !balanceEl || !eyeEl) return;

        if (this.hiddenBalances.has(accNumber)) {
            this.hiddenBalances.delete(accNumber);
            balanceEl.textContent = this.formatCurrency(acc.balance);
            eyeEl.className = 'fa-regular fa-eye-slash';
        } else {
            this.hiddenBalances.add(accNumber);
            balanceEl.textContent = '••••••';
            eyeEl.className = 'fa-regular fa-eye';
        }
    },

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('Account number copied to clipboard!', 'success');
        }).catch(err => {
            showToast('Failed to copy', 'error');
        });
    },

    showActionPanel(type) {
        const panel = document.getElementById('quick-action-panel');
        const title = document.getElementById('panel-title');
        const submitBtn = document.getElementById('panel-submit-btn');
        const groupSource = document.getElementById('group-source');
        const groupTarget = document.getElementById('group-target');
        
        const targetSelect = document.getElementById('form-target-acc');
        const targetInput = document.getElementById('form-target-acc-input');
        
        // Reset forms
        document.getElementById('quick-action-form').reset();
        document.getElementById('action-type').value = type;
        
        panel.classList.remove('hidden');
        
        if (type === 'DEPOSIT') {
            title.textContent = 'Deposit Funds';
            submitBtn.textContent = 'Complete Deposit';
            groupSource.classList.add('hidden');
            groupTarget.classList.remove('hidden');
            targetSelect.classList.remove('hidden');
            targetInput.classList.add('hidden');
            document.getElementById('target-label').textContent = 'Crediting Account';
        } 
        else if (type === 'WITHDRAW') {
            title.textContent = 'Withdraw Funds';
            submitBtn.textContent = 'Complete Withdrawal';
            groupSource.classList.remove('hidden');
            groupTarget.classList.add('hidden');
            document.getElementById('form-source-acc').focus();
        } 
        else if (type === 'TRANSFER') {
            title.textContent = 'Transfer Funds';
            submitBtn.textContent = 'Send Money';
            groupSource.classList.remove('hidden');
            groupTarget.classList.remove('hidden');
            targetSelect.classList.add('hidden');
            targetInput.classList.remove('hidden');
            targetInput.required = true;
            document.getElementById('target-label').textContent = 'Recipient Account Number';
            document.getElementById('form-source-acc').focus();
        }

        // Scroll to form on mobile view
        panel.scrollIntoView({ behavior: 'smooth' });
    },

    async handleTransactionSubmit() {
        const type = document.getElementById('action-type').value;
        const amount = document.getElementById('form-amount').value;
        const description = document.getElementById('form-desc').value;
        
        const sourceAcc = document.getElementById('form-source-acc').value;
        const targetAccSelect = document.getElementById('form-target-acc').value;
        const targetAccInput = document.getElementById('form-target-acc-input').value;

        let url = '';
        let bodyPayload = { amount, description };

        if (type === 'DEPOSIT') {
            url = '/api/transactions/deposit';
            bodyPayload.accountNumber = targetAccSelect;
        } else if (type === 'WITHDRAW') {
            url = '/api/transactions/withdraw';
            bodyPayload.accountNumber = sourceAcc;
        } else if (type === 'TRANSFER') {
            url = '/api/transactions/transfer';
            bodyPayload.sourceAccountNumber = sourceAcc;
            bodyPayload.targetAccountNumber = targetAccInput;
        }

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bodyPayload)
            });

            const data = await response.json();
            if (response.ok) {
                showToast('Transaction completed successfully!', 'success');
                
                // Hide panel & Reload accounts
                document.getElementById('quick-action-panel').classList.add('hidden');
                await this.loadAccounts();
                
                // Refresh transactions list
                const activeAcc = (type === 'DEPOSIT') ? targetAccSelect : sourceAcc;
                document.getElementById('history-acc-filter').value = activeAcc;
                document.getElementById('statement-acc-filter').value = activeAcc;
                this.loadTransactions(activeAcc, 'activity-container');
                this.loadTransactions(activeAcc, 'statement-tbody');
            } else {
                showToast(data.error || 'Transaction failed', 'error');
            }
        } catch (err) {
            showToast('Failed to contact server', 'error');
        }
    },

    async loadTransactions(accountNumber, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (!accountNumber) {
            if (containerId === 'activity-container') {
                container.innerHTML = `
                    <div class="empty-state">
                        <i class="fa-solid fa-list-check"></i>
                        <p>Select an account to view transactions</p>
                    </div>`;
            } else {
                container.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center">Please select an account to display transactions.</td>
                    </tr>`;
            }
            return;
        }

        try {
            const response = await fetch(`/api/transactions/history/${accountNumber}`);
            if (response.ok) {
                const transactions = await response.json();
                this.renderTransactions(transactions, accountNumber, containerId);
            } else {
                const data = await response.json();
                showToast(data.error || 'Failed to fetch transaction history', 'error');
            }
        } catch (err) {
            console.error('Error fetching transactions:', err);
        }
    },

    renderTransactions(transactions, activeAccNum, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (transactions.length === 0) {
            if (containerId === 'activity-container') {
                container.innerHTML = `
                    <div class="empty-state">
                        <i class="fa-solid fa-hourglass-empty"></i>
                        <p>No transactions recorded yet.</p>
                    </div>`;
            } else {
                container.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center">No transaction records found for this account.</td>
                    </tr>`;
            }
            return;
        }

        if (containerId === 'activity-container') {
            container.innerHTML = '';
            
            // Only show up to 6 transactions in overview panel
            transactions.slice(0, 6).forEach(tx => {
                const isIncoming = this.isIncomingTransaction(tx, activeAccNum);
                const badgeClass = isIncoming ? 'in' : 'out';
                const iconClass = isIncoming ? 'fa-arrow-down' : 'fa-arrow-up';
                const amountPrefix = isIncoming ? '+' : '-';
                const amountClass = isIncoming ? 'plus' : 'minus';
                
                const itemEl = document.createElement('div');
                itemEl.className = 'activity-item';
                itemEl.innerHTML = `
                    <div class="activity-left">
                        <div class="activity-badge ${badgeClass}">
                            <i class="fa-solid ${iconClass}"></i>
                        </div>
                        <div class="activity-title">
                            <h5>${this.formatTxTitle(tx, activeAccNum)}</h5>
                            <span>${this.formatDate(tx.timestamp)}</span>
                        </div>
                    </div>
                    <div class="activity-right">
                        <span class="activity-amount ${amountClass}">${amountPrefix}${this.formatCurrency(tx.amount)}</span>
                        <span class="activity-desc">${tx.description || 'No description'}</span>
                    </div>
                `;
                container.appendChild(itemEl);
            });
        } 
        else if (containerId === 'statement-tbody') {
            container.innerHTML = '';
            
            transactions.forEach(tx => {
                const isIncoming = this.isIncomingTransaction(tx, activeAccNum);
                const amountPrefix = isIncoming ? '+' : '-';
                const amountClass = isIncoming ? 'plus' : 'minus';
                const badgeClass = tx.transactionType.toLowerCase();

                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${this.formatDateFull(tx.timestamp)}</td>
                    <td class="text-mono">#TX-${String(tx.id).padStart(6, '0')}</td>
                    <td><span class="tx-type-badge ${badgeClass}">${tx.transactionType}</span></td>
                    <td>${this.formatTxDetails(tx, activeAccNum)}</td>
                    <td>${tx.description || '—'}</td>
                    <td class="amount-col ${amountClass} font-semibold">${amountPrefix}${this.formatCurrency(tx.amount)}</td>
                `;
                container.appendChild(row);
            });
        }
    },

    isIncomingTransaction(tx, activeAccNum) {
        if (tx.transactionType === 'DEPOSIT') return true;
        if (tx.transactionType === 'WITHDRAWAL') return false;
        
        // Transfer: incoming if active account is target
        if (tx.transactionType === 'TRANSFER') {
            return tx.targetAccount && tx.targetAccount.accountNumber === activeAccNum;
        }
        return false;
    },

    formatTxTitle(tx, activeAccNum) {
        if (tx.transactionType === 'DEPOSIT') return 'Deposit Credit';
        if (tx.transactionType === 'WITHDRAWAL') return 'ATM Cash Withdrawal';
        
        if (tx.transactionType === 'TRANSFER') {
            if (tx.targetAccount && tx.targetAccount.accountNumber === activeAccNum) {
                return `Transfer Received`;
            } else {
                return `Transfer Sent`;
            }
        }
        return 'Transaction';
    },

    formatTxDetails(tx, activeAccNum) {
        if (tx.transactionType === 'DEPOSIT') return 'Self Deposit';
        if (tx.transactionType === 'WITHDRAWAL') return 'Self Cashout';
        
        if (tx.transactionType === 'TRANSFER') {
            if (tx.targetAccount && tx.targetAccount.accountNumber === activeAccNum) {
                // Incoming transfer
                const srcNum = tx.sourceAccount ? tx.sourceAccount.accountNumber : 'Unknown';
                return `From Acct: ••${srcNum.substring(Math.max(0, srcNum.length - 4))}`;
            } else {
                // Outgoing transfer
                const tgtNum = tx.targetAccount ? tx.targetAccount.accountNumber : 'Unknown';
                return `To Acct: ••${tgtNum.substring(Math.max(0, tgtNum.length - 4))}`;
            }
        }
        return '—';
    },

    formatCurrency(val) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(val);
    },

    formatDate(timestampStr) {
        if(!timestampStr) return '—';
        const d = new Date(timestampStr);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    },

    formatDateFull(timestampStr) {
        if(!timestampStr) return '—';
        const d = new Date(timestampStr);
        return d.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
        });
    }
};
