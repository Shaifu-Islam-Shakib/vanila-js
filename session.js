# Ace Editor Session: Complete Methods & Properties Guide with Detailed Examples

## 1. Session Creation and Basic Properties

### Creating Sessions
```javascript
// Different ways to create sessions
var session1 = new AceAjax.EditSession("Initial content");
var session2 = new AceAjax.EditSession("Text with\nmultiple\nlines");
var session3 = new AceAjax.EditSession("", "ace/mode/javascript"); // Empty with mode

// Real-world example: Creating sessions for different file types
const fileSessions = {
    'script.js': new AceAjax.EditSession(`function calculateTotal(price, tax) {
    return price + (price * tax);
}`),
    
    'styles.css': new AceAjax.EditSession(`.container {
    margin: 20px;
    padding: 15px;
    background: #f0f0f0;
}`),
    
    'index.html': new AceAjax.EditSession(`<!DOCTYPE html>
<html>
<head>
    <title>My Page</title>
</head>
<body>
    <h1>Welcome</h1>
</body>
</html>`)
};
```

## 2. Document Content Methods

### getValue() / setValue()
```javascript
// Get current content
let content = session.getValue();
console.log("Current content:", content);
// Output: "function calculateTotal(price, tax) {\n    return price + (price * tax);\n}"

// Set new content
session.setValue(`const app = {
    version: "1.0.0",
    config: {
        apiUrl: "https://api.example.com",
        timeout: 5000
    }
}`);

// Real use case: Auto-save functionality
let autoSaveInterval = setInterval(() => {
    if (session.getValue() !== lastSavedContent) {
        localStorage.setItem('autoSaveContent', session.getValue());
        console.log('Auto-saved at:', new Date().toLocaleTimeString());
    }
}, 30000);
```

### getLine() / getLines()
```javascript
// Get specific line
let line3 = session.getLine(2); // 0-based index
console.log("Line 3:", line3); 
// Output: "    return price + (price * tax);"

// Get multiple lines
for (let i = 0; i < session.getLength(); i++) {
    console.log(`Line ${i + 1}:`, session.getLine(i));
}

// Real use case: Line-based analysis
function findLongLines(session, maxLength = 80) {
    let longLines = [];
    for (let i = 0; i < session.getLength(); i++) {
        let line = session.getLine(i);
        if (line.length > maxLength) {
            longLines.push({
                line: i + 1,
                length: line.length,
                content: line.substring(0, 50) + '...'
            });
        }
    }
    return longLines;
}

let longLines = findLongLines(session);
console.log("Long lines found:", longLines);
```

### insert() / remove()
```javascript
// Insert text at specific position
session.insert({row: 0, column: 0}, "// Auto-generated code\n");

// Remove text from specific range
session.remove({
    start: {row: 0, column: 0},
    end: {row: 0, column: 10}
});

// Real use case: Code template insertion
function insertFunctionTemplate(session, functionName, parameters = []) {
    let cursor = session.getSelection().getCursor();
    let paramString = parameters.join(', ');
    let template = `function ${functionName}(${paramString}) {\n    \n}`;
    
    session.insert(cursor, template);
    
    // Position cursor inside function body
    session.getSelection().moveCursorTo(cursor.row + 1, 4);
}

insertFunctionTemplate(session, "calculateDiscount", ["price", "discountRate"]);
```

## 3. Navigation and Position Methods

### documentToScreenPosition() / screenToDocumentPosition()
```javascript
// Convert between document and screen coordinates
let docPos = {row: 2, column: 8};
let screenPos = session.documentToScreenPosition(docPos.row, docPos.column);
console.log(`Document ${docPos.row}:${docPos.column} -> Screen ${screenPos.row}:${screenPos.column}`);

let backToDoc = session.screenToDocumentPosition(screenPos.row, screenPos.column);
console.log(`Screen ${screenPos.row}:${screenPos.column} -> Document ${backToDoc.row}:${backToDoc.column}`);

// Real use case: Building a minimap
function buildMinimap(session) {
    let minimapData = [];
    for (let i = 0; i < session.getLength(); i++) {
        let screenRow = session.documentToScreenPosition(i, 0).row;
        let line = session.getLine(i);
        minimapData.push({
            screenRow: screenRow,
            content: line.substring(0, 40), // Truncate for minimap
            type: classifyLineType(line)
        });
    }
    return minimapData;
}
```

### getScreenLastRowColumn()
```javascript
// Get the last visible column on screen for a row
let lastVisibleCol = session.getScreenLastRowColumn(5);
console.log("Last visible column on line 6:", lastVisibleCol);

// Real use case: Smart line wrapping indicator
function addWrapIndicators(session) {
    let wrapLimit = session.getWrapLimit();
    for (let i = 0; i < session.getLength(); i++) {
        let lineLength = session.getLine(i).length;
        if (lineLength > wrapLimit) {
            // Add visual indicator for wrapped lines
            session.addGutterDecoration(i, "wrapped-line");
        }
    }
}
```

## 4. Selection and Range Methods

### getTextRange()
```javascript
// Get text within a specific range
let range = new AceAjax.Range(0, 0, 2, 5);
let selectedText = session.getTextRange(range);
console.log("Text in range:", selectedText);

// Real use case: Extract function from selection
function extractFunction(session, range, newFunctionName) {
    let selectedCode = session.getTextRange(range);
    let functionTemplate = `function ${newFunctionName}() {\n${selectedCode}\n}`;
    
    // Remove original code
    session.remove(range);
    
    // Insert function at beginning
    session.insert({row: 0, column: 0}, functionTemplate + '\n\n');
    
    // Insert function call at original position
    session.insert(range.start, `${newFunctionName}();`);
}

// Usage
let selectionRange = new AceAjax.Range(3, 4, 5, 12);
extractFunction(session, selectionRange, "calculateTax");
```

### Selection Management
```javascript
// Working with selection
let selection = session.getSelection();

// Get current selection range
let currentRange = selection.getRange();
console.log("Selection from:", currentRange.start, "to:", currentRange.end);

// Select specific text
selection.setSelectionRange({
    start: {row: 1, column: 0},
    end: {row: 1, column: 10}
});

// Real use case: Multiple cursor support simulation
function addCursorAtLine(session, lineNumber) {
    let selection = session.getSelection();
    let originalRange = selection.getRange();
    
    // Add new cursor (Ace doesn't truly support multiple cursors, but we can simulate)
    selection.addRange(new AceAjax.Range(
        lineNumber, 0, lineNumber, 0
    ));
}
```

## 5. Mode and Syntax Configuration

### setMode() / getMode()
```javascript
// Set syntax highlighting mode
session.setMode("ace/mode/javascript");
session.setMode("ace/mode/python");
session.setMode("ace/mode/html");

// Get current mode information
let currentMode = session.getMode();
console.log("Current mode:", currentMode.$id);
console.log("Mode name:", currentMode.name);

// Real use case: Dynamic mode switching based on file extension
function setModeByExtension(filename, session) {
    const extensionMap = {
        '.js': 'ace/mode/javascript',
        '.py': 'ace/mode/python',
        '.html': 'ace/mode/html',
        '.css': 'ace/mode/css',
        '.json': 'ace/mode/json'
    };
    
    let extension = filename.substring(filename.lastIndexOf('.'));
    let mode = extensionMap[extension] || 'ace/mode/text';
    session.setMode(mode);
    
    console.log(`Set mode to ${mode} for file ${filename}`);
}

setModeByExtension("script.js", session);
```

## 6. Markers and Annotations System

### addMarker() / removeMarker()
```javascript
// Add different types of markers
let errorMarker = session.addMarker(
    new AceAjax.Range(2, 4, 2, 10),
    "ace_error-marker",
    "text"
);

let warningMarker = session.addMarker(
    new AceAjax.Range(4, 0, 4, 8),
    "ace_warning-marker", 
    "line"
);

let searchMarker = session.addMarker(
    new AceAjax.Range(1, 12, 1, 16),
    "ace_search-result",
    "text"
);

// Remove markers when done
// session.removeMarker(errorMarker);

// Real use case: Syntax error highlighting
function highlightSyntaxErrors(session, errors) {
    // Clear existing error markers
    session.clearAnnotations();
    
    errors.forEach(error => {
        // Add marker for visual highlight
        session.addMarker(
            new AceAjax.Range(error.line-1, error.column-1, error.line-1, error.column+error.length-1),
            "ace_error-highlight",
            "text"
        );
        
        // Add annotation for gutter and tooltip
        session.setAnnotations([{
            row: error.line-1,
            column: error.column-1,
            text: error.message,
            type: "error"
        }]);
    });
}

// Example usage
let syntaxErrors = [
    {line: 2, column: 8, length: 5, message: "Unexpected identifier"},
    {line: 4, column: 1, length: 3, message: "Missing semicolon"}
];
highlightSyntaxErrors(session, syntaxErrors);
```

### setAnnotations()
```javascript
// Comprehensive annotation example
session.setAnnotations([
    {
        row: 0,
        column: 7,
        text: "Function 'calculateTotal' is defined but never used",
        type: "warning",
        raw: "unusedFunction"
    },
    {
        row: 2,
        column: 11,
        text: "Unexpected token ')'",
        type: "error", 
        raw: "syntaxError"
    },
    {
        row: 5,
        column: 4,
        text: "TODO: Implement tax calculation",
        type: "info",
        raw: "todoNote"
    }
]);

// Real use case: Linter integration
function processLinterResults(session, linterOutput) {
    let annotations = [];
    
    linterOutput.messages.forEach(message => {
        let annotationType = "info";
        if (message.severity === "error") annotationType = "error";
        if (message.severity === "warning") annotationType = "warning";
        
        annotations.push({
            row: message.line - 1,
            column: message.column - 1,
            text: `${message.message} (${message.ruleId})`,
            type: annotationType,
            raw: message
        });
    });
    
    session.setAnnotations(annotations);
    
    // Update UI with error count
    let errorCount = annotations.filter(a => a.type === "error").length;
    let warningCount = annotations.filter(a => a.type === "warning").length;
    
    console.log(`Found ${errorCount} errors and ${warningCount} warnings`);
}

// Mock linter output
let linterResults = {
    messages: [
        {line: 1, column: 1, severity: "error", message: "'use strict' is required", ruleId: "strict"},
        {line: 3, column: 5, severity: "warning", message: "Expected const instead of let", ruleId: "prefer-const"}
    ]
};
processLinterResults(session, linterResults);
```

## 7. Undo/Redo Management

### UndoManager Operations
```javascript
let undoManager = session.getUndoManager();

// Comprehensive undo/redo operations
function performEditsWithHistory(session) {
    // Starting point
    session.setValue("Initial content");
    
    // Series of edits
    session.insert({row: 0, column: 0}, "First edit - ");
    session.insert({row: 0, column: 0}, "Second edit - ");
    session.remove(new AceAjax.Range(0, 0, 0, 7));
    
    console.log("Current content:", session.getValue());
    
    // Undo operations
    console.log("Can undo?", undoManager.canUndo()); // true
    
    undoManager.undo(); // Remove deletion
    console.log("After undo 1:", session.getValue());
    
    undoManager.undo(); // Remove "Second edit - "
    console.log("After undo 2:", session.getValue());
    
    // Redo operations  
    console.log("Can redo?", undoManager.canRedo()); // true
    
    undoManager.redo(); // Redo "Second edit - "
    console.log("After redo 1:", session.getValue());
}

// Real use case: Custom undo stack management
class EditSessionManager {
    constructor(session) {
        this.session = session;
        this.undoManager = session.getUndoManager();
        this.editStack = [];
    }
    
    executeEdit(editFunction, description) {
        // Save current state for potential rollback
        let preEditState = {
            value: this.session.getValue(),
            selection: this.session.getSelection().getRange()
        };
        
        try {
            // Perform edit
            editFunction();
            
            // Record successful edit
            this.editStack.push({
                description: description,
                timestamp: new Date(),
                state: preEditState
            });
            
            console.log(`Edit "${description}" completed successfully`);
            
        } catch (error) {
            // Rollback on error
            this.session.setValue(preEditState.value);
            this.session.getSelection().setSelectionRange(preEditState.selection);
            console.error(`Edit "${description}" failed, rolled back`);
        }
    }
    
    getEditHistory() {
        return this.editStack.map(edit => ({
            description: edit.description,
            time: edit.timestamp.toLocaleTimeString()
        }));
    }
}

// Usage
let sessionManager = new EditSessionManager(session);
sessionManager.executeEdit(() => {
    session.insert({row: 0, column: 0}, "// Auto-generated\n");
}, "Add header comment");

console.log("Edit history:", sessionManager.getEditHistory());
```

## 8. Event Handling System

### Comprehensive Event Listeners
```javascript
// Content change events
session.on('change', function(delta) {
    console.log('Content changed:', {
        action: delta.action, // "insert" or "delete"
        start: delta.start,
        end: delta.end,
        lines: delta.lines,
        timestamp: new Date().toISOString()
    });
    
    // Real use case: Live preview update
    if (session.getMode().$id === 'ace/mode/html') {
        updateLivePreview(session.getValue());
    }
});

// Cursor movement events
session.selection.on('changeCursor', function() {
    let cursor = session.selection.getCursor();
    console.log('Cursor moved to:', {
        row: cursor.row,
        column: cursor.column,
        lineText: session.getLine(cursor.row)
    });
    
    // Real use case: Line number highlighting
    highlightCurrentLine(cursor.row);
});

// Selection change events  
session.selection.on('changeSelection', function() {
    let range = session.selection.getRange();
    if (!range.isEmpty()) {
        let selectedText = session.getTextRange(range);
        console.log('Text selected:', {
            text: selectedText,
            length: selectedText.length,
            range: range
        });
        
        // Real use case: Show selection info in status bar
        updateStatusBar(`Selected ${selectedText.length} characters`);
    }
});

// Scroll events
session.on('changeScrollTop', function(scrollTop) {
    console.log('Vertical scroll:', scrollTop);
    // Real use case: Sync scroll with minimap
    updateMinimapPosition(scrollTop);
});

session.on('changeScrollLeft', function(scrollLeft) {
    console.log('Horizontal scroll:', scrollLeft);
});

// Real use case: Auto-completion trigger
session.on('change', function(delta) {
    if (delta.action === 'insert' && delta.lines.length === 1) {
        let lastChar = delta.lines[0][delta.lines[0].length - 1];
        if (lastChar === '.') {
            // Trigger auto-completion
            triggerAutoComplete(session, delta.end);
        }
    }
});

// Real use case: Collaborative editing indicators
function setupCollaborativeSession(session, userId) {
    session.on('change', function(delta) {
        // Broadcast changes to other users
        socket.emit('text-change', {
            userId: userId,
            delta: delta,
            timestamp: Date.now()
        });
    });
    
    // Receive changes from other users
    socket.on('remote-change', function(change) {
        if (change.userId !== userId) {
            // Apply remote changes
            session.getDocument().applyDelta(change.delta);
            
            // Show remote cursor
            showRemoteCursor(change.userId, change.delta.end);
        }
    });
}
```

## 9. Advanced Configuration Methods

### Tab and Indentation Settings
```javascript
// Comprehensive tab configuration
session.setTabSize(4);
session.setUseSoftTabs(true); // Use spaces instead of tabs
session.setUseWrapMode(true);
session.setWrapLimitRange(80, 100);
session.setOverwrite(false);

// Real use case: Project-specific formatting rules
function configureSessionForProject(session, projectConfig) {
    session.setTabSize(projectConfig.indentSize);
    session.setUseSoftTabs(projectConfig.useSpaces);
    
    if (projectConfig.maxLineLength) {
        session.setUseWrapMode(true);
        session.setWrapLimit(projectConfig.maxLineLength);
    }
    
    // Set mode based on project type
    if (projectConfig.language === 'typescript') {
        session.setMode("ace/mode/typescript");
    } else if (projectConfig.language === 'python') {
        session.setMode("ace/mode/python");
    }
    
    console.log(`Session configured for ${projectConfig.name}`);
}

// Example project configuration
let projectConfig = {
    name: "My React Project",
    language: "javascript",
    indentSize: 2,
    useSpaces: true,
    maxLineLength: 100
};

configureSessionForProject(session, projectConfig);
```

### Folding Configuration
```javascript
// Configure code folding
session.setFoldStyle('markbeginend');
session.setUseWorker(true); // Enable background syntax analysis

// Real use case: Custom folding regions
function addCustomFolding(session) {
    // JavaScript specific folding
    session.addFold('...', {
        pattern: /function\s+\w+\s*\([^)]*\)\s*{/g,
        kind: 'function'
    });
    
    // CSS specific folding  
    session.addFold('...', {
        pattern: /\.\w+\s*{/g,
        kind: 'css_rule'
    });
}
```

## 10. Complete Real-World Example

```javascript
class CodeEditorSession {
    constructor(initialContent, options = {}) {
        this.session = new AceAjax.EditSession(initialContent);
        this.undoManager = this.session.getUndoManager();
        this.markers = new Map();
        this.isModified = false;
        
        this.configureSession(options);
        this.setupEventListeners();
    }
    
    configureSession(options) {
        const defaults = {
            mode: 'ace/mode/javascript',
            tabSize: 4,
            useSoftTabs: true,
            useWrapMode: false,
            showLineNumbers: true,
            showGutter: true
        };
        
        const config = {...defaults, ...options};
        
        this.session.setMode(config.mode);
        this.session.setTabSize(config.tabSize);
        this.session.setUseSoftTabs(config.useSoftTabs);
        this.session.setUseWrapMode(config.useWrapMode);
    }
    
    setupEventListeners() {
        // Track modifications
        this.session.on('change', () => {
            this.isModified = this.undoManager.isDirty();
            this.emit('modificationStateChange', this.isModified);
        });
        
        // Track cursor for tooltips
        this.session.selection.on('changeCursor', () => {
            this.showContextualHelp();
        });
        
        // Auto-save on idle
        this.setupAutoSave();
    }
    
    setupAutoSave() {
        let saveTimeout;
        this.session.on('change', () => {
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(() => {
                this.autoSave();
            }, 2000);
        });
    }
    
    autoSave() {
        if (this.isModified) {
            const content = this.session.getValue();
            localStorage.setItem('autoSave_' + Date.now(), content);
            console.log('Auto-saved content');
        }
    }
    
    // Public API methods
    findAndHighlight(pattern, className = 'search-highlight') {
        // Clear existing search markers
        this.clearMarkersByType('search');
        
        let ranges = [];
        for (let i = 0; i < this.session.getLength(); i++) {
            let line = this.session.getLine(i);
            let match;
            let regex = new RegExp(pattern, 'g');
            
            while ((match = regex.exec(line)) !== null) {
                ranges.push(new AceAjax.Range(
                    i, match.index,
                    i, match.index + match[0].length
                ));
            }
        }
        
        // Add markers for each found range
        ranges.forEach((range, index) => {
            let markerId = this.session.addMarker(range, className, 'text');
            this.markers.set(`search_${index}`, markerId);
        });
        
        return ranges.length;
    }
    
    clearMarkersByType(type) {
        for (let [key, markerId] of this.markers) {
            if (key.startsWith(type)) {
                this.session.removeMarker(markerId);
                this.markers.delete(key);
            }
        }
    }
    
    getStatistics() {
        const content = this.session.getValue();
        const lines = this.session.getLength();
        const words = content.split(/\s+/).filter(word => word.length > 0);
        const characters = content.length;
        
        return {
            lines: lines,
            words: words.length,
            characters: characters,
            nonWhitespaceCharacters: content.replace(/\s/g, '').length
        };
    }
    
    // Method chaining example
    insertAt(line, column, text) {
        this.session.insert({row: line, column: column}, text);
        return this; // Enable chaining
    }
    
    removeRange(startLine, startCol, endLine, endCol) {
        this.session.remove(new AceAjax.Range(
            startLine, startCol, endLine, endCol
        ));
        return this;
    }
}

// Usage example
const editorSession = new CodeEditorSession(`function example() {
    console.log("Hello World");
}`, {
    mode: 'ace/mode/javascript',
    tabSize: 2,
    useSoftTabs: true
});

// Chain multiple operations
editorSession
    .insertAt(0, 0, "// My Application\n")
    .insertAt(4, 0, "// End of file")
    .findAndHighlight('console', 'ace_warning-marker');

// Get statistics
const stats = editorSession.getStatistics();
console.log('Document statistics:', stats);
```

This comprehensive guide covers all major Ace Editor Session methods and properties with practical, real-world examples. Each method includes detailed explanations, use cases, and working code examples that you can directly implement in your projects.