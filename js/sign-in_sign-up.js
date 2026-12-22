const STORAGE_USERS_KEY = 'gamadiem_users';
const STORAGE_ACTIVE_USER_KEY = 'gamadiem_active_user';

let state = createEmptyState();
let verifiedRecoveryAccount = null;
let verifiedRecoveryEmail = null;

const ugmAlternatives = [
    { name: 'Kantin FMIPA UGM', desc: 'Area Sekip UGM', minPrice: 10000, maxPrice: 16000, mapQuery: '-7.7688,110.3802' },
    { name: 'Warung Makan Santai', desc: 'Kocoran UGM', minPrice: 12000, maxPrice: 18000, mapQuery: '-7.7625,110.3818' },
    { name: 'RM Padang Sabana 3', desc: 'Gang Swakarya UGM', minPrice: 10000, maxPrice: 15000, mapQuery: '-7.7642,110.3782' },
    { name: 'Warung Makan Lestari', desc: 'Jalan Agro UGM', minPrice: 11000, maxPrice: 16000, mapQuery: '-7.7686,110.3812' }
];

window.addEventListener('DOMContentLoaded', () => {
    try {
        if (localStorage.getItem('gamadiem_isLoggedIn') === 'true') {
            window.location.replace('dashboard.html');
            return;
        }
    } catch (error) {
        showAuthAlert('Could not read your session from this browser.');
        console.error('Could not read Gamadiem login status:', error);
    }

    document.getElementById('signInForm').addEventListener('submit', event => {
        event.preventDefault();
        handleSignIn();
    });
    document.getElementById('signUpForm').addEventListener('submit', event => {
        event.preventDefault();
        handleSignUp();
    });
    const forgotForm = document.getElementById('forgotPasswordForm');
    if (forgotForm) {
        forgotForm.addEventListener('submit', event => {
            event.preventDefault();
            handleForgotPassword();
        });
    }
    document.getElementById('expenseForm').addEventListener('submit', event => {
        event.preventDefault();
        handleAddExpense();
    });
});

function createEmptyState() {
    return {
        user: null,
        email: null,
        password: null,
        allowance: 0,
        savingsTarget: 0,
        daysLeft: 30,
        netBalance: 0,
        dailyLimit: 0,
        piggyBank: 0,
        expenses: []
    };
}

function formatRupiah(input) {
    const digits = input.value.replace(/\D/g, '');
    input.value = digits ? Number(digits).toLocaleString('id-ID') : '';
}

function cleanNumber(value) {
    return Number(String(value || '').replace(/\D/g, '')) || 0;
}

function formatCurrency(value) {
    return `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
}

function accountExpensesToHistory(expenses) {
    if (!Array.isArray(expenses)) return [];
    return expenses.reduce((history, expense) => {
        if (!expense || typeof expense !== 'object') return history;
        const name = typeof expense.name === 'string' ? expense.name : expense.title;
        const amount = Number(expense.amount);
        if (typeof name !== 'string' || !name.trim() || !Number.isSafeInteger(amount) || amount <= 0) {
            return history;
        }

        let purchasedAt = new Date();
        const storedTimestamp = expense.createdAt || expense.timestamp || expense.date;
        if (typeof storedTimestamp === 'string') {
            const parsedDate = new Date(storedTimestamp);
            if (!Number.isNaN(parsedDate.getTime())) purchasedAt = parsedDate;
        }

        const date = typeof expense.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(expense.date)
            ? expense.date
            : GamadiemFinance.localDateKey(purchasedAt);
        history.push({
            id: expense.id || `${Date.now()}-${history.length}`,
            name: name.trim(),
            amount,
            category: expense.category || 'Other',
            notes: expense.notes || expense.note || '',
            date,
            createdAt: purchasedAt.toISOString()
        });
        return history;
    }, []);
}

function readUsers() {
    let storedUsers;
    try {
        storedUsers = localStorage.getItem(STORAGE_USERS_KEY);
    } catch (error) {
        showAuthAlert('Browser storage cannot be accessed.');
        console.error('Could not access Gamadiem storage:', error);
        return null;
    }
    if (!storedUsers) return {};

    try {
        const users = JSON.parse(storedUsers);
        if (!users || typeof users !== 'object' || Array.isArray(users)) {
            throw new TypeError('Stored account data format is invalid.');
        }
        return users;
    } catch (error) {
        showAuthAlert('Stored account data is corrupted and could not be read. No data was deleted.');
        console.error('Could not parse Gamadiem account data:', error);
        return null;
    }
}

function resetRecoveryFormState() {
    verifiedRecoveryAccount = null;
    verifiedRecoveryEmail = null;
    const forgotForm = document.getElementById('forgotPasswordForm');
    if (!forgotForm) return;
    forgotForm.reset();
    const emailInput = document.getElementById('recoveryEmail');
    const nickInput = document.getElementById('recoveryNickname');
    const resetStep = document.getElementById('recoveryResetStep');
    const newPassInput = document.getElementById('recoveryNewPassword');
    const confirmPassInput = document.getElementById('recoveryConfirmPassword');
    const submitBtn = document.getElementById('recoverySubmitBtn');

    if (emailInput) emailInput.readOnly = false;
    if (nickInput) nickInput.readOnly = false;
    if (resetStep) resetStep.classList.add('hidden');
    if (newPassInput) {
        newPassInput.required = false;
        newPassInput.type = 'password';
    }
    if (confirmPassInput) {
        confirmPassInput.required = false;
        confirmPassInput.type = 'password';
    }
    forgotForm.querySelectorAll('.eye-icon').forEach(btn => {
        btn.classList.remove('is-visible');
        btn.setAttribute('aria-label', 'Show password');
    });
    if (submitBtn) submitBtn.textContent = 'Verify Account';
}

function switchAuthMode(mode) {
    const isSignUp = mode === 'signup';
    const isForgot = mode === 'forgot';
    const forgotForm = document.getElementById('forgotPasswordForm');

    resetRecoveryFormState();
    document.querySelector('.auth-stage').classList.toggle('signup-mode', isSignUp);
    document.getElementById('signInForm').classList.toggle('hidden', isSignUp || isForgot);
    document.getElementById('signUpForm').classList.toggle('hidden', !isSignUp);
    if (forgotForm) forgotForm.classList.toggle('hidden', !isForgot);

    document.getElementById('tabBtnSignIn').classList.toggle('active', !isSignUp);
    document.getElementById('tabBtnSignUp').classList.toggle('active', isSignUp);
    document.getElementById('authTitleText').textContent = isSignUp
        ? 'Sign Up'
        : (isForgot ? 'Reset Password' : 'Login');
    document.querySelector('.welcome-copy').textContent = isSignUp
        ? 'Start Saving!'
        : (isForgot ? 'Account Recovery' : 'Welcome Back!');
    document.getElementById('authAlertBox').classList.add('hidden');
}

function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);
    const showing = input.type === 'password';
    input.type = showing ? 'text' : 'password';
    button.classList.toggle('is-visible', showing);
    button.setAttribute('aria-label', showing ? 'Hide password' : 'Show password');
}

function showAuthAlert(message, isSuccess) {
    const alertBox = document.getElementById('authAlertBox');
    alertBox.textContent = message;
    alertBox.classList.remove('hidden', 'alert-success');
    if (isSuccess) alertBox.classList.add('alert-success');
}

// shortcut: client-side email+nickname recovery for local prototype; upgrade to Firebase Auth reset emails for production.
async function handleForgotPassword() {
    const emailInput = document.getElementById('recoveryEmail');
    const nickInput = document.getElementById('recoveryNickname');
    const resetStep = document.getElementById('recoveryResetStep');
    const newPassInput = document.getElementById('recoveryNewPassword');
    const confirmPassInput = document.getElementById('recoveryConfirmPassword');
    const submitBtn = document.getElementById('recoverySubmitBtn');

    if (!verifiedRecoveryAccount || !verifiedRecoveryEmail) {
        const email = emailInput.value.trim().toLowerCase();
        const nickname = nickInput.value.trim();
        if (!email || !nickname) {
            showAuthAlert('Please enter your registered username/email and nickname.');
            return;
        }

        const users = readUsers();
        if (!users) return;

        const normalizeList = typeof GamadiemFinance.normalizeRtdbList === 'function'
            ? GamadiemFinance.normalizeRtdbList
            : (val => Array.isArray(val) ? val : []);

        let account = users[email];
        if (!account && typeof GamadiemFinance.fetchUserFromRtdb === 'function') {
            const remote = await GamadiemFinance.fetchUserFromRtdb(email);
            if (remote && remote.account && typeof remote.account === 'object') {
                const remoteHistory = remote.history !== undefined ? remote.history : remote.account.history;
                const remoteWishlist = remote.wishlist !== undefined ? remote.wishlist : remote.account.wishlist;
                account = Object.assign({}, remote.account, {
                    userSettings: remote.settings || remote.account.userSettings,
                    history: normalizeList(remoteHistory),
                    wishlist: normalizeList(remoteWishlist)
                });
            }
        }

        const storedNickname = account
            ? String(account.user || (account.userSettings && account.userSettings.name) || '').trim()
            : '';

        if (!account || !storedNickname || storedNickname.toLowerCase() !== nickname.toLowerCase()) {
            showAuthAlert('No account matched that username/email and nickname.');
            return;
        }

        verifiedRecoveryAccount = account;
        verifiedRecoveryEmail = email;
        emailInput.readOnly = true;
        nickInput.readOnly = true;
        resetStep.classList.remove('hidden');
        newPassInput.required = true;
        confirmPassInput.required = true;
        submitBtn.textContent = 'Set New Password';
        showAuthAlert('Account verified. Enter your new password below.', true);
        newPassInput.focus();
        return;
    }

    const newPassword = newPassInput.value;
    const confirmPassword = confirmPassInput.value;
    if (newPassword.length < 4) {
        showAuthAlert('New password must be at least 4 characters.');
        newPassInput.focus();
        return;
    }
    if (newPassword !== confirmPassword) {
        showAuthAlert('New password and confirmation do not match.');
        confirmPassInput.focus();
        return;
    }

    const users = readUsers();
    if (!users) return;

    const targetEmail = verifiedRecoveryEmail;
    const updatedAccount = Object.assign({}, users[targetEmail] || verifiedRecoveryAccount, {
        password: newPassword
    });

    try {
        users[targetEmail] = updatedAccount;
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
    } catch (error) {
        showAuthAlert('Could not save your new password in this browser.');
        console.error('Could not save recovered password:', error);
        return;
    }

    if (typeof GamadiemFinance.syncRecoveredAccountToRtdb === 'function') {
        await Promise.race([
            GamadiemFinance.syncRecoveredAccountToRtdb(targetEmail, updatedAccount),
            new Promise(resolve => setTimeout(resolve, 1500))
        ]);
    }

    switchAuthMode('signin');
    document.getElementById('loginEmail').value = targetEmail;
    document.getElementById('loginPassword').value = '';
    showAuthAlert('Password updated successfully. Please sign in with your new password.', true);
    document.getElementById('loginPassword').focus();
}

async function handleSignUp() {
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const password = document.getElementById('regPassword').value;
    const allowance = cleanNumber(document.getElementById('regAllowance').value);
    const savings = cleanNumber(document.getElementById('regSavings').value);
    const days = Number(document.getElementById('regDays').value);
    const cycleStartEl = document.getElementById('regCycleStart');
    const cycleModeEl = document.getElementById('regCycleMode');
    const cycleStartDate = cycleStartEl && cycleStartEl.value
        ? cycleStartEl.value
        : GamadiemFinance.localDateKey(new Date());
    const cycleMode = cycleModeEl && cycleModeEl.value === 'monthly' ? 'monthly' : 'fixed';

    if (!name || !email || password.length < 4 || allowance <= 0 || savings < 0 || days < 1 || days > 60) {
        showAuthAlert('Please check your nickname, username/email, password (min. 4 characters), and budget settings.');
        return;
    }

    const users = readUsers();
    if (!users) return;
    if (users[email]) {
        showAuthAlert('That username or email is already registered. Please sign in.');
        return;
    }

    const userSettings = GamadiemFinance.normalizeSettings({
        name,
        totalAllowance: allowance,
        rentPrice: 0,
        electricity: 0,
        cycleDurationDays: days,
        cycleMode,
        savingTarget: savings,
        cycleStartDate,
        rolloverSavings: 0,
        lastSettledCycleStart: cycleStartDate
    });
    if (!userSettings) {
        showAuthAlert('Initial budget settings are invalid.');
        return;
    }

    state = {
        ...createEmptyState(),
        user: name,
        email,
        password,
        allowance,
        savingsTarget: savings,
        daysLeft: days,
        piggyBank: savings,
        expenses: [],
        userSettings,
        history: []
    };
    calculateLimits();

    try {
        users[email] = state;
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
        GamadiemFinance.initializeSession(email, userSettings, []);
    } catch (error) {
        showAuthAlert('Could not save account data in this browser.');
        console.error('Could not save Gamadiem account:', error);
        return;
    }

    if (typeof GamadiemFinance.syncAccountToRtdb === 'function') {
        await Promise.race([
            GamadiemFinance.syncAccountToRtdb(true),
            new Promise(resolve => setTimeout(resolve, 1500))
        ]);
    }

    window.location.assign('dashboard.html');
}

async function handleSignIn() {
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;
    const users = readUsers();
    if (!users) return;

    const normalizeList = typeof GamadiemFinance.normalizeRtdbList === 'function'
        ? GamadiemFinance.normalizeRtdbList
        : (val => Array.isArray(val) ? val : []);

    let account = users[email];
    if (!account && typeof GamadiemFinance.fetchUserFromRtdb === 'function') {
        const remote = await GamadiemFinance.fetchUserFromRtdb(email);
        if (remote && remote.account && typeof remote.account === 'object') {
            const remoteHistory = remote.history !== undefined ? remote.history : remote.account.history;
            const remoteWishlist = remote.wishlist !== undefined ? remote.wishlist : remote.account.wishlist;
            account = Object.assign({}, remote.account, {
                userSettings: remote.settings || remote.account.userSettings,
                history: normalizeList(remoteHistory),
                wishlist: normalizeList(remoteWishlist)
            });
        }
    }

    if (!account) {
        showAuthAlert('Account not found. Please sign up first.');
        return;
    }
    if (account.password !== password) {
        showAuthAlert('Incorrect password. Please try again.');
        return;
    }

    const userSettings = GamadiemFinance.settingsFromAccount(account);
    if (!userSettings) {
        showAuthAlert('Account budget settings are invalid. Please check your allowance and savings target.');
        return;
    }
    const history = account.history !== undefined
        ? normalizeList(account.history)
        : accountExpensesToHistory(account.expenses);
    const wishlist = normalizeList(account.wishlist);

    state = { ...createEmptyState(), ...account, userSettings, history, wishlist };
    state.expenses = Array.isArray(account.expenses) ? account.expenses : [];
    try {
        users[email] = Object.assign({}, account, { userSettings, history, wishlist });
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
        localStorage.setItem('wishlist', JSON.stringify(wishlist));
        GamadiemFinance.initializeSession(email, userSettings, history);
    } catch (error) {
        showAuthAlert('Could not save your session in this browser.');
        console.error('Could not save Gamadiem session:', error);
        return;
    }
    window.location.assign('dashboard.html');
}

function calculateLimits() {
    const expenses = Array.isArray(state.expenses) ? state.expenses : [];
    const settings = state.userSettings || GamadiemFinance.normalizeSettings({
        name: state.user,
        totalAllowance: state.allowance,
        rentPrice: 0,
        electricity: 0,
        cycleDurationDays: state.daysLeft,
        savingTarget: state.savingsTarget
    });
    if (!settings) {
        state.netBalance = 0;
        state.dailyLimit = 0;
        state.piggyBank = 0;
        return;
    }

    const balances = GamadiemFinance.calculateBalances(settings, accountExpensesToHistory(expenses));
    state.userSettings = settings;
    state.netBalance = balances.spendableBalance;
    state.dailyLimit = balances.safeToSpendToday;
    state.piggyBank = balances.piggyBank;
    state.daysLeft = balances.remainingDays;
}

function handleAddExpense() {
    const titleInput = document.getElementById('expenseTitle');
    const amountInput = document.getElementById('expenseAmount');
    const categoryInput = document.querySelector('input[name="expenseCategory"]:checked');
    const title = titleInput.value.trim();
    const amount = cleanNumber(amountInput.value);
    const note = document.getElementById('expenseNote').value.trim();

    if (!title || amount <= 0 || !categoryInput) {
        alert('Please enter a valid item name, category, and expense amount.');
        return;
    }

    state.expenses.unshift({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        date: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
        title,
        amount,
        category: categoryInput.value,
        note
    });

    calculateLimits();
    if (!saveData()) return;
    renderDashboardUI();
    renderHistoryTable();
    document.getElementById('expenseForm').reset();
    alert(`Logged expense "${title}" (${formatCurrency(amount)}).`);
}

function renderApp() {
    document.getElementById('authView').classList.add('hidden');
    document.getElementById('appLayout').classList.remove('hidden');
    document.getElementById('displayUserName').textContent = state.user || 'Student';
    document.getElementById('userAvatar').textContent = (state.user || 'S').charAt(0).toUpperCase();
    document.getElementById('displayDaysLeft').textContent = `${state.daysLeft} Days`;
    renderDashboardUI();
    renderHistoryTable();
    renderRecommendations(ugmAlternatives);
}

function renderDashboardUI() {
    document.getElementById('netBalanceDisplay').textContent = formatCurrency(state.netBalance);
    document.getElementById('piggyBankDisplay').textContent = formatCurrency(state.piggyBank);
    document.getElementById('dailyLimitDisplay').textContent = `${formatCurrency(state.dailyLimit)} / day`;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function renderHistoryTable() {
    const tbody = document.getElementById('historyTableBody');
    if (state.expenses.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No expenses recorded yet.</td></tr>';
        return;
    }

    tbody.innerHTML = state.expenses.map(item => `
        <tr>
            <td>${escapeHTML(item.date)}</td>
            <td><strong>${escapeHTML(item.title)}</strong><br><small>${escapeHTML(item.note || '-')}</small></td>
            <td><span class="category-tag">${escapeHTML(item.category)}</span></td>
            <td class="expense-amount">${formatCurrency(item.amount)}</td>
            <td><button class="delete-expense" type="button" data-expense-id="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.title)}">Delete</button></td>
        </tr>
    `).join('');
}

function deleteExpense(id) {
    state.expenses = state.expenses.filter(item => String(item.id) !== String(id));
    calculateLimits();
    if (!saveData()) return;
    renderDashboardUI();
    renderHistoryTable();
}

function switchTab(tabId, button) {
    document.querySelectorAll('.tab-content').forEach(section => {
        const isActive = section.id === tabId;
        section.classList.toggle('active', isActive);
        section.classList.toggle('hidden', !isActive);
    });
    document.querySelectorAll('.nav-btn').forEach(navButton => navButton.classList.remove('active'));
    button.classList.add('active');
}

function handleFoodSearch() {
    const query = document.getElementById('searchFoodName').value.trim().toLowerCase();
    const maxPrice = cleanNumber(document.getElementById('searchMaxPrice').value);
    const filtered = ugmAlternatives.filter(item => {
        const matchesQuery = !query || `${item.name} ${item.desc}`.toLowerCase().includes(query);
        const matchesPrice = !maxPrice || item.minPrice <= maxPrice;
        return matchesQuery && matchesPrice;
    });

    renderRecommendations(filtered);
    if (filtered.length) focusMap(filtered[0].mapQuery);
}

function renderRecommendations(list) {
    const container = document.getElementById('recommendationsList');
    if (list.length === 0) {
        container.innerHTML = '<p class="empty-state">No food spots match your search criteria.</p>';
        return;
    }

    container.innerHTML = list.map((item, index) => `
        <button class="rec-item" type="button" data-rec-index="${index}">
            <span class="rec-title">${escapeHTML(item.name)}</span>
            <span class="rec-location">${escapeHTML(item.desc)}</span>
            <span class="rec-price">${formatCurrency(item.minPrice)} – ${formatCurrency(item.maxPrice)}</span>
        </button>
    `).join('');
    container.querySelectorAll('[data-rec-index]').forEach(button => {
        button.addEventListener('click', () => focusMap(list[Number(button.dataset.recIndex)].mapQuery));
    });
}

function focusMap(mapQuery) {
    const mapFrame = document.getElementById('mapFrame');
    mapFrame.src = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=17&ie=UTF8&iwloc=&output=embed`;
}

function saveData() {
    if (!state.email) {
        showAuthAlert('No active account found to save changes.');
        return false;
    }

    const users = readUsers();
    if (!users) return false;
    try {
        const history = accountExpensesToHistory(state.expenses);
        users[state.email] = Object.assign({}, state, {
            userSettings: state.userSettings,
            history: history
        });
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
        GamadiemFinance.saveSettings(state.userSettings);
        GamadiemFinance.saveHistory(history);
        return true;
    } catch (error) {
        alert('Could not save data. Please check your browser storage space.');
        console.error('Could not save Gamadiem data:', error);
        return false;
    }
}

function handleLogout() {
    if (!confirm('Log out of the current session? Your account data will remain saved on this device.')) return;
    try {
        localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
    } catch (error) {
        alert('Could not clear session from this browser.');
        console.error('Could not clear Gamadiem session:', error);
        return;
    }
    state = createEmptyState();
    document.getElementById('appLayout').classList.add('hidden');
    document.getElementById('authView').classList.remove('hidden');
    switchAuthMode('signin');
}

document.addEventListener('click', event => {
    const deleteButton = event.target.closest('[data-expense-id]');
    if (deleteButton) deleteExpense(deleteButton.dataset.expenseId);
});
// saveData() syncs through GamadiemFinance.saveSettings/saveHistory (forceWrite = true).
// No passive startup sync here: it could overwrite RTDB before the first pull.