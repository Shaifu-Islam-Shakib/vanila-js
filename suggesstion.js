class Suggestions {
  constructor() {
    this.context = null;
    this.libraryData = {};
    this.relevanceCache = new Map();
  }

  updateContext(context) {
    this.context = context;
    this.updateRelevanceScores();
  }

  updateLibraryData(libraryInfo) {
    this.libraryData = libraryInfo;
  }

  updateRelevanceScores() {
    if (!this.context) return;

    const { before, scope, language } = this.context;
    const partial = before.split(/[\s.(/]+/).pop().toLowerCase();

    // Calculate relevance based on multiple factors
    this.relevanceCache.clear();
    
    // Scope relevance (local variables/functions first)
    if (scope) {
      scope.variables?.forEach(varInfo => {
        const score = this.calculateRelevance(varInfo.name, partial, {
          type: 'local-variable',
          distance: this.getScopeDistance(scope)
        });
        this.relevanceCache.set(`var-${varInfo.name}`, score);
      });

      scope.functions?.forEach(func => {
        const score = this.calculateRelevance(func.name, partial, {
          type: 'local-function',
          distance: this.getScopeDistance(scope)
        });
        this.relevanceCache.set(`func-${func.name}`, score);
      });
    }

    // Language-specific relevance
    const languageGlobals = this.getLanguageGlobals(language);
    languageGlobals.forEach(item => {
      const score = this.calculateRelevance(item.name, partial, {
        type: 'global',
        frequency: item.frequency || 1
      });
      this.relevanceCache.set(`global-${item.name}`, score);
    });
  }

  calculateRelevance(itemName, partial, factors = {}) {
    let score = 0;
    const lowerItem = itemName.toLowerCase();
    const lowerPartial = partial.toLowerCase();

    // Exact match
    if (lowerItem === lowerPartial) {
      score += 100;
    }
    // Prefix match
    else if (lowerItem.startsWith(lowerPartial)) {
      score += 80;
      // Bonus for longer matches
      score += (lowerItem.length - lowerPartial.length) * 2;
    }
    // Contains match
    else if (lowerItem.includes(lowerPartial)) {
      score += 50;
    }
    // Fuzzy match (first letters)
    else if (this.fuzzyMatch(lowerItem, lowerPartial)) {
      score += 30;
    }

    // Type-based scoring
    switch (factors.type) {
      case 'local-variable':
      case 'local-function':
        score += 20 - (factors.distance || 0) * 5;
        break;
      case 'global':
        score += 10 + (factors.frequency || 0) * 5;
        break;
      case 'library':
        score += 15;
        break;
      case 'property':
        score += 25;
        break;
    }

    // Context-based scoring
    if (this.context) {
      if (this.context.isObjectAccess && factors.type === 'property') {
        score += 30;
      }
      if (this.context.isFunctionCall && factors.type === 'function') {
        score += 25;
      }
    }

    return Math.max(score, 0);
  }

  fuzzyMatch(str1, str2) {
    // Simple fuzzy matching - check if first letters match
    const letters1 = str1.replace(/[^a-zA-Z]/g, '');
    const letters2 = str2.replace(/[^a-zA-Z]/g, '');
    
    if (letters1.length < letters2.length) return false;
    
    for (let i = 0; i < letters2.length; i++) {
      if (letters1[i] !== letters2[i]) {
        return false;
      }
    }
    return true;
  }

  getScopeDistance(scope) {
    // Calculate how nested the scope is (closer scopes more relevant)
    return scope.depth || 0;
  }

  getLanguageGlobals(language) {
    const globals = {
      javascript: [
        { name: 'console', frequency: 10 },
        { name: 'document', frequency: 8 },
        { name: 'window', frequency: 7 },
        { name: 'fetch', frequency: 6 },
        { name: 'setTimeout', frequency: 5 }
      ],
      python: [
        { name: 'print', frequency: 10 },
        { name: 'len', frequency: 8 },
        { name: 'range', frequency: 7 },
        { name: 'str', frequency: 6 },
        { name: 'list', frequency: 5 }
      ],
      html: [
        { name: 'div', frequency: 10 },
        { name: 'span', frequency: 8 },
        { name: 'class', frequency: 9 },
        { name: 'id', frequency: 8 },
        { name: 'style', frequency: 7 }
      ]
    };

    return globals[language] || [];
  }

  getSmartCompletions(context) {
    const completions = [];
    const partial = context.before.split(/[\s.(/]+/).pop();

    if (!partial || partial.length < 2) return completions;

    // Context-aware completions
    switch (context.language) {
      case 'javascript':
        completions.push(...this.getJSCompletions(context, partial));
        break;
      case 'python':
        completions.push(...this.getPythonCompletions(context, partial));
        break;
      case 'html':
        completions.push(...this.getHTMLCompletions(context, partial));
        break;
    }

    // Sort by relevance
    return completions.sort((a, b) => (b.relevance || 0) - (a.relevance || 0));
  }

  getJSCompletions(context, partial) {
    const completions = [];

    // Common JS patterns
    const jsPatterns = {
      console: [
        { text: 'console.log', snippet: 'console.log(${1:message})', relevance: 95 },
        { text: 'console.error', snippet: 'console.error(${1:error})', relevance: 85 },
        { text: 'console.warn', snippet: 'console.warn(${1:warning})', relevance: 80 }
      ],
      object: [
        { text: 'length', snippet: 'length', relevance: 90 },
        { text: 'toString', snippet: 'toString()', relevance: 85 },
        { text: 'valueOf', snippet: 'valueOf()', relevance: 80 }
      ],
      array: [
        { text: 'push', snippet: 'push(${1:item})', relevance: 90 },
        { text: 'pop', snippet: 'pop()', relevance: 85 },
        { text: 'map', snippet: 'map(${1:callback})', relevance: 90 },
        { text: 'filter', snippet: 'filter(${1:callback})', relevance: 85 },
        { text: 'forEach', snippet: 'forEach(${1:callback})', relevance: 80 }
      ],
      string: [
        { text: 'length', snippet: 'length', relevance: 90 },
        { text: 'toUpperCase', snippet: 'toUpperCase()', relevance: 85 },
        { text: 'toLowerCase', snippet: 'toLowerCase()', relevance: 85 },
        { text: 'trim', snippet: 'trim()', relevance: 80 },
        { text: 'split', snippet: 'split(${1:separator})', relevance: 80 }
      ]
    };

    // Determine context type
    if (partial.startsWith('con')) {
      completions.push(...jsPatterns.console);
    }

    if (context.isObjectAccess) {
      const objName = context.before.split('.').slice(-2)[0];
      if (objName === 'Array' || objName === 'array') {
        completions.push(...jsPatterns.array);
      } else if (objName === 'String' || objName === 'string') {
        completions.push(...jsPatterns.string);
      } else {
        completions.push(...jsPatterns.object);
      }
    }

    // Import completions
    if (context.isImport) {
      const importCompletions = [
        { text: 'react', snippet: "import React from 'react'", relevance: 90 },
        { text: 'lodash', snippet: "import _ from 'lodash'", relevance: 85 },
        { text: 'express', snippet: "import express from 'express'", relevance: 80 },
        { text: 'axios', snippet: "import axios from 'axios'", relevance: 80 }
      ];
      
      if (partial.startsWith('re')) {
        completions.push(...importCompletions.filter(c => c.text.startsWith('re')));
      }
    }

    return completions.filter(c => c.text.toLowerCase().startsWith(partial.toLowerCase()));
  }

  getPythonCompletions(context, partial) {
    const completions = [];

    const pythonPatterns = {
      data: [
        { text: 'list', snippet: 'list(${1:iterable})', relevance: 90 },
        { text: 'dict', snippet: 'dict(${1:**kwargs})', relevance: 85 },
        { text: 'set', snippet: 'set(${1:iterable})', relevance: 80 },
        { text: 'tuple', snippet: 'tuple(${1:iterable})', relevance: 80 }
      ],
      file: [
        { text: 'open', snippet: 'open(${1:filename}, ${2:mode})', relevance: 90 },
        { text: 'read', snippet: 'read(${1:size})', relevance: 85 },
        { text: 'write', snippet: 'write(${1:data})', relevance: 85 },
        { text: 'close', snippet: 'close()', relevance: 80 }
      ],
      numpy: [
        { text: 'array', snippet: 'np.array(${1:data})', relevance: 90 },
        { text: 'zeros', snippet: 'np.zeros(${1:shape})', relevance: 85 },
        { text: 'ones', snippet: 'np.ones(${1:shape})', relevance: 80 },
        { text: 'arange', snippet: 'np.arange(${1:start}, ${2:stop})', relevance: 80 }
      ]
    };

    if (partial.startsWith('li')) {
      completions.push(...pythonPatterns.data);
    }

    if (context.isImport && partial.startsWith('np')) {
      completions.push(
        { text: 'numpy', snippet: "import numpy as np", relevance: 95 }
      );
    }

    if (context.scope?.imports?.some(imp => imp.module.includes('numpy'))) {
      completions.push(...pythonPatterns.numpy);
    }

    return completions.filter(c => c.text.toLowerCase().startsWith(partial.toLowerCase()));
  }

  getHTMLCompletions(context, partial) {
    const completions = [];

    const htmlElements = [
      { text: 'div', snippet: '<div${1: class="${2:}"}>$0</div>', relevance: 95 },
      { text: 'span', snippet: '<span${1: class="${2:}"}>$0</span>', relevance: 90 },
      { text: 'p', snippet: '<p${1: class="${2:}"}>$0</p>', relevance: 85 },
      { text: 'h1', snippet: '<h1${1: class="${2:}"}>$0</h1>', relevance: 85 },
      { text: 'button', snippet: '<button${1: class="${2:}"}>$0</button>', relevance: 80 },
      { text: 'input', snippet: '<input${1: type="${2:text}"} ${3:name="${4:}"}>', relevance: 80 },
      { text: 'img', snippet: '<img${1: src="${2:}"} ${3:alt="${4:}"}>', relevance: 80 }
    ];

    const htmlAttributes = [
      { text: 'class', snippet: 'class="${1:}"', relevance: 95 },
      { text: 'id', snippet: 'id="${1:}"', relevance: 90 },
      { text: 'style', snippet: 'style="${1:}"', relevance: 85 },
      { text: 'type', snippet: 'type="${1:text}"', relevance: 80 },
      { text: 'name', snippet: 'name="${1:}"', relevance: 80 },
      { text: 'value', snippet: 'value="${1:}"', relevance: 80 },
      { text: 'href', snippet: 'href="${1:}"', relevance: 85 },
      { text: 'src', snippet: 'src="${1:}"', relevance: 85 },
      { text: 'alt', snippet: 'alt="${1:}"', relevance: 80 }
    ];

    if (context.after.startsWith('<')) {
      // Suggest elements
      completions.push(...htmlElements.filter(el => 
        el.text.startsWith(partial.toLowerCase())
      ));
    } else if (context.before.includes('<') && !context.before.includes('>')) {
      // Suggest attributes
      completions.push(...htmlAttributes.filter(attr => 
        attr.text.startsWith(partial.toLowerCase())
      ));
    }

    return completions;
  }

  generateImportSuggestion(moduleName, language = 'javascript') {
    const templates = {
      javascript: {
        es6: `import ${moduleName} from '${moduleName}';`,
        default: `import '${moduleName}';`
      },
      python: {
        standard: `import ${moduleName}`,
        alias: `import ${moduleName} as ${moduleName[0]}`
      }
    };

    const template = templates[language];
    if (!template) return `import ${moduleName}`;

    return template.standard || template.es6;
  }

  // Method to provide documentation for selected items
  getDocumentation(item) {
    const docs = {
      'console.log': {
        description: 'Logs a message to the console',
        signature: 'console.log(...args: any[]): void',
        example: "console.log('Hello, World!');"
      },
      'React.useState': {
        description: 'React hook for managing state',
        signature: 'useState<T>(initialState: T): [T, Dispatch<SetStateAction<T>>]',
        example: "const [count, setCount] = useState(0);"
      },
      'fetch': {
        description: 'Makes a network request',
        signature: 'fetch(input: RequestInfo, init?: RequestInit): Promise<Response>',
        example: "fetch('/api/data').then(res => res.json());"
      },
      'print': {
        description: 'Prints output to console',
        signature: 'print(*objects, sep=\' \', end=\'\n\', file=sys.stdout, flush=False)',
        example: "print('Hello, World!')"
      },
      'numpy.array': {
        description: 'Create a NumPy array',
        signature: 'numpy.array(object, dtype=None, copy=True, order=\'K\', subok=False, ndmin=0)',
        example: "arr = np.array([1, 2, 3])"
      }
    };

    return docs[item.text] || {
      description: `Suggestion: ${item.text}`,
      signature: item.text,
      example: item.snippet || item.text
    };
  }
}

module.exports = Suggestions;


//cache 
const fs = require('fs');

class Cache {
  constructor() {
    this.cacheDir = '/data/data/com.foxdebug.acode/files/intellisense-cache';
    this.fileCache = new Map();
    this.importCache = new Map();
    this.libraryCache = new Map();
    this.lastUpdate = 0;
  }

  async initialize(projectRoot) {
    try {
      // Create cache directory
      await fs.mkdir(this.cacheDir, { recursive: true });
      
      // Load existing cache
      await this.loadCache();
      
      // Scan project for initial cache
      await this.scanProject(projectRoot);
      
      console.log('IntelliSense cache initialized');
    } catch (error) {
      console.error('Cache initialization error:', error);
    }
  }

  async loadCache() {
    try {
      // Load file cache
      const fileCachePath = `${this.cacheDir}/files.json`;
      if (await fs.access(fileCachePath)) {
        const data = await fs.readFile(fileCachePath, 'utf8');
        this.fileCache = new Map(JSON.parse(data));
      }
      
      // Load import cache
      const importCachePath = `${this.cacheDir}/imports.json`;
      if (await fs.access(importCachePath)) {
        const data = await fs.readFile(importCachePath, 'utf8');
        this.importCache = new Map(JSON.parse(data));
      }
      
      // Load library cache
      const libraryCachePath = `${this.cacheDir}/libraries.json`;
      if (await fs.access(libraryCachePath)) {
        const data = await fs.readFile(libraryCachePath, 'utf8');
        this.libraryCache = new Map(JSON.parse(data));
      }
      
    } catch (error) {
      console.error('Error loading cache:', error);
    }
  }

  async saveCache() {
    try {
      // Save file cache
      await fs.writeFile(
        `${this.cacheDir}/files.json`,
        JSON.stringify(Array.from(this.fileCache.entries()), null, 2)
      );
      
      // Save import cache
      await fs.writeFile(
        `${this.cacheDir}/imports.json`,
        JSON.stringify(Array.from(this.importCache.entries()), null, 2)
      );
      
      // Save library cache
      await fs.writeFile(
        `${this.cacheDir}/libraries.json`,
        JSON.stringify(Array.from(this.libraryCache.entries()), null, 2)
      );
      
      this.lastUpdate = Date.now();
    } catch (error) {
      console.error('Error saving cache:', error);
    }
  }

  async scanProject(projectRoot) {
    const fileExtensions = ['.js', '.jsx', '.ts', '.tsx', '.py', '.html', '.css'];
    
    try {
      const files = await this.scanDirectoryRecursive(projectRoot, fileExtensions);
      
      // Cache file information
      for (const file of files) {
        try {
          const content = await fs.readFile(file.path, 'utf8');
          const stats = await fs.stat(file.path);
          
          this.fileCache.set(file.path, {
            name: file.name,
            size: stats.size,
            modified: stats.mtime,
            contentHash: this.hashContent(content),
            exports: this.extractExports(content, file.extension)
          });
        } catch (error) {
          console.error(`Error caching ${file.path}:`, error);
        }
      }
      
      await this.saveCache();
    } catch (error) {
      console.error('Error scanning project:', error);
    }
  }

  scanDirectoryRecursive(dir, extensions, results = []) {
    // Recursive directory scanning
    // Implementation depends on Acode's filesystem API
    return results;
  }

  async updateFile(path, ast) {
    try {
      const content = await fs.readFile(path, 'utf8');
      const stats = await fs.stat(path);
      
      this.fileCache.set(path, {
        name: path.split('/').pop(),
        size: stats.size,
        modified: stats.mtime,
        contentHash: this.hashContent(content),
        ast: ast ? this.serializeAST(ast) : null,
        exports: this.extractExports(content, path.split('.').pop())
      });
      
      // Invalidate dependent caches
      await this.invalidateDependents(path);
      
      await this.saveCache();
    } catch (error) {
      console.error('Error updating file cache:', error);
    }
  }

  async updateImports(path, imports) {
    this.importCache.set(path, {
      imports,
      lastAnalyzed: Date.now()
    });
    
    await this.saveCache();
  }

  async getLibraryInfo() {
    // Check for package.json or requirements.txt
    const projectRoot = this.getProjectRoot();
    if (!projectRoot) return {};
    
    try {
      // JavaScript libraries
      const packagePath = `${projectRoot}/package.json`;
      let jsLibraries = {};
      
      if (await fs.access(packagePath)) {
        const packageData = JSON.parse(await fs.readFile(packagePath, 'utf8'));
        jsLibraries = packageData.dependencies || {};
      }
      
      // Python libraries
      const requirementsPath = `${projectRoot}/requirements.txt`;
      let pyLibraries = {};
      
      if (await fs.access(requirementsPath)) {
        const requirements = await fs.readFile(requirementsPath, 'utf8');
        pyLibraries = this.parseRequirements(requirements);
      }
      
      this.libraryCache.set('javascript', jsLibraries);
      this.libraryCache.set('python', pyLibraries);
      
      await this.saveCache();
      return { javascript: jsLibraries, python: pyLibraries };
      
    } catch (error) {
      console.error('Error getting library info:', error);
      return {};
    }
  }

  parseRequirements(content) {
    const libraries = {};
    const lines = content.split('\n');
    
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const match = trimmed.match(/^([^=<>]+)[=\s]/);
        if (match) {
          const name = match[1].replace(/-/g, '_').toLowerCase();
          libraries[name] = { version: trimmed.split('==')[1] || 'latest' };
        }
      }
    });
    
    return libraries;
  }

  extractExports(content, extension) {
    if (extension === 'js' || extension === 'jsx' || extension === 'ts' || extension === 'tsx') {
      // Extract module.exports, exports.*, named exports
      const exports = [];
      const patterns = [
        /module\.exports\s*=\s*({[^}]+})/,
        /exports\.(\w+)\s*=/g,
        /export\s+(?:function|const|let|var|class)\s+(\w+)/g,
        /export\s+default\s+(?:function|class)\s+(\w+)/
      ];
      
      patterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          if (match[1]) {
            exports.push(match[1]);
          }
        }
      });
      
      return exports;
    }
    
    if (extension === 'py') {
      // Extract Python imports/exports
      const exports = [];
      const patterns = [
        /from\s+\.+?\s+import\s+([\w,\s]+)/g,
        /__all__\s*=\s*\[([^\]]+)\]/,
        /def\s+(\w+)\s*\(/g,
        /class\s+(\w+)\s*(?:\(|\:)/g
      ];
      
      patterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(content)) !== null) {
          if (match[1]) {
            const names = match[1].split(',').map(n => n.trim()).filter(Boolean);
            exports.push(...names);
          }
        }
      });
      
      return [...new Set(exports)];
    }
    
    return [];
  }

  async invalidateDependents(filePath) {
    // Find and invalidate files that import this file
    for (const [path, data] of this.importCache.entries()) {
      const imports = data.imports || [];
      const hasDependency = imports.some(imp => 
        this.resolveImportPath(imp.source, path) === filePath
      );
      
      if (hasDependency) {
        // Mark for re-parsing
        this.fileCache.set(path, {
          ...this.fileCache.get(path),
          needsReparse: true,
          lastModified: Date.now()
        });
      }
    }
  }

  resolveImportPath(importSource, fromFile) {
    // Resolve relative imports
    if (importSource.startsWith('.')) {
      const fromDir = fromFile.substring(0, fromFile.lastIndexOf('/'));
      let resolved = importSource;
      
      if (importSource.startsWith('./')) {
        resolved = importSource.substring(2);
      } else if (importSource.startsWith('../')) {
        const parts = fromDir.split('/').slice(0, -1);
        const upLevels = importSource.match(/\.\.\//g)?.length || 0;
        resolved = parts.slice(0, -upLevels).join('/') + '/' + importSource.split('../').pop();
      }
      
      return fromDir + '/' + resolved;
    }
    
    return importSource; // Absolute or node_module import
  }

  getProjectRoot() {
    // Get current project root from Acode context
    return acode.project ? acode.project.path : null;
  }

  hashContent(content) {
    // Simple hash for content change detection
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  serializeAST(ast) {
    // Simple AST serialization for caching
    if (!ast) return null;
    
    return {
      type: ast.type,
      start: ast.start,
      end: ast.end,
      loc: ast.loc,
      // Add more properties as needed, avoiding circular references
    };
  }

  async getFileInfo(path) {
    return this.fileCache.get(path);
  }

  async getImportsForFile(path) {
    return this.importCache.get(path)?.imports || [];
  }

  clearCache() {
    this.fileCache.clear();
    this.importCache.clear();
    this.libraryCache.clear();
    this.lastUpdate = 0;
  }

  async isCacheValid(path) {
    const cached = this.fileCache.get(path);
    if (!cached) return false;
    
    try {
      const stats = await fs.stat(path);
      const currentHash = this.hashContent(await fs.readFile(path, 'utf8'));
      
      return cached.modified === stats.mtime &&
             cached.contentHash === currentHash &&
             !cached.needsReparse;
    } catch (error) {
      return false;
    }
  }
}

module.exports = Cache;
