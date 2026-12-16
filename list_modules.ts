import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, writeBatch } from "firebase/firestore";
import fs from 'fs';

const configData = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(configData);
const db = getFirestore(app, configData.firestoreDatabaseId);

async function main() {
  const modulesCol = collection(db, "modules");
  const moduleSnapshot = await getDocs(modulesCol);
  let modules = moduleSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  
  fs.writeFileSync('db_modules.json', JSON.stringify(modules, null, 2));
  console.log("Modules written to db_modules.json");
  process.exit(0);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
