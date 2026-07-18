const fs = require('fs/promises');
const path = require('path');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '..', 'data');
const storePath = path.join(dataDir, 'local-users.json');

async function ensureStore() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(storePath);
  } catch {
    await fs.writeFile(storePath, '[]', 'utf8');
  }
}

async function readUsers() {
  await ensureStore();
  const raw = await fs.readFile(storePath, 'utf8');
  return JSON.parse(raw || '[]');
}

async function writeUsers(users) {
  await ensureStore();
  await fs.writeFile(storePath, JSON.stringify(users, null, 2), 'utf8');
}

async function findUserByEmail(email) {
  const users = await readUsers();
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase()) || null;
}

async function findUserById(id) {
  const users = await readUsers();
  return users.find((user) => user._id === id) || null;
}

async function updateUserById(id, patch) {
  const users = await readUsers();
  const index = users.findIndex((user) => user._id === id);
  if (index === -1) return null;

  users[index] = {
    ...users[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await writeUsers(users);
  return users[index];
}

async function createUser({ name, email, password }) {
  const users = await readUsers();
  const existing = users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    const error = new Error('Email already exists');
    error.statusCode = 400;
    throw error;
  }

  const hashPW = await bcrypt.hash(password, 10);
  const user = {
    _id: `local_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    name,
    email,
    password: hashPW,
    assistantName: '',
    assistantImage: '',
    assistantConfigured: false,
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  users.push(user);
  await writeUsers(users);
  return user;
}

async function updateUser(email, patch) {
  const users = await readUsers();
  const index = users.findIndex((user) => user.email.toLowerCase() === email.toLowerCase());
  if (index === -1) return null;

  users[index] = {
    ...users[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await writeUsers(users);
  return users[index];
}

module.exports = {
  findUserByEmail,
  findUserById,
  createUser,
  updateUser,
  updateUserById,
};

