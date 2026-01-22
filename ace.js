const text = `var editor = ace.edit("editor");
editor.setTheme("ace/theme/monokai");
editor.session.setMode("ace/mode/javascript");
function getContent() {
  var content = editor.getValue();
  let pos = editor.getCursorPosition()
  console.log(editor.session.getDocument())
}

function setContent() {
  editor.setValue('console.log("Hello, World!");',-1);
}
console.log(editor.manager)`
const lines = text.split('\n')
const formatedArr = lines.filter(line => line !== '')
function foldFunctions(doc) {
  for (let i = 0; i < doc.length; i++) {
    const line = doc[i]
    console.log('line: ', line)
    if (line.includes('function') && line.includes('{')) {
      // Find the matching closing brace
      let braceCount = 1;
      console.log('braceCount: ', braceCount)
      let endLine = i;
      console.log('endline: ', endLine)
      for (let j = i + 1; j < doc.length; j++) {
        console.log('value of j: ', j)
        console.log('doc length: ', doc.length)
        const currentLine = doc[j];
        console.log('currentLine: ', currentLine)
        braceCount += (currentLine.match(/{/g) || []).length;
        braceCount -= (currentLine.match(/}/g) || []).length;

        if (braceCount === 0) {
          console.log('break');
          console.log('brace count: ', braceCount);
          endLine = j;
          break;
        }
      }

      if (endLine > i) {
        console.log('value of startline: ', i + 1)
        console.log('value of endline: ', endLine + 1)
      }
    }
  }

  console.log('Functions folded');
}
//foldFunctions(formatedArr)

function extractFunctionBodies(doc, functionName) {

  const functions = [];
  let inFunction = false;
  let currentFunction = null;
  let braceCount = 0;

  for (let i = 0; i < doc.length; i++) {
    const line = doc[i];

    if ((line.includes(`function ${functionName}`) ||
      line.includes(`${functionName}(`)) && line.includes('{')) {
      inFunction = true;
      currentFunction = {
        name: functionName,
        startLine: i,
        body: [line]
      };
      braceCount = 1;
    } else if (inFunction) {
      currentFunction.body.push(line);
      braceCount += (line.match(/{/g) || []).length;
      braceCount -= (line.match(/}/g) || []).length;

      if (braceCount === 0) {
        inFunction = false;
        functions.push(currentFunction);
        currentFunction = null;
      }
    }
  }

  return functions;
}

//console.log(extractFunctionBodies(formatedArr,'setContent'))
console.log(global.filetree);