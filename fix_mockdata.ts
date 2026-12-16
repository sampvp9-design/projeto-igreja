import { INITIAL_MODULES } from './src/data/mockData';
import fs from 'fs';

const introModule = INITIAL_MODULES.find(m => m.title.toLowerCase().includes("introdução") && !m.title.toLowerCase().includes("teoria"));
const teoriaModule = INITIAL_MODULES.find(m => m.title.toLowerCase().includes("teoria musical"));
const cifraModule = INITIAL_MODULES.find(m => m.title.toLowerCase().includes("cifra"));

let updatedModules = INITIAL_MODULES.filter(m => m.id !== introModule?.id && m.id !== teoriaModule?.id && m.id !== cifraModule?.id);

const tecladoCourse = updatedModules.find(m => m.id === "course_teclado");
if (tecladoCourse) {
  tecladoCourse.title = "Teclado do Zero";
  if (!tecladoCourse.subModules) {
    tecladoCourse.subModules = [];
  }
  
  if (introModule) {
    tecladoCourse.subModules.push({
      id: "sub_mod_intro",
      title: introModule.title,
      description: introModule.description || "",
      order: tecladoCourse.subModules.length + 1,
      lessons: introModule.lessons || []
    });
  }
  
  if (teoriaModule) {
    tecladoCourse.subModules.push({
      id: "sub_mod_teoria",
      title: teoriaModule.title,
      description: teoriaModule.description || "",
      order: tecladoCourse.subModules.length + 1,
      lessons: teoriaModule.lessons || []
    });
  }

  if (cifraModule) {
    tecladoCourse.subModules.push({
      id: "sub_mod_cifra",
      title: cifraModule.title,
      description: cifraModule.description || "",
      order: tecladoCourse.subModules.length + 1,
      lessons: cifraModule.lessons || []
    });
  }
}

let fileContent = `import { CourseModule } from '../types';\n\nexport const INITIAL_MODULES: CourseModule[] = ${JSON.stringify(updatedModules, null, 2)};\n`;

// Also preserve the Pastor message
const mockDataText = fs.readFileSync('./src/data/mockData.ts', 'utf8');
const pastorMessageMatch = mockDataText.match(/export const INITIAL_PASTOR_MESSAGE = ".*?";/s);
if (pastorMessageMatch) {
  fileContent += '\n' + pastorMessageMatch[0] + '\n';
}

fs.writeFileSync('./src/data/mockData.ts', fileContent);
console.log("mockData.ts updated");
