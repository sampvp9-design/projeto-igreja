import fs from 'fs';
const modules = JSON.parse(fs.readFileSync('db_modules.json', 'utf8'));
modules.forEach(m => console.log(m.title));
