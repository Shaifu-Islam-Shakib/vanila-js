(function (global) {
  'use strict';

  class Parser {
    constructor() {
      this.syntaxPatterns = {
        function: /(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:function|\()|(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{)/g,
        variable: /(?:const|let|var)\s+(\w+)\s*=/g,
        import: /(?:import\s+(?:\{[^}]*\}|\*\s+as\s+(\w+)|\s*(\w+))\s+from\s+['"]([^'"]+)['"]|require\s*\(\s*['"]([^'"]+)['"]\s*\))/g,
        class: /class\s+(\w+)/g,
        method: /(\w+)\s*\([^)]*\)\s*\{/g,
        export: /(?:export\s+(?:default\s+)?(?:function\s+(\w+)|class\s+(\w+)|(?:const|let|var)\s+(\w+)))/g
      };
      
      this.symbolsDatabase = new Map();
      this.dependencies = new Map();
      this.fileContents = new Map();
    }

    // ========== CORE PARSING METHODS ==========

    parseCode(code, filePath) {
      console.log(`\n=== parseCode("${filePath}") ===`);
      console.log(`Code length: ${code.length} chars`);
      
      const symbols = [];

      if (!code || typeof code !== 'string') {
        console.log('❌ Invalid code input');
        return symbols;
      }

      // Store file content for reference
      this.fileContents.set(filePath, code);
      console.log(`📁 Stored file content for: ${filePath}`);

      try {
        // Clear previous symbols for this file
        this.removeFileSymbols(filePath);

        // Parse different syntax patterns
        for (const [type, pattern] of Object.entries(this.syntaxPatterns)) {
          let match;
          pattern.lastIndex = 0;
          while ((match = pattern.exec(code)) !== null) {
            
            const symbol = this.createSymbol(type, match, code, filePath);
            if (symbol) {
              symbols.push(symbol);
              this.storeSymbol(symbol);
              console.log(`  ✅ Found ${type}: ${symbol.name} at line ${symbol.line}`);
            }
          }
        }

        // Analyze dependencies
        this.analyzeDependencies(code, filePath);

        console.log(`📊 Total symbols found in ${filePath}: ${symbols.length}`);
        return symbols;

      } catch (error) {
        console.error('❌ Error parsing code:', error);
        return symbols;
      }
    }

    createSymbol(type, match, code, filePath) {
      const baseSymbol = {
        name: this.extractName(type, match),
        type: type,
        file: filePath,
        line: this.getLineNumber(code, match.index),
        scope: this.determineScope(code, match.index),
        description: '',
        signature: this.extractSignature(code, match.index),
        dependencies: []
      };

      switch (type) {
        case 'function':
          return { ...baseSymbol, description: `Function ${baseSymbol.name}` };
        case 'variable':
          return { ...baseSymbol, description: `Variable ${baseSymbol.name}` };
        case 'import':
          return { 
            ...baseSymbol, 
            description: `Imported from ${match[3] || match[4]}`,
            importPath: match[3] || match[4]
          };
        case 'class':
          return { ...baseSymbol, description: `Class ${baseSymbol.name}` };
        case 'method':
          return { ...baseSymbol, description: `Method ${baseSymbol.name}` };
        case 'export':
          return { ...baseSymbol, description: `Export ${baseSymbol.name}` };
        default:
          return null;
      }
    }

    extractName(type, match) {
      const name = (() => {
        switch (type) {
          case 'function': return match[1] || match[2] || match[3];
          case 'variable': return match[1];
          case 'import': return match[1] || match[2];
          case 'class': return match[1];
          case 'method': return match[1];
          case 'export': return match[1] || match[2] || match[3];
          default: return null;
        }
      })();
      
      console.log(`  🔍 extractName("${type}") -> "${name}"`);
      return name;
    }

    extractSignature(code, position) {
      const lineStart = code.lastIndexOf('\n', position) + 1;
      const lineEnd = code.indexOf('\n', position);
      const signature = code.substring(lineStart, lineEnd).trim();
      console.log(`  🔍 extractSignature(${position}) -> "${signature}"`);
      return signature;
    }

    determineScope(code, position) {
      const precedingCode = code.substring(0, position);
      const openBraces = (precedingCode.match(/{/g) || []).length;
      const closedBraces = (precedingCode.match(/}/g) || []).length;
      const scope = openBraces > closedBraces ? 'local' : 'global';
      
      console.log(`  🔍 determineScope(${position}) -> "${scope}" (braces: ${openBraces} open, ${closedBraces} closed)`);
      return scope;
    }

    storeSymbol(symbol) {
      const key = `${symbol.file}::${symbol.name}`;
      this.symbolsDatabase.set(key, symbol);
      console.log(`  💾 storeSymbol: ${key}`);
    }

    removeFileSymbols(filePath) {
      let count = 0;
      for (const [key, symbol] of this.symbolsDatabase.entries()) {
        if (symbol.file === filePath) {
          this.symbolsDatabase.delete(key);
          count++;
        }
      }
      this.dependencies.delete(filePath);
      console.log(`  🗑️ removeFileSymbols("${filePath}") -> removed ${count} symbols`);
    }

    analyzeDependencies(code, filePath) {
      console.log(`\n=== analyzeDependencies("${filePath}") ===`);
      const dependencies = new Set();
      
      const importPattern = /(?:from\s+['"]([^'"]+)['"]|require\s*\(\s*['"]([^'"]+)['"]\s*\))/g;
      let match;
      
      while ((match = importPattern.exec(code)) !== null) {
        const dependency = match[1] || match[2];
        if (dependency) {
          dependencies.add(dependency);
          console.log(`  📦 Found dependency: ${dependency}`);
        }
      }

      this.dependencies.set(filePath, Array.from(dependencies));
      console.log(`  📊 Total dependencies for ${filePath}: ${dependencies.size}`);
    }

    // ========== QUERY METHODS WITH DATA ==========

    findSymbol(name, filePath = null) {
      console.log(`\n=== findSymbol("${name}", ${filePath}) ===`);
      const results = [];
      
      for (const [key, symbol] of this.symbolsDatabase.entries()) {
        if (symbol.name === name && (!filePath || symbol.file === filePath)) {
          results.push(symbol);
          console.log(`  ✅ Found: ${symbol.type} "${symbol.name}" in ${symbol.file} at line ${symbol.line}`);
        }
      }
      
      console.log(`  📊 Total results: ${results.length}`);
      return results;
    }

    getFileSymbols(filePath) {
      console.log(`\n=== getFileSymbols("${filePath}") ===`);
      const symbols = [];
      
      for (const [key, symbol] of this.symbolsDatabase.entries()) {
        if (symbol.file === filePath) {
          symbols.push(symbol);
          console.log(`  📝 ${symbol.type} "${symbol.name}" at line ${symbol.line}`);
        }
      }
      
      symbols.sort((a, b) => a.line - b.line);
      console.log(`  📊 Total symbols in ${filePath}: ${symbols.length}`);
      return symbols;
    }

    getSymbolsByType(type) {
      console.log(`\n=== getSymbolsByType("${type}") ===`);
      const symbols = [];
      
      for (const [key, symbol] of this.symbolsDatabase.entries()) {
        if (symbol.type === type) {
          symbols.push(symbol);
          console.log(`  📝 ${symbol.name} in ${symbol.file} at line ${symbol.line}`);
        }
      }
      
      console.log(`  📊 Total ${type}s: ${symbols.length}`);
      return symbols;
    }

    getDependencies(filePath) {
      console.log(`\n=== getDependencies("${filePath}") ===`);
      const deps = this.dependencies.get(filePath) || [];
      
      deps.forEach(dep => console.log(`  📦 ${dep}`));
      console.log(`  📊 Total dependencies: ${deps.length}`);
      
      return deps;
    }

    getDependents(filePath) {
      console.log(`\n=== getDependents("${filePath}") ===`);
      const dependents = [];
      
      for (const [otherFile, deps] of this.dependencies.entries()) {
        if (deps.some(dep => dep.includes(filePath))) {
          dependents.push(otherFile);
          console.log(`  🔗 ${otherFile} depends on ${filePath}`);
        }
      }
      
      console.log(`  📊 Total dependents: ${dependents.length}`);
      return dependents;
    }

    // ========== STATISTICAL METHODS ==========

    getStatistics() {
      console.log(`\n=== getStatistics() ===`);
      const stats = {
        totalSymbols: this.symbolsDatabase.size,
        byType: {},
        byFile: {},
        totalFiles: new Set()
      };

      for (const [key, symbol] of this.symbolsDatabase.entries()) {
        // Count by type
        stats.byType[symbol.type] = (stats.byType[symbol.type] || 0) + 1;
        
        // Count by file
        stats.byFile[symbol.file] = (stats.byFile[symbol.file] || 0) + 1;
        
        // Track files
        stats.totalFiles.add(symbol.file);
      }

      stats.totalFiles = stats.totalFiles.size;

      // Log statistics
      console.log(`  📊 Total Symbols: ${stats.totalSymbols}`);
      console.log(`  📊 Total Files: ${stats.totalFiles}`);
      console.log('  📈 By Type:', stats.byType);
      console.log('  📈 By File:', stats.byFile);

      return stats;
    }

    // ========== SEARCH METHODS ==========

    searchSymbols(query) {
      console.log(`\n=== searchSymbols("${query}") ===`);
      const results = [];
      const lowerQuery = query.toLowerCase();
      
      for (const [key, symbol] of this.symbolsDatabase.entries()) {
        if (symbol.name.toLowerCase().includes(lowerQuery) ||
            symbol.description.toLowerCase().includes(lowerQuery) ||
            symbol.file.toLowerCase().includes(lowerQuery)) {
          results.push(symbol);
          console.log(`  🔍 Match: ${symbol.type} "${symbol.name}" in ${symbol.file}`);
        }
      }
      
      console.log(`  📊 Search results: ${results.length}`);
      return results;
    }

    // ========== DATA PERSISTENCE METHODS ==========

    exportData() {
      console.log(`\n=== exportData() ===`);
      const data = {
        symbols: Array.from(this.symbolsDatabase.values()),
        dependencies: Object.fromEntries(this.dependencies),
        statistics: this.getStatistics()
      };

      console.log(`  💾 Exporting ${data.symbols.length} symbols`);
      console.log(`  💾 Exporting dependencies for ${Object.keys(data.dependencies).length} files`);
      
      return data;
    }

    importData(data) {
      console.log(`\n=== importData() ===`);
      
      if (data.symbols) {
        this.symbolsDatabase.clear();
        data.symbols.forEach(symbol => {
          const key = `${symbol.file}::${symbol.name}`;
          this.symbolsDatabase.set(key, symbol);
          console.log(`  📥 Imported: ${symbol.type} "${symbol.name}" from ${symbol.file}`);
        });
      }
      
      if (data.dependencies) {
        this.dependencies.clear();
        Object.entries(data.dependencies).forEach(([file, deps]) => {
          this.dependencies.set(file, deps);
          console.log(`  📥 Imported ${deps.length} dependencies for ${file}`);
        });
      }

      console.log(`  📊 Import complete: ${this.symbolsDatabase.size} symbols loaded`);
    }

    // ========== CONTEXT ANALYSIS METHODS ==========

    getLineNumber(content, index) {
      if (!content || index >= content.length) return 1;
      const lineNumber = content.substring(0, index).split('\n').length;
      console.log(`  🔍 getLineNumber(${index}) -> line ${lineNumber}`);
      return lineNumber;
    }

    analyzeContext(code, position) {
      console.log(`\n=== analyzeContext(${position}) ===`);
      try {
        const lines = code.split('\n');
        let currentLine = 0;
        let currentPos = 0;

        for (let i = 0; i < lines.length; i++) {
          if (currentPos + lines[i].length >= position) {
            currentLine = i;
            break;
          }
          currentPos += lines[i].length + 1;
        }

        const lineText = lines[currentLine].substring(0, position - currentPos);
        const context = {
          line: currentLine + 1,
          text: lineText,
          isImport: this.isImportContext(lineText),
          isProperty: this.isPropertyContext(lineText),
          isFunctionCall: this.isFunctionCallContext(lineText),
          suggestions: this.generateSuggestions(lineText)
        };

        console.log(`  📍 Line ${context.line}: "${context.text}"`);
        console.log(`  🔧 Context Analysis:`);
        console.log(`     - isImport: ${context.isImport}`);
        console.log(`     - isProperty: ${context.isProperty}`);
        console.log(`     - isFunctionCall: ${context.isFunctionCall}`);
        console.log(`     - Suggestions: ${context.suggestions.join(', ')}`);

        return context;
      } catch (error) {
        console.error('❌ Error analyzing context:', error);
        return { 
          line: 1, 
          text: '', 
          isImport: false, 
          isProperty: false, 
          isFunctionCall: false,
          suggestions: []
        };
      }
    }

    generateSuggestions(lineText) {
      console.log(`  🔍 generateSuggestions("${lineText}")`);
      const suggestions = [];
      
      if (this.isImportContext(lineText)) {
        suggestions.push('import statement detected');
      }
      
      if (this.isPropertyContext(lineText)) {
        const parts = lineText.split('.');
        const objectName = parts[parts.length - 2];
        const symbols = this.findSymbol(objectName);
        
        symbols.forEach(symbol => {
          suggestions.push(`Property access on ${symbol.type} "${symbol.name}"`);
        });
      }
      
      if (this.isFunctionCallContext(lineText)) {
        suggestions.push('Function call detected - checking for available functions');
      }
      
      console.log(`  💡 Generated ${suggestions.length} suggestions`);
      return suggestions;
    }

    isImportContext(lineText) {
      const result = /(?:import|require|from)\s+['"]/.test(lineText);
      console.log(`  🔍 isImportContext("${lineText}") -> ${result}`);
      return result;
    }

    isPropertyContext(lineText) {
      const result = /[\w$\)\]]\.\w*$/.test(lineText);
      console.log(`  🔍 isPropertyContext("${lineText}") -> ${result}`);
      return result;
    }

    isFunctionCallContext(lineText) {
      const result = /\w+\([^)]*$/.test(lineText);
      console.log(`  🔍 isFunctionCallContext("${lineText}") -> ${result}`);
      return result;
    }

    // ========== UTILITY METHODS ==========

    clear() {
      console.log(`\n=== clear() ===`);
      const symbolCount = this.symbolsDatabase.size;
      const dependencyCount = this.dependencies.size;
      const fileCount = this.fileContents.size;
      
      this.symbolsDatabase.clear();
      this.dependencies.clear();
      this.fileContents.clear();
      
      console.log(`  🗑️ Cleared ${symbolCount} symbols, ${dependencyCount} dependency entries, ${fileCount} file contents`);
    }

    getDatabaseSize() {
      return {
        symbols: this.symbolsDatabase.size,
        dependencies: this.dependencies.size,
        fileContents: this.fileContents.size
      };
    }
  }

  // ========== DEMO DATA AND TEST METHODS ==========

  Parser.demo = function() {
    console.log('🚀 STARTING PARSER DEMO\n');
    
    const parser = new Parser();
    
    // Demo code samples
    const mathUtilsCode = `
// Math Utilities
const PI = 3.14159;

export function calculateArea(radius) {
  return PI * radius * radius;
}

function privateHelper() {
  return "internal use only";
}

export class Calculator {
  constructor() {
    this.history = [];
  }
  
  add(a, b) {
    const result = a + b;
    this.history.push(\`\${a} + \${b} = \${result}\`);
    return result;
  }
  

}

export default Calculator;
`;

    const appCode = `
import Calculator, { calculateArea } from './mathUtils.js';
import { format } from './formatter.js';

const appVersion = "1.0.0";

class App {
  constructor() {
    this.calc = new Calculator();
    this.init();
  }
  
  init() {
    console.log('App initialized');
    const area = calculateArea(5);
    console.log('Area:', area);
  }
  
  runCalculation() {
    const sum = this.calc.add(10, 20);
    const product = this.calc.multiply(5, 4);
    return { sum, product };
  }
}

export default App;
`;

    // Parse demo files
    console.log('📝 PARSING MATH UTILS FILE');
    const mathSymbols = parser.parseCode(mathUtilsCode, 'mathUtils.js');
    
   // console.log('\n📝 PARSING APP FILE');
   // const appSymbols = parser.parseCode(appCode, 'app.js');
    
    // Demonstrate all query methods
 /*   console.log('\n🔍 DEMONSTRATING QUERY METHODS');
    
    console.log('\n1. findSymbol("calculateArea")');
    parser.findSymbol('calculateArea');
    
    console.log('\n2. getFileSymbols("mathUtils.js")');
    parser.getFileSymbols('mathUtils.js');
    
    console.log('\n3. getSymbolsByType("function")');
    parser.getSymbolsByType('function');
    
    console.log('\n4. getSymbolsByType("class")');
    parser.getSymbolsByType('class');
    
    console.log('\n5. getDependencies("app.js")');
    parser.getDependencies('app.js');
    
    console.log('\n6. getDependents("mathUtils.js")');
    parser.getDependents('mathUtils.js');
    
    console.log('\n7. searchSymbols("calc")');
    parser.searchSymbols('calc');
    
    console.log('\n8. getStatistics()');
    const stats = parser.getStatistics();
    
    console.log('\n9. analyzeContext() examples');
    parser.analyzeContext(appCode, 50);
    parser.analyzeContext(appCode, 150);
    
    console.log('\n10. exportData()');
    const exportedData = parser.exportData();
    
    console.log('\n11. Creating new parser and importing data');
    const newParser = new Parser();
    newParser.importData(exportedData);
    
    console.log('\n12. Verify imported data');
    newParser.getStatistics();
    
    console.log('\n13. Clear parser');
    parser.clear();
    */
    console.log('\n✅ DEMO COMPLETED SUCCESSFULLY');
    
    return parser;
  };

  // Export for Acode
  if (typeof global.acode !== 'undefined') {
    global.acode.define('parser.js', Parser);
    console.log('📦 Parser registered with Acode');
  }

  // Auto-run demo in non-production environment
  if (typeof global !== 'undefined' && global.console && !global.process) {
    console.log('🔧 Parser loaded. Call Parser.demo() to see examples.');
  }
Parser.demo()

  return Parser;

})(global);


const mathUtilsCode = `
// Math Utilities
const PI = 3.14159;

export function calculateArea(radius) {
  return PI * radius * radius;
}

function privateHelper() {
  return "internal use only";
}

export class Calculator {
  constructor() {
    this.history = [];
  }
  
  add(a, b) {
    const result = a + b;
    this.history.push(\`\${a} + \${b} = \${result}\`);
    return result;
  }
  
  multiply(a, b) {
    return a * b;
  }
}

export default Calculator;
`;
