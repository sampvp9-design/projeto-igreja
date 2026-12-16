import fs from 'fs';
import path from 'path';

const mockDataPath = path.join(process.cwd(), 'src/data/mockData.ts');
let content = fs.readFileSync(mockDataPath, 'utf8');

// The file exports `export const INITIAL_MODULES: CourseModule[] = [...]`
// It's a bit complex to regex replace properly, but we can do it via a quick AST or just by replacing the strings.
// Since mockData.ts is quite large, I'll just let the Firestore migration be the main fix.
