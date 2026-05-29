const fs = require('fs');
const path = require('path');

async function saveInterview({ questions, answers, metadata }) {
  const dir = path.join(__dirname, '..', 'data', 'interviews');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const id = Date.now().toString();
  const file = path.join(dir, `${id}.json`);
  const payload = { id, createdAt: new Date().toISOString(), questions, answers, metadata };
  await fs.promises.writeFile(file, JSON.stringify(payload, null, 2), 'utf8');
  return id;
}

module.exports = { saveInterview };
