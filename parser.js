
(function (global) {
  class Parser {
    constructor() {
      this.fileContent = new Map()
      this.symbolDatabase = new Map()
      this.dependencies = new Map()
      this.syntaxPatterns = {
        function: /(?:function\s+(\w+)|(?:const|let|var)\s+(\w+)\s*=\s*(?:function|\()|(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{)/g,
        variable: /(?:const|let|var)\s+(\w+)\s*=/g,
        import: /(?:import\s+(?:\{[^}]*\}|\*\s+as\s+(\w+)|\s*(\w+))\s+from\s+['"]([^'"]+)['"]|require\s*\(\s*['"]([^'"]+)['"]\s*\))/g,
        class: /class\s+(\w+)/g,
        method: /(\w+)\s*\([^)]*\)\s*\{/g,
        export: /(?:export\s+(?:default\s+)?(?:function\s+(\w+)|class\s+(\w+)|(?:const|let|var)\s+(\w+)))/g
      };
    };

    parseCode(code, filePath) {
      const symbols = []
      if (!code || typeof code !== 'string') return symbols
      // store file content for reference 
      this.fileContent.set(filePath, code)
      try {
        //  remove previous symbol from this file 
        this.removeFilesSymbol(filePath)
        // parse different syntax pattern 
        for (let [type, pattern] of Object.entries(this.syntaxPatterns)) {
          let match;
          pattern.lastIndex = 0;
          while ((match = pattern.exec(code)) !== null) {
            const symbol = this.createSymbol(type, match, code, filePath)
            if (symbol) {
              symbols.push(symbol);
              this.storeSymbol(symbol)
            }
          }
        }
        // Analyze dependencies
        this.analyzeDependencie(code, filePath)

      } catch (err) {
        console.log(err.message);

      }
      console.log(symbols);
      return symbols
    }
    /* Remove Symbol from files*/
    removeFilesSymbol(filePath) {
      for (const [key, symbol] of this.symbolDatabase.entries()) {
        if (symbol.file == filePath) {
          this.symbolDatabase.delete(key)
        }
      }
      this.dependencies.delete(filePath)
    }

    createSymbol(type, match, code, filePath) {
      const baseSymbol = {
        name: this.extractname(type, match),
        type,
        path: filePath,
        line: this.getLineNumber(code, match.index),
        signature: this.extractSignature(code, match.index),
        description: '',
        dependencies: [],
        scope: this.getScope(code, match.index)
      }
      switch (type) {
        case 'function':
          return { ...baseSymbol, description: `Function ${baseSymbol.name}` }
        case 'variable':
          return {
            ...baseSymbol, description: `Variable ${baseSymbol.name}`
          }
        case 'import':
          return { ...baseSymbol, description: `Imported from ${match[3] || match[4]}`, importPath: match[3] || match[4] }
        case 'class':
          return {
            ...baseSymbol, description: `Class ${baseSymbol.name}`
          }
        case 'method':
          return {
            ...baseSymbol, description: `Method ${baseSymbol.name}`
          }
        case 'export':
          return {
            ...baseSymbol, description: `Export ${baseSymbol.name}`
          }
        default:
          return null
      }
    }

    /* extract name*/
    extractname(type, match) {
      const name = (() => {
        switch (type) {
          case 'function':
            return match[1] || match[2] || match[3]
          case 'variable':
            return match[1]
          case 'class':
            return match[1]
          case 'import':
            return match[1] || match[2]
          case 'export':
            return match[1] || match[2] || match[3]
          default:
            return null
        }
      })()
      return name
    }


    /* Get line number*/
    getLineNumber(code, position) {
      if (!code || code.length < position) return 1;
      return code.substring(0, position).split('\n').length;
    }
    /* Extract signature */
    extractSignature(code, position) {
      if (!code || !position) return null
      const startIndex = code.lastIndexOf('\n', position)
      const endIndex = code.indexOf('\n', position)
      return code.substring(startIndex, endIndex)
    }

    /* Get Scope */
    getScope(code, position) {
      if (!code || !position) return null
      const precedingCode = code.substring(0, position);
      const openBraces = (precedingCode.match(/{/g) || []).length;
      const closeBraces = (precedingCode.match(/}/g) || []).length;
      return openBraces > closeBraces ? 'local' : 'global'
    }

    storeSymbol(symbols) {

    }
    /* Analyze Dependencies*/

    analyzeDependencie(code, filePath) {
      if (!code || !filePath) return null;
      const dependencies = new Set();
      const importRegex = /(?:from\s+['"]([^'"]+)['"]|require\s*\(['"]([^'"]+)['"]\))/g
      let match;
      importRegex.lastIndex = 0
      while ((match = importRegex.exec(code)) !== null) {
        const dependency = match[1] || match[2]
        if (dependency) {
          dependencies.add(dependency)
        }
      }
      this.dependencies.set(filePath, Array.from(dependencies))
    }

  };


  if (global.acode !== undefined) {
    global.acode.define('Parser', Parser);
  }

  // Export for use in main plugin
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Parser;
  } else {
    global.Indexer = Parser;
  }
})(window)


