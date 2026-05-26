const { spawn } = require('child_process');
const path = require('path');

function runJarvisCommand(command) {
  return new Promise((resolve, reject) => {
    const script = path.join(__dirname, '..', 'jarvis.py');
    const py = spawn('python', [script, command], { windowsHide: true });

    let out = '';
    let err = '';

    py.stdout.on('data', (data) => {
      out += data.toString();
    });

    py.stderr.on('data', (data) => {
      err += data.toString();
    });

    py.on('close', (code) => {
      if (code === 0) {
        resolve(out.trim());
      } else {
        reject(new Error(err || `python exited ${code}`));
      }
    });

    py.on('error', (e) => reject(e));
  });
}

module.exports = { runJarvisCommand };
