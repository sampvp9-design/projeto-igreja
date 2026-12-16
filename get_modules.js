import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, writeBatch, deleteDoc } from "firebase/firestore";
import fs from 'fs';

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig.firebaseConfig);
const db = getFirestore(app);

async function main() {
  const modulesCol = collection(db, "modules");
  const moduleSnapshot = await getDocs(modulesCol);
  const modules = moduleSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  console.log(JSON.stringify(modules, null, 2));
}

main().catch(console.error);
