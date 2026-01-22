// <reference path="../types/acode.d.ts" />

(function (global) {
  'use strict';

  class Completer {
    constructor() {
      this.triggerCharacters = ['.', '/', '"', "'", ' ', ':', '@', '('];
      this.maxSuggestions = 30; // Reduced for better performance
      this.cache = new Map();
      this.cacheTimeout = 30000; // 30 seconds
      this.lastRequestId = 0;
    }

    async getCompletions(editor, session, pos, prefix, indexer) {
      const requestId = ++this.lastRequestId;
      
      try {
        // Debounce rapid requests
        await this.delay(50);
        if (requestId !== this.lastRequestId) return [];

        const line = session.getLine(pos.row);
        const beforeCursor = line.substring(0, pos.column);
        const afterCursor = line.substring(pos.column);

        // Use cache if available
        const cacheKey = this.getCacheKey(editor, pos, prefix);
        const cached = this.getCachedCompletions(cacheKey);
        if (cached) return cached;

        let completions = [];

        // Determine context more precisely
        const context = this.determineContext(beforeCursor, afterCursor, prefix);
        
        switch (context.type) {
          case 'import':
            completions = await this.getImportCompletions(editor, pos, prefix, indexer, context);
            break;
          case 'property':
            completions = await this.getPropertyCompletions(editor, pos, prefix, indexer, context);
            break;
          case 'jsx':
            completions = await this.getJSXCompletions(editor, pos, prefix, indexer, context);
            break;
          case 'function':
            completions = await this.getFunctionCompletions(editor, pos, prefix, indexer, context);
            break;
          default:
            completions = await this.getSymbolCompletions(editor, pos, prefix, indexer, context);
        }

        // Filter and sort
        completions = this.filterAndSortCompletions(completions, prefix, context);
        
        // Cache the results
        this.cacheCompletions(cacheKey, completions);
        
        return completions;

      } catch (error) {
        console.error('Error in getCompletions:', error);
        return [];
      }
    }

    determineContext(beforeCursor, afterCursor, prefix) {
      // More precise context detection
      const text = beforeCursor + afterCursor;
      
      // Import context
      if (this.isImportContext(beforeCursor)) {
        return { type: 'import', subType: this.getImportSubType(beforeCursor) };
      }
      
      // Property/method context
      if (this.isPropertyContext(beforeCursor)) {
        return { 
          type: 'property', 
          objectName: this.extractObjectName(beforeCursor),
          isMethodCall: afterCursor.startsWith('(')
        };
      }
      
      // JSX context
      if (this.isJSXContext(beforeCursor, afterCursor)) {
        return { type: 'jsx', isAttribute: beforeCursor.endsWith(' ') };
      }
      
      // Function call context
      if (this.isFunctionCallContext(beforeCursor)) {
        return { type: 'function', hasArguments: afterCursor.includes(')') };
      }
      
      // Variable/declaration context
      if (this.isDeclarationContext(beforeCursor)) {
        return { type: 'declaration', keyword: this.getDeclarationKeyword(beforeCursor) };
      }
      
      return { type: 'general' };
    }

    isImportContext(textBeforeCursor) {
      const importPatterns = [
        /(?:import|export)\s+(?:\w+,\s*)?(?:\{\s*)?\w*\s*(?:\}|,|\s+from\s+)?\s*['"`]/,
        /require\s*\(\s*['"`]/,
        /from\s+['"`]/,
        /import\s*\(\s*['"`]/
      ];
      return importPatterns.some(pattern => pattern.test(textBeforeCursor));
    }

    getImportSubType(textBeforeCursor) {
      if (textBeforeCursor.includes('from')) return 'module';
      if (textBeforeCursor.includes('require')) return 'commonjs';
      if (textBeforeCursor.includes('import(')) return 'dynamic';
      return 'static';
    }

    isPropertyContext(textBeforeCursor) {
      // More accurate property detection
      const patterns = [
        /[\w$\)\]\)]\.\w*$/, // obj.property
        /\.\w*$/, // just dot
        /\[['"`]?\w*$/, // obj["property
      ];
      return patterns.some(pattern => pattern.test(textBeforeCursor));
    }

    isJSXContext(beforeCursor, afterCursor) {
      return /<[\w-]*$/.test(beforeCursor) || 
             (beforeCursor.includes('<') && /\s*\w*$/.test(beforeCursor));
    }

    isFunctionCallContext(textBeforeCursor) {
      return /\b(?:[a-zA-Z_$][\w$]*\.)*[a-zA-Z_$][\w$]*\([^)]*$/.test(textBeforeCursor);
    }

    isDeclarationContext(textBeforeCursor) {
      return /\b(?:const|let|var|function|class|interface|type)\s+\w*$/.test(textBeforeCursor);
    }

    getDeclarationKeyword(textBeforeCursor) {
      const match = textBeforeCursor.match(/\b(const|let|var|function|class|interface|type)\s+\w*$/);
      return match ? match[1] : null;
    }

    async getImportCompletions(editor, pos, prefix, indexer, context) {
      const suggestions = [];
      const cacheKey = `import-${prefix}-${context.subType}`;

      try {
        // Use Promise.all for parallel execution
        const [fsCompletions, libCompletions, importSymbols] = await Promise.all([
          indexer.getFileSystemCompletions(prefix),
          indexer.getLibraryCompletions(prefix),
          this.getImportedFileSymbols(editor, pos, prefix, indexer)
        ]);

        suggestions.push(...fsCompletions, ...libCompletions, ...importSymbols);

        // Add index.js/ts completion for directories
        if (prefix && !prefix.includes('.')) {
          const indexFiles = await this.getIndexFileCompletions(prefix, indexer);
          suggestions.push(...indexFiles);
        }

      } catch (error) {
        console.error('Error getting import completions:', error);
      }

      return suggestions;
    }

    async getIndexFileCompletions(prefix, indexer) {
      try {
        // Check if prefix is a directory that has index.js/index.ts
        const indexFiles = ['index.js', 'index.ts', 'index.jsx', 'index.tsx'];
        const suggestions = [];

        for (const file of indexFiles) {
          const fullPath = `${prefix}/${file}`;
          // This would need integration with your file system API
          // const exists = await indexer.fileExists(fullPath);
          // if (exists) {
            suggestions.push({
              name: `${prefix}/`,
              value: `${prefix}/`,
              type: 'directory',
              caption: `${prefix}/ (index)`,
              meta: 'Auto-import',
              score: 1000
            });
            break; // Only suggest once
          // }
        }

        return suggestions;
      } catch (error) {
        return [];
      }
    }

    async getPropertyCompletions(editor, pos, prefix, indexer, context) {
      const suggestions = [];

      try {
        const objectName = context.objectName;
        if (!objectName) return suggestions;

        // Get the object type and available properties
        const [objectInfo, staticProperties] = await Promise.all([
          indexer.getObjectInfo(objectName),
          this.getStaticProperties(objectName, prefix)
        ]);

        if (objectInfo && objectInfo.properties) {
          suggestions.push(...objectInfo.properties.map(prop => ({
            ...prop,
            score: this.calculateRelevanceScore(prop, prefix, context)
          })));
        }

        // Add static properties for common objects
        suggestions.push(...staticProperties);

        // Add prototype methods for known types
        const prototypeMethods = await this.getPrototypeMethods(objectName, prefix, indexer);
        suggestions.push(...prototypeMethods);

      } catch (error) {
        console.error('Error getting property completions:', error);
      }

      return suggestions;
    }

    async getStaticProperties(objectName, prefix) {
      // Common JavaScript built-in properties
      const builtins = {
        'console': ['log', 'warn', 'error', 'info', 'debug', 'table', 'time', 'timeEnd'],
        'Math': ['PI', 'E', 'sqrt', 'abs', 'floor', 'ceil', 'round', 'random', 'max', 'min'],
        'JSON': ['parse', 'stringify'],
        'Object': ['keys', 'values', 'entries', 'assign', 'create'],
        'Array': ['from', 'isArray'],
        'String': ['fromCharCode']
      };

      const properties = [];
      if (builtins[objectName]) {
        builtins[objectName].forEach(prop => {
          if (prop.startsWith(prefix)) {
            properties.push({
              name: prop,
              value: prop,
              type: 'property',
              caption: prop,
              meta: `${objectName} static`,
              score: 900
            });
          }
        });
      }

      return properties;
    }

    async getJSXCompletions(editor, pos, prefix, indexer, context) {
      const suggestions = [];

      try {
        // Get available components from the project
        const components = await indexer.getJSXComponents(prefix);
        
        suggestions.push(...components.map(comp => ({
          ...comp,
          value: context.isAttribute ? `${comp.name}=` : comp.name,
          score: this.calculateRelevanceScore(comp, prefix, context)
        })));

        // Add HTML elements for JSX
        if (!prefix || prefix.charAt(0).toLowerCase() === prefix.charAt(0)) {
          const htmlElements = this.getHTMLElements(prefix);
          suggestions.push(...htmlElements);
        }

      } catch (error) {
        console.error('Error getting JSX completions:', error);
      }

      return suggestions;
    }

    getHTMLElements(prefix) {
      const elements = [
        'div', 'span', 'button', 'input', 'form', 'label', 'select', 'option',
        'textarea', 'img', 'a', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 'table', 'tr', 'td', 'th', 'header', 'footer',
        'section', 'article', 'nav', 'aside', 'main', 'canvas', 'svg'
      ];

      return elements
        .filter(el => el.startsWith(prefix))
        .map(el => ({
          name: el,
          value: el,
          type: 'element',
          caption: `<${el}>`,
          meta: 'HTML Element',
          score: 800
        }));
    }

    async getFunctionCompletions(editor, pos, prefix, indexer, context) {
      const suggestions = [];

      try {
        // Get functions that match the prefix
        const functions = await indexer.getFunctions(prefix);
        
        suggestions.push(...functions.map(fn => ({
          ...fn,
          value: context.hasArguments ? `${fn.name}()` : fn.name,
          score: this.calculateRelevanceScore(fn, prefix, context)
        })));

      } catch (error) {
        console.error('Error getting function completions:', error);
      }

      return suggestions;
    }

    async getSymbolCompletions(editor, pos, prefix, indexer, context) {
      const suggestions = [];

      try {
        // Execute all symbol queries in parallel
        const [localSymbols, globalSymbols, importSymbols, snippets] = await Promise.all([
          indexer.getLocalSymbols(prefix),
          indexer.getGlobalSymbols(prefix),
          this.getImportedFileSymbols(editor, pos, prefix, indexer),
          this.getCodeSnippets(prefix, context)
        ]);

        suggestions.push(...localSymbols, ...globalSymbols, ...importSymbols, ...snippets);

      } catch (error) {
        console.error('Error getting symbol completions:', error);
      }

      return suggestions;
    }

    async getCodeSnippets(prefix, context) {
      // Common code snippets
      const snippets = [
        { 
          name: 'for', 
          value: 'for (let i = 0; i < length; i++) {\n\t\n}', 
          type: 'snippet',
          caption: 'for loop',
          meta: 'Snippet'
        },
        { 
          name: 'foreach', 
          value: 'forEach(() => {\n\t\n})', 
          type: 'snippet',
          caption: 'forEach loop',
          meta: 'Snippet'
        },
        { 
          name: 'function', 
          value: 'function name(params) {\n\t\n}', 
          type: 'snippet',
          caption: 'function',
          meta: 'Snippet'
        },
        { 
          name: 'arrow', 
          value: '() => {\n\t\n}', 
          type: 'snippet',
          caption: 'arrow function',
          meta: 'Snippet'
        }
      ];

      return snippets
        .filter(snippet => snippet.name.startsWith(prefix))
        .map(snippet => ({
          ...snippet,
          score: 700
        }));
    }

    extractObjectName(text) {
      // Improved object name extraction
      const patterns = [
        /([\w$]+)(?:\.[\w$]*)*$/, // obj.prop
        /(\w+)\[['"`]?(\w*)$/, // obj["prop
        /\(([^)]+)\)\.(\w*)$/ // (expr).prop
      ];

      for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) return match[1] || '';
      }

      return '';
    }

    calculateRelevanceScore(item, prefix, context) {
      let score = 0;

      // Exact match bonus
      if (item.name === prefix) score += 1000;

      // Prefix match bonus
      if (item.name.startsWith(prefix)) score += 500;

      // Substring match
      if (item.name.includes(prefix)) score += 200;

      // Type-based scoring
      const typeScores = {
        'function': 300,
        'method': 280,
        'class': 260,
        'component': 250,
        'property': 240,
        'variable': 220,
        'import': 200,
        'file': 180,
        'directory': 160,
        'snippet': 150,
        'element': 140
      };

      score += typeScores[item.type] || 100;

      // Context-based scoring
      if (context.type === 'property' && item.type === 'method') score += 100;
      if (context.type === 'function' && item.type === 'function') score += 150;
      if (context.type === 'jsx' && item.type === 'component') score += 200;

      // Imported symbols bonus
      if (item.meta && item.meta.includes('from')) score += 50;

      // Recent usage bonus (would need integration with usage tracking)
      if (item.lastUsed) score += Math.min(100, item.lastUsed);

      return score;
    }

    filterAndSortCompletions(completions, prefix, context) {
      return completions
        .filter(item => {
          // Filter out duplicates
          return !completions.some(other => 
            other !== item && other.value === item.value && other.type === item.type
          );
        })
        .sort((a, b) => {
          // Primary sort by score
          if (b.score !== a.score) return b.score - a.score;
          
          // Secondary sort by prefix match quality
          const aStarts = a.name.startsWith(prefix);
          const bStarts = b.name.startsWith(prefix);
          if (aStarts && !bStarts) return -1;
          if (!aStarts && bStarts) return 1;
          
          // Tertiary sort by name length (prefer shorter names)
          return a.name.length - b.name.length;
        })
        .slice(0, this.maxSuggestions);
    }

    // Cache management
    getCacheKey(editor, pos, prefix) {
      const file = editor.session.getDocument().uri;
      return `${file}:${pos.row}:${pos.column}:${prefix}`;
    }

    getCachedCompletions(key) {
      const cached = this.cache.get(key);
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.completions;
      }
      if (cached) {
        this.cache.delete(key); // Remove expired cache
      }
      return null;
    }

    cacheCompletions(key, completions) {
      this.cache.set(key, {
        completions,
        timestamp: Date.now()
      });

      // Clean up old cache entries
      if (this.cache.size > 100) {
        const oldestKey = Array.from(this.cache.entries())
          .reduce((oldest, [key, value]) => 
            value.timestamp < oldest.timestamp ? { key, ...value } : oldest
          ).key;
        this.cache.delete(oldestKey);
      }
    }

    // Utility methods
    delay(ms) {
      return new Promise(resolve => setTimeout(resolve, ms));
    }

    dispose() {
      this.cache.clear();
      this.lastRequestId = 0;
    }
  }

  // Export for Acode
  if (typeof global.acode !== 'undefined') {
    global.acode.define('completer', Completer);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Completer;
  } else {
    global.Completer = Completer;
  }

})(window);