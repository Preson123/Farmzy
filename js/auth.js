/* ==========================================================================
   Farmzy — Shared Authentication & Role-Based Session Management
   Note: Frontend demonstration using LocalStorage only (not production security).
   ========================================================================== */

(function (global) {
  'use strict';

  const RS = global.Farmzy;

  function getUsers() {
    return RS.readStorage(RS.STORAGE_KEYS.USERS, []);
  }

  function saveUsers(users) {
    RS.writeStorage(RS.STORAGE_KEYS.USERS, users);
  }

  function getCurrentUser() {
    return RS.readStorage(RS.STORAGE_KEYS.CURRENT_USER, null);
  }

  function setCurrentUser(user) {
    RS.writeStorage(RS.STORAGE_KEYS.CURRENT_USER, user);
    RS.updateNavUserAndBadges();
    document.dispatchEvent(new CustomEvent('rs:auth-changed', { detail: user }));
  }

  function login(email, password, expectedRole) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const pass = String(password || '');

    if (!cleanEmail || !pass) {
      return { ok: false, error: 'Please enter both email and password.' };
    }

    const users = getUsers();
    const match = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === pass
    );

    if (!match) {
      return { ok: false, error: 'Invalid email or password. Check the demo credentials below.' };
    }

    if (expectedRole && match.role !== expectedRole) {
      if (expectedRole === 'farmer') {
        return {
          ok: false,
          error: 'This account is registered as a Customer. Please sign in to the Customer Shop or use a Farmer account.'
        };
      }
      return {
        ok: false,
        error: 'This account is registered as a Farmer. Please sign in to the Farmer Portal or use a Customer account.'
      };
    }

    const sessionUser = { ...match };
    delete sessionUser.password;
    setCurrentUser(sessionUser);
    return { ok: true, user: sessionUser };
  }

  function register({ name, email, password, role, location, phone, farmName, businessName }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const pass = String(password || '');
    const users = getUsers();

    if (cleanName.length < 2 || !cleanEmail || pass.length < 4) {
      return { ok: false, error: 'Enter your full name, valid email, and a password (min 4 characters).' };
    }

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const cleanRole = role === 'farmer' ? 'farmer' : 'buyer';
    const prefix = cleanRole === 'farmer' ? 'farmer-' : 'buyer-';
    const newUser = {
      id: prefix + Date.now(),
      name: cleanName,
      email: cleanEmail,
      password: pass,
      role: cleanRole,
      location: (location || 'Karnataka, India').trim(),
      phone: (phone || '+91 98000 00000').trim(),
      farmName: cleanRole === 'farmer' ? (farmName || `${cleanName.split(' ')[0]}'s Farm`).trim() : undefined,
      businessName: cleanRole === 'buyer' ? (businessName || 'Household Buyer').trim() : undefined,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'
    };

    users.push(newUser);
    saveUsers(users);

    const sessionUser = { ...newUser };
    delete sessionUser.password;
    setCurrentUser(sessionUser);
    return { ok: true, user: sessionUser };
  }

  function updateProfile(updates) {
    const current = getCurrentUser();
    if (!current) return { ok: false, error: 'Not signed in.' };

    const users = getUsers();
    const idx = users.findIndex((u) => u.id === current.id);
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...updates };
      saveUsers(users);
    }

    const updatedSession = { ...current, ...updates };
    setCurrentUser(updatedSession);
    return { ok: true, user: updatedSession };
  }

  function logout() {
    localStorage.removeItem(RS.STORAGE_KEYS.CURRENT_USER);
    RS.updateNavUserAndBadges();
    document.dispatchEvent(new CustomEvent('rs:auth-changed', { detail: null }));
  }

  global.FarmzyAuth = {
    getUsers,
    getCurrentUser,
    login,
    register,
    updateProfile,
    logout
  };
})(window);
