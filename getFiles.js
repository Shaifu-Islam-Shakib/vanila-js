const fs = acode.require('fs')
class Indexer {
  constructor() {
    this.fileIndex = new Map()
    this.symbolIndex = new Map()
    this.isInitialized = false
  }
  async getProjectFileList() {
    const files = []
    // get workspace 
    const workspace = this.getWorkSpaceRoot();
    if (!workspace) {
      console.log('Work space is not found');
      return [];
    }
    // travese Directory

    await this.traveseDiretory(workspace, files)

  }
  async getWorkSpaceRoot() {
    const activeFile = window.editor?.manager?.activeFile
    if (activeFile?.uri) {
      const filepath = activeFile.uri;
      if (filepath.startsWith('File://')) {
        const path = filepath.replace('File://', '')
        const lastSlashIndex = path.lastIndexOf('/')
        if (lastSlashIndex !== -1) {
          return path.subString(0, lastSlashIndex)
        }
      }
    }
  }
  async traveseDiretory(directorypath, files) {
    const entries = await this.listDirectory(directorypath)
    for (const entry of entries) {
      const fullPath = directorypath.endsWith('/') ? directorypath + entry.name : directorypath + '/' + entry.name 
      if(entry.is)
    }
  }
  async listDirectory(filepath) {
    if (fs && fs.lsDir) {
      return await fs.lsDir(filepath)
    }
    return []
  }

}
